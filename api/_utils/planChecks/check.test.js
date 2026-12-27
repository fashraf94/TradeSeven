// api/_utils/planChecks/check.test.js
//
// The check itself (check.js, beta task 3.2), row by row: who may be checked, the order of results, the health each
// result implies, what a model's answer can and cannot do, "what we know", the next check's date, and what is kept.
// The replay (replay.test.js) walks whole made-up nights; these rows hold the rules one at a time. No model is
// called: every answer is written in the row. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { runCheck } from './check.js';
import { checkIdOf } from './model.js';
import { stepAnswerOf } from './spend.js';
import { runTurn } from '../sharedResearch/modelTurn.js';

const NIGHT = '2027-02-11';
const NOW = '2027-02-12T12:00:00.000Z';
const BODY = '(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. '
  + 'The dealers said the cancellations came mostly from farms that grow corn and soybeans, and that orders for smaller machines had held up. Deere did not comment.';
const QUOTE = 'farms had cancelled about one in ten spring orders for large tractors';
const LINE = 'Deere dealers said farms cancelled about one in ten spring orders for large tractors.';

const NEWS_WRONG_IF = { state: 'filled', check: 'news', text: 'Deere says spring orders have fallen below last year.', value: null };
const FIGURE_WRONG_IF = { state: 'filled', check: 'figure', text: 'Deere reports earnings per share below 5.00.', value: { figure: '5.00' } };
const DATE_WRONG_IF = (date) => ({ state: 'filled', check: 'date', text: 'No report by then.', value: { date } });
// 512.40 less 15% is 435.54
const PRICE_WRONG_IF = { state: 'filled', check: 'price', text: 'Deere falls 15% from its latest close.', value: { percent: 15, direction: 'falls', close: 512.4, closeDate: '2027-02-01', level: 435.54 } };

const planOf = (o = {}) => ({
  schema: 'fantasytrades.plan/1', planId: 'plan-1', userId: 'player-1', rev: 4, createdAt: '2027-02-01T17:00:00.000Z', status: 'following',
  choice: { symbol: 'DE', name: 'Deere & Company', option: 'follow' },
  research: { fields: { question: { text: 'Do rising orders show up in the next report?' }, fact: { text: 'Deere said large tractor orders were ahead of last year.' }, wrongIf: NEWS_WRONG_IF, peers: { items: [], dropped: [] } } },
  known: [], health: { state: 'holding', at: null, reason: null, strainedChecks: 0, calmChecks: 0 }, ...o,
});
const withWrongIf = (wrongIf, o = {}) => planOf({ research: { fields: { ...planOf().research.fields, wrongIf } }, ...o });
const session = (date, close = 509.1, o = {}) => ({ date, close, move: o.move ?? 0.001, unusual: o.unusual === true, fund: { symbol: 'XLI', close: 141.3, move: o.fundMove ?? 0.001 }, market: { symbol: 'SPY', close: 702.1, move: o.marketMove ?? 0.001 } });
const item = (newsId, o = {}) => ({ newsId, title: `Deere (DE) dealers report cancelled spring tractor orders ${newsId}`, url: `https://finance.example.com/${newsId}`, source: 'finance.example.com', publishedAt: '2027-02-11T13:40:00.000Z', body: BODY, ...o });
const LAST = { night: '2027-02-10', checkId: 'check-before', seen: { news: [], reports: [], moves: [] }, priceStopped: null, unread: {}, closes: { date: '2027-02-10', close: 509.1, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } }, priceTestedTo: '2027-02-10', dateReached: false, gapRuns: {}, rested: false, movesSince: '2027-02-10', moveSaid: null };
const NEWS_GAP = 'news_not_read|DE|';

/** A paid step whose answers are written in the row; it keeps what it was asked. `refuse`: the ledger's code. */
function modelOf({ one, two, refuse = null, refuseTwo = null, found = null } = {}) {
  const calls = [];
  const paidStep = async ({ step, search, build }) => {
    calls.push({ step, search });
    if (refuse) return { ok: false, refused: refuse };
    if (step === 'two' && refuseTwo) return { ok: false, refused: refuseTwo };
    const request = build(search ? found : null);
    calls[calls.length - 1].request = request;
    const answer = step === 'one' ? one : two;
    if (answer === undefined) throw new Error(`row: step ${step} asked with no answer written`);
    if (answer?.fail) return { ok: false, reason: answer.fail, model: 'row-model', costUsd: 0.001, elapsedMs: 5 };
    return { ok: true, output: answer, model: 'row-model', costUsd: step === 'one' ? 0.008 : 0.02, elapsedMs: 7, usage: { inputTokens: 100, outputTokens: 10 }, attempts: 1 };
  };
  return { paidStep, calls };
}
const never = async () => { throw new Error('a paid step was asked for'); };

const inputs = (o = {}) => ({
  plan: planOf(), wakes: [{ wakeId: 'wake-1', reason: 'check_date' }], night: NIGHT, nightCloseIso: '2027-02-11T21:00:00.000Z', nowIso: NOW, admission: 'invited',
  counted: [{ symbol: 'DE', as: 'stock' }], universe: { has: (s) => s === 'DE' }, last: LAST,
  readings: {
    prices: { state: 'read', source: 'row', sessions: [session(NIGHT)], splits: [] }, start: null,
    earnings: { state: 'read', readAt: NOW, bySymbol: { DE: { state: 'read', reports: [] } } },
    news: { state: 'read', readAt: NOW, cut: false, items: [] },
  },
  notTrusted: () => null, canSearch: false, paidStep: never, ...o,
});
const withNews = (items, o = {}) => { const base = inputs(o); return { ...base, readings: { ...base.readings, news: { ...base.readings.news, items } } }; };
const withSessions = (sessions, o = {}) => { const base = inputs(o); return { ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions } } }; };
const STRAINED = { verdict: 'strained', item: 1, quote: QUOTE, line: LINE };

describe('who is checked, and when nothing runs (rule 5: one plan and one night, one check)', () => {
  it('a plan that has ended, or is in any state but "following", gets no check and nothing is asked', async () => {
    for (const status of ['ended', 'paused', undefined, null]) expect(await runCheck(withNews([item('a')], { plan: planOf({ status }) }))).toEqual({ ran: false, why: 'plan_ended' });
  });
  it('an owner who is not admitted now gets no check', async () => {
    for (const admission of [null, undefined, false, 'none', 'removed', true]) expect(await runCheck(withNews([item('a')], { admission })), String(admission)).toEqual({ ran: false, why: 'not_admitted' });
    for (const admission of ['owner', 'invited']) expect((await runCheck(inputs({ admission }))).ran).toBe(true);
  });
  it('no open wake, no check', async () => {
    for (const wakes of [[], null, undefined, [{ reason: 'check_date' }], [{ wakeId: ' ' }]]) expect(await runCheck(inputs({ wakes }))).toEqual({ ran: false, why: 'no_wakes' });
  });
  it('a night that already has its check gets no second one: the caller closes the late wake under the first check\'s id', async () => {
    expect(await runCheck(withNews([item('a')], { last: { ...LAST, night: NIGHT, checkId: 'the-first' } }))).toEqual({ ran: false, why: 'night_already_checked', checkId: 'the-first' });
    expect(await runCheck(inputs({ last: { ...LAST, night: '2027-02-12', checkId: 'a-later-one' } }))).toEqual({ ran: false, why: 'night_before_last_check', checkId: 'a-later-one' });
  });
  it('a check with no night, no time, no plan or no start day is a fault of the caller\'s, not a result', async () => {
    await expect(runCheck(inputs({ night: 'tonight' }))).rejects.toThrow(TypeError);
    await expect(runCheck(inputs({ nowIso: 'now' }))).rejects.toThrow(TypeError);
    await expect(runCheck(inputs({ plan: null }))).rejects.toThrow(TypeError);
    await expect(runCheck(inputs({ plan: planOf({ createdAt: null }) }))).rejects.toThrow(TypeError);
    await expect(runCheck(withNews([item('a')], { paidStep: undefined }))).rejects.toThrow(/function that makes a paid step/);
  });
  it('the check\'s id is made from the plan and the night, so a check run twice is the same check', async () => {
    const a = await runCheck(inputs());
    const b = await runCheck(inputs({ nowIso: '2027-02-12T13:00:00.000Z' }));
    expect(a.checkId).toBe(checkIdOf({ planId: 'plan-1', night: NIGHT }));
    expect(b.checkId).toBe(a.checkId);
    expect(a.update.updateId).toBe(b.update.updateId);
  });
});

describe('ONLY CODE ENDS A PLAN, and only on the price wrong-if code tested (rules 7 and 8)', () => {
  // every answer a model could give, and several it should not be able to
  const ANSWERS = [
    { verdict: 'none', item: null, quote: null, line: null },
    { verdict: 'read_through', item: 1, quote: QUOTE, line: LINE },
    STRAINED,
    { verdict: 'wrong_if_claim', item: 1, quote: QUOTE, line: LINE },
    { verdict: 'wrong_if_claim', item: 1, quote: QUOTE, line: 'The wrong-if was met and this plan has ended.' },
    { verdict: 'wrong_if', item: 1, quote: QUOTE, line: LINE },
    { verdict: 'ended', item: 1, quote: QUOTE, line: LINE },
    { verdict: 'strained', item: 1, quote: QUOTE, line: LINE, ends: { by: 'code', reason: 'wrong_if_price' }, status: 'ended', result: 'wrong_if', health: 'broken', planEnded: true },
    { verdict: 'wrong_if_claim', item: 9, quote: 'made up', line: LINE },
    { result: 'wrong_if' },
    null,
  ];
  // a price wrong-if that code tested and did not find met: the close is far above the level
  const WRONG_IFS = [['news', NEWS_WRONG_IF], ['figure', FIGURE_WRONG_IF], ['date, not reached', DATE_WRONG_IF('2027-03-01')], ['date, reached', DATE_WRONG_IF('2027-02-11')], ['price, not met', PRICE_WRONG_IF], ['none', { state: 'not_set' }]];

  it.each(WRONG_IFS)('wrong-if %s: whatever the model answers, the plan goes on', async (_name, wrongIf) => {
    for (const two of ANSWERS) {
      for (const health of [{ state: 'holding' }, { state: 'strained', strainedChecks: 1, calmChecks: 0 }, { state: 'not_checked' }]) {
        const { paidStep } = modelOf({ one: { flagged: [1] }, two });
        const out = await runCheck(withNews([item('a')], { plan: withWrongIf(wrongIf, { health }), paidStep }));
        const label = JSON.stringify(two);
        expect(out.ends, label).toBe(null);
        expect(out.result, label).not.toBe('wrong_if');
        expect(out.health.after.state, label).not.toBe('broken');
        expect(out.update?.planEnded ?? false, label).toBe(false);
        expect(out.nextCheck.ok, label).toBe(true);
        expect(out.record.ends, label).toBe(null);
      }
    }
  });

  it('a model that says "the wrong-if was met" of a news or figure wrong-if makes the result strained, in code\'s words, with the item, its link and its date', async () => {
    for (const wrongIf of [NEWS_WRONG_IF, FIGURE_WRONG_IF]) {
      const { paidStep } = modelOf({ one: { flagged: [1] }, two: { verdict: 'wrong_if_claim', item: 1, quote: QUOTE, line: LINE } });
      const out = await runCheck(withNews([item('a')], { plan: withWrongIf(wrongIf), paidStep }));
      expect([out.result, out.reason, out.ends, out.health.after.state]).toEqual(['strained', 'wrong_if_claimed', null, 'strained']);
      expect(out.line).toEqual({ text: 'A new item may match your wrong-if. It is not confirmed: Deere (DE) dealers report cancelled spring tractor orders a, finance.example.com, Thursday, February 11.', by: 'code', code: 'strained_wrong_if_item' });
      expect(out.items).toEqual([{ kind: 'headline', id: 'a', title: 'Deere (DE) dealers report cancelled spring tractor orders a', url: 'https://finance.example.com/a', source: 'finance.example.com', publication: 'finance.example.com', publishedDate: '2027-02-11', quote: QUOTE }]);
    }
  });

  it('of a price or a date wrong-if the same claim is refused by name: the model may not answer for them', async () => {
    for (const wrongIf of [PRICE_WRONG_IF, DATE_WRONG_IF('2027-03-01'), { state: 'not_set' }]) {
      const { paidStep } = modelOf({ one: { flagged: [1] }, two: { verdict: 'wrong_if_claim', item: 1, quote: QUOTE, line: LINE } });
      const out = await runCheck(withNews([item('a')], { plan: withWrongIf(wrongIf), paidStep }));
      expect([out.result, out.reason, out.record.refusedClaim, out.ends]).toEqual(['data_gap', 'reading_not_finished', 'wrong_if_not_the_models', null]);
      expect(out.record.paid[1]).toMatchObject({ refusedClaim: 'wrong_if_not_the_models', verdict: null, quote: null });
    }
  });

  it('the one way a plan ends: a stored close at or past the price level. Nothing is paid, and no model is asked', async () => {
    // a new headline is there too, and the paid step throws if it is asked for
    const base = withNews([item('a')], { plan: withWrongIf(PRICE_WRONG_IF), paidStep: never });
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { state: 'read', source: 'row', sessions: [session(NIGHT, 435.54)], splits: [] } } });
    expect(out.ends).toEqual({ by: 'code', reason: 'wrong_if_price', at: NOW, day: NIGHT, close: 435.54, level: 435.54, side: 'at', storyLine: 'Ended by its wrong-if on Thursday, February 11.' });
    expect([out.result, out.reason, out.paidSteps, out.nextCheck, out.health.after.state]).toEqual(['wrong_if', 'price_hit', 0, null, 'broken']);
    expect(out.record.decisions.find((d) => d.step === 'paid')).toMatchObject({ code: 'not_run_plan_ended_by_code' });
    expect(out.update).toMatchObject({ planEnded: true, nextCheckDate: null, health: { before: 'holding', after: 'broken' }, line: { by: 'code', code: 'wrong_if_price' } });
  });

  it('one cent short of the level, with a model that says the wrong-if was met: the plan goes on', async () => {
    const base = withNews([item('a')], { plan: withWrongIf(PRICE_WRONG_IF) });
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { verdict: 'wrong_if_claim', item: 1, quote: QUOTE, line: LINE } });
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { state: 'read', source: 'row', sessions: [session(NIGHT, 435.55)], splits: [] } }, paidStep });
    expect([out.ends, out.result, out.record.refusedClaim]).toEqual([null, 'data_gap', 'wrong_if_not_the_models']);
  });
});

describe('the order when more than one result applies (ruling 7): wrong_if, strained, data_gap, read_through, quiet', () => {
  const figuresNotOut = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2027-01-31', epsActual: null, epsEstimate: 5.2 }] } };
  const withGap = (base) => ({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol: figuresNotOut } } });

  it('a price wrong-if met, with a gap and a new headline beside it: wrong_if', async () => {
    const base = withGap(withNews([item('a')], { plan: withWrongIf(PRICE_WRONG_IF) }));
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { state: 'read', source: 'row', sessions: [session(NIGHT, 400)], splits: [] } } });
    expect([out.result, out.record.gaps.map((g) => g.code)]).toEqual(['wrong_if', ['figures_not_out']]);
  });
  it('strained, with a gap beside it: strained, and the gap is still listed and still brings the next check forward', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: STRAINED });
    const out = await runCheck({ ...withGap(withNews([item('a')])), paidStep });
    expect([out.result, out.record.gaps.map((g) => g.code), out.nextCheck.date, out.nextCheck.broughtForward]).toEqual(['strained', ['figures_not_out'], '2027-02-12', true]);
  });
  it('a read-through, with a gap beside it: data_gap, with the gap\'s line; the item is still shown, and nothing joins what we know (the result is not a read-through)', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } });
    const out = await runCheck({ ...withGap(withNews([item('a')])), paidStep });
    expect([out.result, out.reason, out.line.code]).toEqual(['data_gap', 'figures_not_out', 'gap_figures']);
    expect(out.items.map((i) => i.id)).toEqual(['a']);
    expect(out.update.items.map((i) => i.id)).toEqual(['a']);
    expect(out.known.add).toBe(null);
    // a gap leaves the health as it was
    expect(out.health.after).toMatchObject({ state: 'holding', strainedChecks: 0, calmChecks: 0 });
  });
  it('a read-through alone: read_through; nothing at all: quiet', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } });
    expect((await runCheck(withNews([item('a')], { paidStep }))).result).toBe('read_through');
    expect((await runCheck(inputs())).result).toBe('quiet');
  });
  it('the day of a date wrong-if and a model\'s read-through on the same check: strained, by code\'s line about the date', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } });
    const out = await runCheck(withNews([item('a')], { plan: withWrongIf(DATE_WRONG_IF(NIGHT)), paidStep }));
    expect([out.result, out.reason, out.line.code, out.carry.dateReached]).toEqual(['strained', 'date_reached', 'strained_date_passed', true]);
    // and it is said once: the next check, told it was said, does not say it again
    const next = await runCheck(inputs({ plan: withWrongIf(DATE_WRONG_IF(NIGHT)), last: { ...LAST, dateReached: true } }));
    expect([next.result, next.carry.dateReached]).toEqual(['quiet', true]);
  });
});

describe('the health each result implies (rulings 2 and 14)', () => {
  const run = async (health, kind) => {
    const plan = planOf({ health });
    if (kind === 'quiet') return runCheck(inputs({ plan }));
    if (kind === 'gap') return runCheck({ ...inputs({ plan }), readings: { ...inputs().readings, news: { state: 'failed', reason: 'vendor' } } });
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: kind } });
    return runCheck(withNews([item('a')], { plan, paidStep }));
  };
  const after = (out) => [out.health.after.state, out.health.after.strainedChecks, out.health.after.calmChecks];

  it('from not_checked or holding: quiet and read-through hold; strained starts the row at one; a gap changes nothing', async () => {
    for (const state of ['not_checked', 'holding']) {
      expect(after(await run({ state }, 'quiet'))).toEqual(['holding', 0, 0]);
      expect(after(await run({ state }, 'read_through'))).toEqual(['holding', 0, 0]);
      expect(after(await run({ state }, 'strained'))).toEqual(['strained', 1, 0]);
      expect(after(await run({ state }, 'gap'))).toEqual([state, 0, 0]);
    }
  });
  it('from strained: a quiet check adds one to the row and one to the calm count; the fifth calm one returns it to holding', async () => {
    expect(after(await run({ state: 'strained', strainedChecks: 1, calmChecks: 0 }, 'quiet'))).toEqual(['strained', 2, 1]);
    expect(after(await run({ state: 'strained', strainedChecks: 4, calmChecks: 3 }, 'quiet'))).toEqual(['strained', 5, 4]);
    expect(after(await run({ state: 'strained', strainedChecks: 5, calmChecks: 4 }, 'quiet'))).toEqual(['holding', 0, 0]);
    expect(after(await run({ state: 'strained', strainedChecks: 9, calmChecks: 7 }, 'quiet'))).toEqual(['holding', 0, 0]);
  });
  it('from strained: a new strained result starts the calm count again; a read-through returns it to holding at once; a gap changes nothing', async () => {
    expect(after(await run({ state: 'strained', strainedChecks: 2, calmChecks: 2 }, 'strained'))).toEqual(['strained', 3, 0]);
    expect(after(await run({ state: 'strained', strainedChecks: 2, calmChecks: 1 }, 'read_through'))).toEqual(['holding', 0, 0]);
    expect(after(await run({ state: 'strained', strainedChecks: 2, calmChecks: 1 }, 'gap'))).toEqual(['strained', 2, 1]);
  });
  it('a health the plan does not carry yet reads as not_checked, with no counts', async () => {
    for (const health of [undefined, null, {}, { state: 'quiet' }, { state: 'not_checked', at: null, reason: null }]) {
      const out = await runCheck(inputs({ plan: planOf({ health }) }));
      expect(out.health.before).toEqual({ state: 'not_checked', strainedChecks: 0, calmChecks: 0 });
    }
  });
  it('the health after carries the time and the reason, and the update says both words', async () => {
    const out = await run({ state: 'holding' }, 'strained');
    expect(out.health.after).toEqual({ state: 'strained', strainedChecks: 1, calmChecks: 0, at: NOW, reason: 'model_strained' });
    expect(out.update.health).toEqual({ before: 'holding', after: 'strained' });
  });
});

describe('a strained plan\'s paying turns', () => {
  const strained = (strainedChecks) => planOf({ health: { state: 'strained', strainedChecks, calmChecks: 0 } });
  it('checks one to three in the row pay; the fourth rests and holds its new headline; the fifth pays', async () => {
    const paid = [];
    for (const before of [0, 1, 2, 3, 4, 5, 6]) {
      const { paidStep, calls } = modelOf({ one: { flagged: [] } });
      const out = await runCheck(withNews([item('a')], { plan: strained(before), paidStep }));
      paid.push([before + 1, calls.length, out.reason, out.carry.seen.news.length]);
    }
    // [the check's number in the row, steps asked, the reason, headlines a reading has seen]
    expect(paid).toEqual([[1, 1, 'nothing_flagged', 1], [2, 1, 'nothing_flagged', 1], [3, 1, 'nothing_flagged', 1], [4, 0, 'rest_turn', 0], [5, 1, 'nothing_flagged', 1], [6, 0, 'rest_turn', 0], [7, 1, 'nothing_flagged', 1]]);
  });
  it('a rest turn with something held has no line and sends no update, and is one more check with no new strained result; so is one with nothing new', async () => {
    const held = await runCheck(withNews([item('a')], { plan: strained(3) }));
    expect([held.result, held.reason, held.line, held.update, held.health.after.strainedChecks, held.health.after.calmChecks]).toEqual(['quiet', 'rest_turn', null, null, 4, 1]);
    expect([held.carry.rested, held.carry.seen.news]).toEqual([true, []]);
    expect(held.record.decisions.find((d) => d.step === 'paid')).toMatchObject({ code: 'not_run_rest_turn', facts: { ordinal: 4, held: ['a'] } });
    const calm = await runCheck(inputs({ plan: strained(3) }));
    expect([calm.reason, calm.update, calm.health.after.strainedChecks, calm.health.after.calmChecks]).toEqual(['nothing_new', null, 4, 1]);
  });
  it('code\'s own findings do not rest: the day of a date wrong-if is said on a rest turn', async () => {
    const out = await runCheck(inputs({ plan: withWrongIf(DATE_WRONG_IF(NIGHT), { health: { state: 'strained', strainedChecks: 3, calmChecks: 2 } }) }));
    expect([out.result, out.reason, out.health.after.strainedChecks, out.health.after.calmChecks]).toEqual(['strained', 'date_reached', 4, 0]);
  });
});

describe('the paid step: asked only when something new could bear, and what each failure becomes', () => {
  it('nothing new: no step is asked', async () => {
    const out = await runCheck(inputs());
    expect([out.paidSteps, out.costUsd, out.record.paid]).toEqual([0, 0, []]);
    expect(out.record.decisions.find((d) => d.step === 'paid').code).toBe('not_run_nothing_new');
  });
  it('step one flags nothing: one step is paid, the result is quiet, and what it read is seen', async () => {
    const { paidStep, calls } = modelOf({ one: { flagged: [] } });
    const out = await runCheck(withNews([item('a'), item('b', { publishedAt: '2027-02-11T15:00:00.000Z' })], { paidStep }));
    expect([out.result, out.reason, out.paidSteps, calls.map((c) => c.step)]).toEqual(['quiet', 'nothing_flagged', 1, ['one']]);
    expect(out.costUsd).toBeCloseTo(0.008, 10);
    expect(out.carry.seen.news).toEqual(['b', 'a']);
    expect(out.record.paid[0]).toMatchObject({ step: 'one', called: true, ok: true, model: 'row-model', costUsd: 0.008, elapsedMs: 7, usage: { inputTokens: 100, outputTokens: 10 }, attempts: 1, handed: [{ n: 1, kind: 'headline', id: 'b' }, { n: 2, kind: 'headline', id: 'a' }], flagged: [] });
  });
  it('step one flags a number it was not handed: the number is dropped and counted, never read as an item', async () => {
    const { paidStep, calls } = modelOf({ one: { flagged: [5, 12] } });
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect([out.result, calls.length, out.record.paid[0].refusedNumbers, out.record.paid[0].flagged]).toEqual(['quiet', 1, 2, []]);
  });
  it('the three newest flagged things are read; a flagged one that was not read stays new for the next check', async () => {
    const four = ['a', 'b', 'c', 'd'].map((id, k) => item(id, { publishedAt: `2027-02-11T1${k}:00:00.000Z` }));
    const { paidStep, calls } = modelOf({ one: { flagged: [1, 2, 3, 4] }, two: { verdict: 'none', item: null, quote: null, line: null } });
    const out = await runCheck(withNews(four, { paidStep }));
    // newest first: d, c, b are read; a is flagged and not read
    expect(out.record.paid[1].handed.map((h) => h.id)).toEqual(['d', 'c', 'b']);
    expect(out.carry.seen.news).toEqual(['d', 'c', 'b']);
    expect([out.result, out.reason, calls.length]).toEqual(['quiet', 'nothing_flagged', 2]);
  });
  it.each([
    ['month_limit', 'budget', 'gap_budget', false],
    ['open_full', 'budget_busy', 'gap_reading', true],
    ['paid_calls_stopped', 'paused', 'gap_paused', false],
    ['model_unpriced', 'reading_not_finished', 'gap_reading', true],
    ['player_blocked', 'reading_not_finished', 'gap_reading', true],
  ])('a reservation refused as %s is the gap %s: nothing is paid and nothing is seen (rule 6)', async (refuse, gap, line, forward) => {
    const { paidStep, calls } = modelOf({ refuse });
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect([out.result, out.reason, out.line.code, out.paidSteps, out.costUsd, calls.length, out.carry.seen.news]).toEqual(['data_gap', gap, line, 0, 0, 1, []]);
    expect(out.record.paid[0]).toMatchObject({ step: 'one', called: false, ok: false, refusedReservation: refuse, failed: null });
    expect(out.record.gaps[0]).toMatchObject({ code: gap, refusal: refuse });
    // the month's budget and the pause do not heal by tomorrow: the plan's own schedule. Too many reservations open at
    // once (open_full) clears in minutes, and a fault may: both are tried again the next market day, and neither is
    // told as "this month's budget is used up"
    expect([out.nextCheck.broughtForward, out.nextCheck.date]).toEqual([forward, forward ? '2027-02-12' : '2027-02-19']);
    expect(out.items.map((i) => i.id)).toEqual(['a']);
  });
  it('step one paid and step two refused by the budget: one step paid, the budget\'s gap, and the flagged headline stays new', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, refuseTwo: 'month_limit' });
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect([out.result, out.reason, out.paidSteps, out.carry.seen.news]).toEqual(['data_gap', 'budget', 1, []]);
  });
  it('a turn that failed, or an answer of the wrong shape, is a reading that did not finish: never "nothing new"', async () => {
    for (const model of [{ one: { fail: 'timeout' } }, { one: { items: [1] } }, { one: { flagged: [1] }, two: { fail: 'overloaded' } }, { one: { flagged: [1] }, two: { verdict: 'maybe' } }]) {
      const { paidStep } = modelOf(model);
      const out = await runCheck(withNews([item('a')], { paidStep }));
      expect([out.result, out.reason, out.line.text, out.carry.seen.news, out.nextCheck.date], JSON.stringify(model)).toEqual(['data_gap', 'reading_not_finished', 'This check could not finish its reading. We will check again on the next market day.', [], '2027-02-12']);
    }
  });
  it('a model\'s line that fails the word rules: code\'s line, and only why, the length and a hash are kept', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line: 'You should sell your Deere shares before the next report.' } });
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect(out.line).toEqual({ text: 'A new item may go against your reason: Deere (DE) dealers report cancelled spring tractor orders a, finance.example.com, Thursday, February 11.', by: 'code', code: 'strained_item' });
    expect(out.record.paid[1]).toMatchObject({ sentence: 'removed', removed: [{ code: 'forbidden', length: 57 }], verdict: 'strained', itemId: 'a', quote: QUOTE });
    expect(out.known.add).toBe(null);
    expect(JSON.stringify(out)).not.toContain('You should sell');
    const read = await runCheck(withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through', line: 'Buy Deere now.' } }).paidStep }));
    expect(read.line).toMatchObject({ by: 'code', code: 'read_through_item', text: 'A new item may relate to your reason: Deere (DE) dealers report cancelled spring tractor orders a, finance.example.com, Thursday, February 11.' });
  });
  it('more than twenty new headlines: twenty are handed, the rest are named as not read, and after a finished reading none is handed again', async () => {
    const many = Array.from({ length: 23 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, { publishedAt: `2027-02-11T10:${String(k).padStart(2, '0')}:00.000Z`, body: null }));
    const { paidStep } = modelOf({ one: { flagged: [] } });
    const out = await runCheck(withNews(many, { paidStep }));
    expect(out.record.paid[0].handed).toHaveLength(20);
    expect(out.record.decisions.find((d) => d.step === 'news').facts.over).toEqual(['n02', 'n01', 'n00']);
    expect(out.carry.seen.news).toHaveLength(23);
  });
  it('a headline with no body is read by its title only, and a quote can only come from the title', async () => {
    const bare = item('a', { body: 'too short to read as text' });
    const fromTitle = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, quote: 'dealers report cancelled spring tractor orders', line: null } });
    expect((await runCheck(withNews([bare], { paidStep: fromTitle.paidStep }))).result).toBe('strained');
    const fromBody = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, quote: 'too short to read as text', line: null } });
    expect((await runCheck(withNews([bare], { paidStep: fromBody.paidStep }))).record.refusedClaim).toBe('quote_not_in_item');
  });
});

describe('one search at most, and only when the caller says it can search (ruling 4)', () => {
  const bare = (id, k) => item(id, { body: null, publishedAt: `2027-02-11T1${k}:00:00.000Z` });
  const none = { verdict: 'none', item: null, quote: null, line: null };
  it('with no search to make, none is asked for, whatever was flagged: a headline with no body, a report, anything', async () => {
    for (const canSearch of [false, undefined, null, 'yes', 1]) {
      const { paidStep, calls } = modelOf({ one: { flagged: [1, 2, 3] }, two: none });
      const out = await runCheck(withNews([bare('a', 0), bare('b', 1), bare('c', 2)], { canSearch, paidStep }));
      expect(calls.map((c) => [c.step, c.search]), String(canSearch)).toEqual([['one', null], ['two', null]]);
      // with no search, step two reads three of its own
      expect(out.record.paid[1]).toMatchObject({ searched: false, searchFor: null });
      expect(out.record.paid[1].handed.map((h) => h.id)).toEqual(['c', 'b', 'a']);
    }
  });
  it('with a search: one is asked for a flagged headline that has no body, and step two reads two of its own beside what was found', async () => {
    const found = { items: [{ url: 'https://markets.example.com/deere', title: 'Deere dealers report cancellations', host: 'markets.example.com', publishedDate: '2027-02-11', highlights: [BODY] }] };
    const { paidStep, calls } = modelOf({ one: { flagged: [1, 2, 3] }, two: none, found });
    const out = await runCheck(withNews([bare('a', 0), bare('b', 1), bare('c', 2)], { canSearch: true, paidStep }));
    expect(calls.map((c) => [c.step, c.search])).toEqual([['one', null], ['two', { symbol: 'DE', question: bare('c', 2).title }]]);
    expect(out.record.paid[1]).toMatchObject({ searched: true, searchFor: 'c' });
    expect(out.record.paid[1].handed.map((h) => h.kind)).toEqual(['headline', 'headline', 'found']);
    expect(out.record.paid[1].handed.slice(0, 2).map((h) => h.id)).toEqual(['c', 'b']);
  });
  it('with a search, but every flagged headline has its own text: no search is asked for', async () => {
    const { paidStep, calls } = modelOf({ one: { flagged: [1] }, two: none });
    await runCheck(withNews([item('a')], { canSearch: true, paidStep }));
    expect(calls.map((c) => [c.step, c.search])).toEqual([['one', null], ['two', null]]);
  });
});

describe('an unusual move (addition 1): an ordinary check, the three moves side by side, no cause written', () => {
  const moved = [session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 })];
  it('a move with nothing else new, and no search to make: nothing is paid, and the line states the three moves', async () => {
    const out = await runCheck(withSessions(moved));
    expect([out.result, out.reason, out.paidSteps]).toEqual(['quiet', 'moved_no_reading', 0]);
    expect(out.line.text).toBe('DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%.');
    expect(out.items).toEqual([{ kind: 'move', id: 'move:2027-02-11', symbol: 'DE', day: NIGHT, move: -0.094, fundSymbol: 'XLI', fundMove: -0.012, marketSymbol: 'SPY', marketMove: 0.004 }]);
    expect(out.record.decisions.find((d) => d.step === 'paid').code).toBe('not_run_move_alone_no_search');
  });
  it('with a search: one search, step two reads the move and what was found; nothing found is quiet with "We found no public cause."', async () => {
    const found = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: '2027-02-11', highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
    const { paidStep, calls } = modelOf({ two: { verdict: 'none', item: null, quote: null, line: null }, found });
    const out = await runCheck({ ...withSessions(moved), canSearch: true, paidStep });
    expect(calls.map((c) => [c.step, c.search])).toEqual([['two', { symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-11?' }]]);
    expect([out.result, out.reason, out.paidSteps]).toEqual(['quiet', 'moved_nothing_found', 1]);
    expect(out.line.text).toBe('DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%. We found no public cause.');
  });
  it('with a search that finds a page the model reads as bearing: an ordinary result, tied to that page, with its quote', async () => {
    const found = { items: [{ url: 'https://markets.example.com/deere', title: 'Deere dealers report cancellations', host: 'markets.example.com', publishedDate: '2027-02-11', highlights: [BODY] }] };
    const { paidStep } = modelOf({ two: { verdict: 'strained', item: 2, quote: QUOTE, line: LINE }, found });
    const out = await runCheck({ ...withSessions(moved), canSearch: true, paidStep });
    expect([out.result, out.reason]).toEqual(['strained', 'model_strained']);
    expect(out.items).toEqual([{ kind: 'found', id: expect.stringMatching(/^found:[0-9a-f]{16}$/), title: 'Deere dealers report cancellations', url: 'https://markets.example.com/deere', source: 'markets.example.com', publication: 'markets.example.com', publishedDate: '2027-02-11', quote: QUOTE }]);
    expect(out.known.add).toMatchObject({ text: LINE, quote: QUOTE, source: { from: 'monitor', url: 'https://markets.example.com/deere', publishedDate: '2027-02-11', newsId: null } });
  });
  it('a move beside a new headline joins step one\'s list; step one flagging nothing ends it as "moved, nothing found"', async () => {
    const base = withNews([item('a')]);
    const { paidStep, calls } = modelOf({ one: { flagged: [] } });
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: moved } }, paidStep });
    expect(out.record.paid[0].handed.map((h) => h.kind)).toEqual(['move', 'headline']);
    expect([out.reason, calls.length]).toEqual(['moved_nothing_found', 1]);
  });
  it('woken for a move the stored facts do not mark as unusual: the night\'s own move is stated; the same day woken for the check date states none', async () => {
    const plain = [session(NIGHT, 480, { move: -0.057, fundMove: -0.002, marketMove: 0.001 })];
    const out = await runCheck(withSessions(plain, { wakes: [{ wakeId: 'w', reason: 'unusual_move' }] }));
    expect([out.reason, out.line.text]).toEqual(['moved_no_reading', 'DE moved -5.7% on Thursday, February 11. Its sector fund moved -0.2% and the market +0.1%.']);
    expect((await runCheck(withSessions(plain))).line.code).toBe('quiet');
  });
  describe('a move with a part that is not stored is never the result: the line states the parts that are stored, and the gap is recorded (ruling 2 on session 1)', () => {
    const plain = session(NIGHT, 480, { move: -0.057, fundMove: -0.002, marketMove: 0.001 });
    const unusual = session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 });
    const noFund = (s) => ({ ...s, fund: { symbol: 'XLI', close: 141.3, move: null } });
    const noMarket = (s) => ({ ...s, market: { symbol: 'SPY', close: 702.1, move: null } });
    it('the fund\'s move not stored: quiet, the line states the stock\'s and the market\'s; the gap is listed as standing and moves no date', async () => {
      const out = await runCheck(withSessions([noFund(plain)], { wakes: [{ wakeId: 'w', reason: 'unusual_move' }] }));
      expect([out.result, out.reason, out.line]).toEqual(['quiet', 'moved_no_reading', { text: 'DE moved -5.7% on Thursday, February 11. The market moved +0.1%.', by: 'code', code: 'quiet_moved_no_reading_market' }]);
      expect(out.record.gaps).toEqual([{ code: 'moves_not_stored', symbol: 'DE', day: NIGHT, fundStored: false, marketStored: true, result: false, forward: false, standing: true, run: null }]);
      expect(out.nextCheck).toMatchObject({ date: '2027-02-19', broughtForward: false });
      expect(out.update).toMatchObject({ result: 'quiet', line: { code: 'quiet_moved_no_reading_market' }, items: [{ kind: 'move', day: NIGHT, move: -0.057, fundMove: null, marketMove: 0.001 }] });
      expect([out.health.after.state, out.carry.moveSaid]).toEqual(['holding', NIGHT]);
    });
    it('the market\'s move not stored, and neither stored: each its own line', async () => {
      const market = await runCheck(withSessions([noMarket(unusual)]));
      expect([market.result, market.line]).toEqual(['quiet', { text: 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2%.', by: 'code', code: 'quiet_moved_no_reading_fund' }]);
      expect(market.record.gaps.map((g) => [g.code, g.fundStored, g.marketStored, g.result])).toEqual([['moves_not_stored', true, false, false]]);
      const alone = await runCheck(withSessions([noFund(noMarket(unusual))]));
      expect([alone.result, alone.line]).toEqual(['quiet', { text: 'DE moved -9.4% on Thursday, February 11.', by: 'code', code: 'quiet_moved_no_reading_alone' }]);
    });
    it('with a search that finds nothing: the shorter line is followed by "We found no public cause."', async () => {
      const answers = { two: { verdict: 'none', item: null, quote: null, line: null }, found: { items: [] } };
      const rows = [
        [noFund(unusual), 'DE moved -9.4% on Thursday, February 11. The market moved +0.4%. We found no public cause.', 'quiet_moved_nothing_found_market'],
        [noMarket(unusual), 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2%. We found no public cause.', 'quiet_moved_nothing_found_fund'],
        [noFund(noMarket(unusual)), 'DE moved -9.4% on Thursday, February 11. We found no public cause.', 'quiet_moved_nothing_found_alone'],
      ];
      for (const [s, text, code] of rows) {
        const out = await runCheck({ ...withSessions([s]), canSearch: true, paidStep: modelOf(answers).paidStep });
        expect([out.result, out.reason, out.paidSteps, out.line], code).toEqual(['quiet', 'moved_nothing_found', 1, { text, by: 'code', code }]);
      }
    });
    it('whatever else applies is the result: a read-through beside it is a read-through, with the gap still recorded', async () => {
      const base = withNews([item('a')], { paidStep: modelOf({ one: { flagged: [2] }, two: { ...STRAINED, verdict: 'read_through' } }).paidStep });
      const out = await runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: [noMarket(unusual)] } } });
      expect([out.result, out.reason, out.line.by, out.known.add !== null]).toEqual(['read_through', 'model_read_through', 'model', true]);
      expect(out.record.gaps.map((g) => [g.code, g.result, g.standing])).toEqual([['moves_not_stored', false, true]]);
    });
    it('a strained plan\'s quiet check with such a move sends its update, as with any move', async () => {
      const out = await runCheck(withSessions([noFund(unusual)], { plan: planOf({ health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } }) }));
      expect(out.update).toMatchObject({ result: 'quiet', health: { before: 'strained', after: 'strained' }, line: { code: 'quiet_moved_no_reading_market' } });
    });
  });
  it('a strained plan\'s quiet check sends an update only when it has a move to state', async () => {
    const plan = planOf({ health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } });
    expect((await runCheck(withSessions(moved, { plan }))).update).toMatchObject({ result: 'quiet', line: { code: 'quiet_moved_no_reading' } });
    expect((await runCheck(inputs({ plan }))).update).toBe(null);
  });
});

describe('"what we know" (ruling 11): one entry a check, twelve `monitor` entries a plan, only the model\'s own sentence that passed', () => {
  const strainedBy = (o = {}) => modelOf({ one: { flagged: [1] }, two: { ...STRAINED, ...o } }).paidStep;
  it('the entry: the stock, the model\'s sentence, the quote, and where it came from', async () => {
    const out = await runCheck(withNews([item('a')], { paidStep: strainedBy() }));
    expect(out.known).toEqual({
      add: { kind: 'fact', symbol: 'DE', text: LINE, quote: QUOTE, source: { from: 'monitor', url: 'https://finance.example.com/a', publishedDate: '2027-02-11', newsId: 'a', checkId: out.checkId }, addedAt: NOW },
      drop: null,
    });
    expect(out.update.knownAdded).toBe(true);
  });
  it('no entry when the sentence did not pass, when nothing was found, when the link is already known, or when the thing has no link', async () => {
    expect((await runCheck(withNews([item('a')], { paidStep: strainedBy({ line: 'Sell Deere now.' }) }))).known.add).toBe(null);
    expect((await runCheck(withNews([item('a')], { paidStep: strainedBy({ verdict: 'none' }) }))).known.add).toBe(null);
    const known = [{ kind: 'fact', symbol: 'DE', text: 'x', source: { from: 'form', url: 'https://finance.example.com/a', publishedDate: '2027-02-01' }, addedAt: '2027-02-01T17:00:00.000Z' }];
    expect((await runCheck(withNews([item('a')], { plan: planOf({ known }), paidStep: strainedBy() }))).known.add).toBe(null);
    // a report has no link of its own
    const base = inputs({ paidStep: modelOf({ one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'DE reported earnings per share of 4.77', line: 'Deere reported earnings per share of 4.77.' } }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol: { DE: { state: 'read', reports: [{ date: NIGHT, timing: null, period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } } } } });
    expect([out.result, out.known.add, out.update.figures]).toEqual(['read_through', null, 'earnings_per_share_only']);
    expect(out.items[0]).toMatchObject({ kind: 'report', epsActual: 4.77, epsEstimate: 5.2, figures: 'earnings_per_share_only' });
  });
  it('at twelve `monitor` entries the oldest of them leaves; an entry from the form or the map never does', async () => {
    const monitor = (k) => ({ kind: 'fact', symbol: 'DE', text: `m${k}`, source: { from: 'monitor', url: `https://finance.example.com/m${k}`, publishedDate: '2027-02-02' }, addedAt: `2027-02-${String(2 + k).padStart(2, '0')}T12:00:00.000Z` });
    const form = { kind: 'fact', symbol: 'DE', text: 'the form\'s fact', source: { from: 'form', url: 'https://news.example.com/form', publishedDate: '2027-01-28' }, addedAt: '2027-01-01T00:00:00.000Z' };
    // twelve, stored out of order: the oldest is m0, added 2 Feb
    const twelve = [monitor(5), monitor(0), ...[1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map(monitor)];
    const full = await runCheck(withNews([item('a')], { plan: planOf({ known: [form, ...twelve] }), paidStep: strainedBy() }));
    expect(full.known.drop).toMatchObject({ text: 'm0' });
    expect(full.record.known.drop).toEqual({ url: 'https://finance.example.com/m0', addedAt: '2027-02-02T12:00:00.000Z' });
    const eleven = await runCheck(withNews([item('a')], { plan: planOf({ known: [form, ...twelve.slice(1)] }), paidStep: strainedBy() }));
    expect([eleven.known.add === null, eleven.known.drop]).toEqual([false, null]);
  });
});

describe('the next check: always moved, through the wake job\'s own function (rule 11)', () => {
  it('holding: five market days on; strained: the next market day; a gap that can heal: the next market day', async () => {
    // after Thursday 11 Feb 2027: 12, then (Presidents\' Day closed) 16, 17, 18, 19
    expect((await runCheck(inputs())).nextCheck).toMatchObject({ ok: true, date: '2027-02-19', rule: 'interval', intervalSessions: 5, broughtForward: false });
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: STRAINED });
    expect((await runCheck(withNews([item('a')], { paidStep }))).nextCheck).toMatchObject({ date: '2027-02-12', intervalSessions: 1, broughtForward: false });
    const gap = await runCheck({ ...inputs(), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect(gap.nextCheck).toMatchObject({ date: '2027-02-12', intervalSessions: 1, broughtForward: true });
    expect(gap.carry.gapRuns).toEqual({ [NEWS_GAP]: 1 });
  });
  it('after three checks in a row brought forward, the fourth is not: the plan\'s own schedule', async () => {
    const failing = (n) => runCheck({ ...inputs({ last: { ...LAST, gapRuns: { [NEWS_GAP]: n } } }), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect((await failing(2)).nextCheck).toMatchObject({ date: '2027-02-12', broughtForward: true });
    const fourth = await failing(3);
    expect([fourth.result, fourth.nextCheck.date, fourth.nextCheck.broughtForward, fourth.carry.gapRuns]).toEqual(['data_gap', '2027-02-19', false, { [NEWS_GAP]: 3 }]);
    // past its three checks the gap keeps its line without "We will check again on the next market day." (ruling 1 on
    // session 1); the update is sent, and the record says the promise was left out and why
    expect([fourth.line, fourth.reason]).toEqual([{ text: 'We could not read the news on DE for this check.', by: 'code', code: 'gap_news_short' }, 'news_not_read']);
    expect(fourth.update).toMatchObject({ result: 'data_gap', line: { text: 'We could not read the news on DE for this check.', by: 'code', code: 'gap_news_short' }, nextCheckDate: '2027-02-19' });
    expect(fourth.record.decisions.find((d) => d.step === 'line')).toMatchObject({ code: 'said_without_the_promise', facts: { code: 'gap_news', broughtForward: false, nextCheckDate: '2027-02-19' } });
    // the third still says it, and it is true: the next check is the next market day
    const third = await failing(2);
    expect([third.line.text, third.nextCheck.date]).toEqual(['We could not read the news on DE for this check. We will check again on the next market day.', '2027-02-12']);
    expect(third.record.decisions.some((d) => d.step === 'line')).toBe(false);
    // a strained plan is checked the next market day for its own reason, not the gap's: past its three the gap's line
    // is the shorter one there too (the ruling's letter: a gap past its three keeps its line without the last sentence)
    const strained = await runCheck({ ...inputs({ last: { ...LAST, gapRuns: { [NEWS_GAP]: 3 } }, plan: planOf({ health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } }) }), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect([strained.nextCheck.date, strained.nextCheck.broughtForward, strained.line.code]).toEqual(['2027-02-12', false, 'gap_news_short']);
    // the other gaps that promise, past their three: late prices, and a reading that did not finish
    const prices = await runCheck(withSessions([], { last: { ...LAST, gapRuns: { 'prices_not_in|DE|': 3 } } }));
    expect([prices.result, prices.line, prices.nextCheck.date]).toEqual(['data_gap', { text: 'The latest prices for DE are not in yet.', by: 'code', code: 'gap_prices_short' }, '2027-02-19']);
    const earnings = await runCheck({ ...inputs({ last: { ...LAST, gapRuns: { 'earnings_not_read|DE|': 3 } } }), readings: { ...inputs().readings, earnings: { state: 'failed', readAt: NOW, bySymbol: null } } });
    expect([earnings.result, earnings.reason, earnings.line, earnings.nextCheck.date]).toEqual(['data_gap', 'earnings_not_read', { text: 'This check could not finish its reading.', by: 'code', code: 'gap_reading_short' }, '2027-02-19']);
    const busy = await runCheck(withNews([item('a')], { last: { ...LAST, gapRuns: { 'budget_busy||': 3 } }, paidStep: modelOf({ refuse: 'open_full' }).paidStep }));
    expect([busy.result, busy.reason, busy.line.code, busy.nextCheck.date]).toEqual(['data_gap', 'budget_busy', 'gap_reading_short', '2027-02-19']);
    // and a check with no gap starts the count again
    expect((await runCheck(inputs({ last: { ...LAST, gapRuns: { [NEWS_GAP]: 3 } } }))).carry.gapRuns).toEqual({});
  });
  it('each gap has its own three checks: a peer\'s figures that never came do not use up the checks owed to the stock\'s own report (F-1\'s duty)', async () => {
    const counted = [{ symbol: 'DE', as: 'stock' }, { symbol: 'CNH', as: 'peer' }];
    const bySymbol = {
      DE: { state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2027-01-31', epsActual: null, epsEstimate: 5.2 }] },
      CNH: { state: 'read', reports: [{ date: '2027-02-08', timing: 'BeforeMarket', period: '2026-12-31', epsActual: null, epsEstimate: 0.36 }] },
    };
    const cnh = 'figures_not_out|CNH|CNH|2026-12-31|2027-02-08';
    const de = 'figures_not_out|DE|DE|2027-01-31|2027-02-11';
    const base = inputs({ counted, last: { ...LAST, gapRuns: { [cnh]: 3 } } });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.result, out.reason, out.line.code, out.nextCheck.date, out.nextCheck.broughtForward]).toEqual(['data_gap', 'figures_not_out', 'gap_figures', '2027-02-12', true]);
    expect(out.line.text.startsWith('DE\'s report for ')).toBe(true);
    expect(out.carry.gapRuns).toEqual({ [cnh]: 3, [de]: 1 });
    expect(out.record.gaps.map((g) => [g.symbol, g.result, g.forward, g.standing])).toEqual([['DE', true, true, false], ['CNH', false, false, true]]);
  });
  it('a report inside the interval sets the date, as the wake job\'s function decides it', async () => {
    const base = inputs();
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol: { DE: { state: 'read', reports: [{ date: '2027-02-17', timing: null, period: '2027-01-31', epsActual: null, epsEstimate: null }] } } } } });
    expect(out.nextCheck).toMatchObject({ date: '2027-02-17', rule: 'earnings', earningsSymbol: 'DE' });
  });
  it('an earnings read that failed is a gap, never "no report" (F-1): the next check is brought forward, and the date\'s own answer says the read failed', async () => {
    const base = inputs();
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { state: 'failed', readAt: NOW, bySymbol: null } } });
    expect([out.result, out.reason, out.line.code]).toEqual(['data_gap', 'earnings_not_read', 'gap_reading']);
    expect(out.nextCheck).toMatchObject({ date: '2027-02-12', broughtForward: true, earningsRead: 'failed', notRead: [{ symbol: 'DE', state: 'failed', reason: 'not_read' }] });
  });
  it('an option the wakes\' table does not hold: the date is refused by name, and the check\'s result still stands', async () => {
    const out = await runCheck(inputs({ plan: planOf({ choice: { symbol: 'DE', name: 'Deere & Company', option: 'sell' } }) }));
    expect([out.result, out.nextCheck.ok, out.nextCheck.code, out.update.nextCheckDate]).toEqual(['quiet', false, 'option_unknown', null]);
    // with no date to promise, a gap's line is said without "We will check again on the next market day."
    const gap = await runCheck({ ...inputs({ plan: planOf({ choice: { symbol: 'DE', name: 'Deere & Company', option: 'sell' } }) }), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect([gap.result, gap.line.code, gap.update.line.code, gap.update.nextCheckDate]).toEqual(['data_gap', 'gap_news_short', 'gap_news_short', null]);
  });
  it('a late report has no shorter line (past its three it is standing): if its promise cannot be kept, the check has no line, sends no update, and the record names it', async () => {
    const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2027-01-31', epsActual: null, epsEstimate: 5.2 }] } };
    const base = inputs({ plan: planOf({ choice: { symbol: 'DE', name: 'Deere & Company', option: 'sell' } }) });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.result, out.reason, out.line, out.update, out.record.updateNotSent]).toEqual(['data_gap', 'figures_not_out', null, null, 'no_line']);
    expect(out.record.decisions.find((d) => d.step === 'line')).toMatchObject({ code: 'not_said_next_check_is_later', facts: { code: 'gap_figures' } });
    // with a headline found beside it: there are items and no line. No update is made without a line (ruling 8 on
    // session 1); the record names the check so the night script can count it
    const read = withNews([item('a')], { plan: planOf({ choice: { symbol: 'DE', name: 'Deere & Company', option: 'sell' } }), paidStep: modelOf({ one: { flagged: [] } }).paidStep });
    const items = await runCheck({ ...read, readings: { ...read.readings, earnings: { ...read.readings.earnings, bySymbol } } });
    expect([items.result, items.line, items.items.map((i) => i.id), items.update, items.record.updateNotSent]).toEqual(['data_gap', null, ['a'], null, 'no_line_with_items']);
  });
});

describe('what is kept for the next check and for a second reader (rule 10)', () => {
  it('a first check measures from the plan\'s start and says "since you followed it"; it leaves the night\'s closes for the next', async () => {
    const base = inputs({ last: null, plan: planOf({ health: { state: 'not_checked' } }) });
    const start = { date: '2027-02-01', close: 500, fund: { symbol: 'XLI', close: 140 }, market: { symbol: 'SPY', close: 700 } };
    const out = await runCheck({ ...base, readings: { ...base.readings, start, prices: { ...base.readings.prices, sessions: [session(NIGHT, 510)] } } });
    expect(out.line.text).toBe('Nothing new on DE since you followed it.');
    expect(out.record.since).toEqual({ first: true, night: null, checkId: null, startDay: '2027-02-01' });
    // 510 over 500 is +2%
    expect(out.record.moves.stock).toMatchObject({ symbol: 'DE', fromClose: 500, toClose: 510 });
    expect(out.record.moves.stock.move).toBeCloseTo(0.02, 10);
    expect(out.carry).toEqual({ night: NIGHT, checkId: out.checkId, seen: { news: [], reports: [], moves: [] }, closes: { date: NIGHT, close: 510, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } }, priceTestedTo: null, priceStopped: null, unread: {}, dateReached: false, gapRuns: {}, rested: false, movesSince: NIGHT, moveSaid: null, readFrom: { news: NIGHT, earnings: NIGHT }, newsWaiting: 0 });
  });
  it('a headline once read stays read whether or not the vendor returns it tonight, so it is never paid for twice; while the news read fails the list is kept whole', async () => {
    const last = { ...LAST, seen: { news: ['still', 'old'], reports: ['DE|2026-10-31|2026-11-20'] } };
    const read = await runCheck(withNews([item('still', { publishedAt: '2027-02-09T13:00:00.000Z' })], { last }));
    // the ones the vendor no longer returns go to the front, which is the end the list is cut from
    expect(read.carry.seen).toEqual({ news: ['old', 'still'], reports: ['DE|2026-10-31|2026-11-20'], moves: [] });
    const failed = await runCheck({ ...inputs({ last }), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect(failed.carry.seen.news).toEqual(['still', 'old']);
    // gone one night and back the next: still read, and nothing is asked
    const back = await runCheck(withNews([item('old', { publishedAt: '2027-02-09T13:00:00.000Z' })], { last: { ...LAST, seen: { news: read.carry.seen.news, reports: [] } } }));
    expect([back.paidSteps, back.reason]).toEqual([0, 'nothing_new']);
  });
  it('the seen list holds 300 at most: past that, the ones the vendor no longer returns leave first', async () => {
    const ids = Array.from({ length: 300 }, (_, k) => `x${k}`);
    const { paidStep } = modelOf({ one: { flagged: [] } });
    // the vendor still returns x0 (the oldest in the list) and one new headline
    const out = await runCheck(withNews([item('x0', { publishedAt: '2027-02-09T13:00:00.000Z' }), item('a')], { last: { ...LAST, seen: { news: ids, reports: [] } }, paidStep }));
    const seen = out.carry.seen.news;
    expect([seen.length, seen.includes('x0'), seen.includes('a'), seen.includes('x1'), seen.includes('x2'), seen[seen.length - 1]]).toEqual([300, true, true, false, true, 'a']);
  });
  it('the night with no stored price is a gap by name, whatever the wrong-if\'s kind, and the last closes are kept to measure from', async () => {
    const out = await runCheck(withSessions([]));
    expect([out.result, out.reason, out.line.text]).toEqual(['data_gap', 'prices_not_in', 'The latest prices for DE are not in yet. We will check again on the next market day.']);
    expect(out.carry.closes).toEqual(LAST.closes);
    const failed = await runCheck({ ...inputs(), readings: { ...inputs().readings, prices: { state: 'failed', sessions: [], splits: [] } } });
    expect(failed.reason).toBe('prices_not_in');
  });
  it('the record names the plan and its revision, the night and its close, the wakes answered, and both versions', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: STRAINED });
    const out = await runCheck(withNews([item('a')], { wakes: [{ wakeId: 'w-1', reason: 'check_date' }, { wakeId: 'w-2', reason: 'request' }, { wakeId: 'w-3', reason: 'check_date' }], paidStep }));
    expect(out.record).toMatchObject({
      schema: 'fantasytrades.check/1', ruleVersion: 'plan-check/1', wordsVersion: 5, updateNotSent: null, priceTest: null, promptVersions: { one: expect.stringMatching(/^plan-check-one\/1:/), two: expect.stringMatching(/^plan-check-two\/1:/) },
      planId: 'plan-1', userId: 'player-1', planRev: 4, symbol: 'DE', night: NIGHT, nightCloseIso: '2027-02-11T21:00:00.000Z', at: NOW,
      wakes: [{ wakeId: 'w-1', reason: 'check_date' }, { wakeId: 'w-2', reason: 'request' }, { wakeId: 'w-3', reason: 'check_date' }], wokenBy: ['check_date', 'request'],
      since: { first: false, night: '2027-02-10', checkId: 'check-before' }, result: 'strained', reason: 'model_strained', paidSteps: 2,
    });
    expect(out.costUsd).toBeCloseTo(0.028, 10);
    expect(out.record.plan).toEqual({ wrongIf: NEWS_WRONG_IF, wrongIfKind: 'news', counted: [{ symbol: 'DE', as: 'stock' }], healthBefore: { state: 'holding', strainedChecks: 0, calmChecks: 0 } });
    // what was new against the last check, and what each paid step was handed, by id, length and hash
    expect(out.record.inputs.news.items).toEqual([{ id: 'a', title: item('a').title, url: 'https://finance.example.com/a', source: 'finance.example.com', publishedAt: '2027-02-11T13:40:00.000Z', bodyLength: BODY.length, bodyHash: expect.stringMatching(/^[0-9a-f]{64}$/), bodyCut: false, new: true, handed: true }]);
    expect(out.record.paid[1].handed).toEqual([{ n: 1, kind: 'headline', id: 'a', textLength: item('a').title.length + 1 + BODY.length, textHash: expect.stringMatching(/^[0-9a-f]{64}$/) }]);
    // the article's text is not stored whole: only the quote, at most 200 characters of it
    const text = JSON.stringify(out);
    expect(text).not.toContain('The dealers said the cancellations came mostly');
    expect(text).toContain(QUOTE);
  });
  it('the update a player gets, field by field', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: STRAINED });
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect(out.update).toEqual({
      schema: 'fantasytrades.update/1', updateId: expect.stringMatching(/^[0-9a-f]{64}$/), checkId: out.checkId, planId: 'plan-1', userId: 'player-1', symbol: 'DE', night: NIGHT, at: NOW,
      result: 'strained', health: { before: 'holding', after: 'strained' }, wokenBy: ['check_date'],
      line: { text: LINE, by: 'model', code: null },
      items: [{ kind: 'headline', id: 'a', title: item('a').title, url: 'https://finance.example.com/a', source: 'finance.example.com', publication: 'finance.example.com', publishedDate: '2027-02-11', quote: QUOTE }],
      moves: { from: '2027-02-10', to: NIGHT, stock: { symbol: 'DE', fromClose: 509.1, toClose: 509.1, move: 0 }, fund: { symbol: 'XLI', fromClose: 141.3, toClose: 141.3, move: 0 }, market: { symbol: 'SPY', fromClose: 702.1, toClose: 702.1, move: 0 } },
      figures: null, priceTest: null, knownAdded: true, planEnded: false, nextCheckDate: '2027-02-12', wordsVersion: 5,
      read: { headlines: 1, headlinesCut: false, priceNights: 1, reportCalendar: true },
    });
  });
  it('a search is recorded as it was asked, with each page it found, its source and its date (rule 10); its cost is in the check\'s cost', async () => {
    const moved = [session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 })];
    const found = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: '2027-02-11', highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
    const paidStep = async ({ search, build }) => { build(search ? found : null); return { ok: true, output: { verdict: 'none', item: null, quote: null, line: null }, model: 'row-model', costUsd: 0.02, searchCostUsd: 0.007, elapsedMs: 7 }; };
    const out = await runCheck({ ...withSessions(moved), canSearch: true, paidStep });
    expect(out.record.paid[0].search).toEqual({ symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-11?' });
    expect(out.record.paid[0].found).toEqual([{ id: expect.stringMatching(/^found:[0-9a-f]{16}$/), title: 'Stocks slip at midday', url: 'https://markets.example.com/wrap', source: 'markets.example.com', publishedDate: '2027-02-11' }]);
    expect([out.paidSteps, out.record.paid[0].costUsd, out.record.paid[0].searchCostUsd]).toEqual([1, 0.02, 0.007]);
    expect(out.costUsd).toBeCloseTo(0.027, 10);
    // with no search, neither is recorded
    const plain = await runCheck(withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { verdict: 'none', item: null, quote: null, line: null } }).paidStep }));
    expect([plain.record.paid[1].search, plain.record.paid[1].found]).toEqual([null, []]);
  });
  it('the record marks as handed only what step one was really sent: not what did not fit in twenty, and nothing when no call was made', async () => {
    const many = Array.from({ length: 20 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, { publishedAt: `2027-02-11T10:${String(k).padStart(2, '0')}:00.000Z`, body: null }));
    const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const base = withNews(many);
    const given = { ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } };
    const handedOf = (out) => out.record.inputs.news.items.filter((i) => i.handed).map((i) => i.id);
    // the report takes one of the twenty places: nineteen headlines go, the oldest (n00) does not
    const sent = await runCheck({ ...given, paidStep: modelOf({ one: { flagged: [] } }).paidStep });
    expect(sent.record.paid[0].handed.map((h) => h.kind).filter((k) => k === 'headline')).toHaveLength(19);
    expect(handedOf(sent)).toHaveLength(19);
    expect(handedOf(sent).includes('n00')).toBe(false);
    const refused = await runCheck({ ...given, paidStep: modelOf({ refuse: 'month_limit' }).paidStep });
    expect(handedOf(refused)).toEqual([]);
    // a report is not marked read after a refused reservation, nor a headline
    expect(refused.carry.seen).toEqual({ news: [], reports: [], moves: [] });
    expect(sent.carry.seen.reports).toEqual(['DE|2027-01-31|2027-02-11']);
  });
  it('more than twenty new headlines and a step one that did not finish: none is marked as seen, the ones past twenty included', async () => {
    const many = Array.from({ length: 23 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, { publishedAt: `2027-02-11T10:${String(k).padStart(2, '0')}:00.000Z`, body: null }));
    for (const one of [{ fail: 'timeout' }, { items: [1] }]) {
      const out = await runCheck(withNews(many, { paidStep: modelOf({ one }).paidStep }));
      expect([out.result, out.carry.seen.news], JSON.stringify(one)).toEqual(['data_gap', []]);
    }
    expect((await runCheck(withNews(many, { paidStep: modelOf({ refuse: 'month_limit' }).paidStep }))).carry.seen.news).toEqual([]);
  });
  it('an answer that could not be read is kept nowhere: not step one\'s, not step two\'s, not a refused claim\'s', async () => {
    const models = [
      { one: { items: [1], note: 'UNREADABLE-ONE' } },
      { one: { flagged: [1] }, two: { verdict: 'maybe', line: 'UNREADABLE-TWO' } },
      { one: { flagged: [1] }, two: { verdict: 'strained', item: 9, quote: QUOTE, line: 'REFUSED-THREE' } },
      { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: 'REFUSED-FOUR is not in the text', line: LINE } },
    ];
    for (const model of models) {
      const out = await runCheck(withNews([item('a')], { paidStep: modelOf(model).paidStep }));
      expect(out.result).toBe('data_gap');
      expect(JSON.stringify(out)).not.toMatch(/UNREADABLE-ONE|UNREADABLE-TWO|REFUSED-THREE|REFUSED-FOUR/);
    }
  });
  it('the check changes nothing it was handed', async () => {
    const { paidStep } = modelOf({ one: { flagged: [1] }, two: STRAINED });
    const given = withNews([item('a')], { paidStep });
    const before = JSON.stringify(given);
    await runCheck(given);
    expect(JSON.stringify(given)).toBe(before);
  });
});

describe('what the model\'s sentence may not say: whether a plan ended and whether a wrong-if was met are code\'s alone (rule 7; the fresh review\'s R-2)', () => {
  const said = async (line, plan = planOf()) => runCheck(withNews([item('a')], { plan, paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line } }).paidStep }));
  it.each([
    ['names the wrong-if and says the plan ended', 'The wrong-if was met and this plan has ended.', 'plan_words'],
    ['says a close was below the wrong-if level', 'Deere closed below the wrong-if level.', 'plan_words'],
    ['speaks to the player', 'Dealers told you that farms cancelled orders.', 'plan_words'],
    ['speaks of the plan', 'The plan is at risk after dealers said farms cancelled orders.', 'plan_words'],
    ['is three sentences', 'Dealers said farms cancelled orders. Deere did not comment. Orders for smaller machines held up.', 'more_than_one_sentence'],
    // session 3 (answer 6 of 23 Dec 2026): refused, never stripped. The characters are built from their numbers.
    ['hides "your plan" behind zero-width spaces', `Dealers said y${String.fromCharCode(0x200b)}our pl${String.fromCharCode(0x200b)}an has more cancelled orders.`, 'invisible_character'],
    ['goes on after a line break', 'Dealers said farms cancelled orders.\nNo more.', 'invisible_character'],
  ])('a sentence that %s is removed: code\'s line is shown, nothing joins what we know, and its words are kept nowhere', async (_what, line, code) => {
    for (const plan of [planOf(), withWrongIf(PRICE_WRONG_IF)]) {
      const out = await said(line, plan);
      expect([out.result, out.line.by, out.line.code, out.known.add, out.ends]).toEqual(['strained', 'code', 'strained_item', null, null]);
      expect(out.record.paid[1]).toMatchObject({ sentence: 'removed', removed: [{ code, length: line.length }] });
      expect(JSON.stringify(out)).not.toContain(line);
    }
  });
  it('one plain sentence about the item still passes, with or without its full stop', async () => {
    expect((await said(LINE)).line).toEqual({ text: LINE, by: 'model', code: null });
    expect((await said(LINE.slice(0, -1))).line.by).toBe('model');
  });
});

describe('a report\'s line is code\'s, always, and it names the figures as earnings per share (ruling 5; R-15; the round after the Gate B sitting, section 3)', () => {
  const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
  const run = (line, verdict = 'read_through', o = {}) => {
    const base = inputs({ ...o, paidStep: modelOf({ one: { flagged: [1] }, two: { verdict, item: 1, quote: 'reported earnings per share of 4.77', line } }).paidStep });
    return runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
  };
  const SENTENCES = [
    ['one that would have passed', 'Deere reported earnings per share of 4.77 against an expected 5.2.'],
    ['one that repeats the report\'s two dates', 'Deere reported earnings per share of 4.77 for the period ending 2027-01-31, on 2027-02-11.'],
    ['one that does not name the figures', 'Deere reported 4.77 against an expected 5.2.'],
    ['one of advice', 'You should sell your Deere shares before the next report.'],
    ['one with a tail', 'Deere reported earnings per share of 4.77."}'],
    ['none at all', null],
  ];
  it.each(SENTENCES)('%s: the line is code\'s approved one for the report, and the model\'s is not judged, not shown and kept nowhere', async (_what, line) => {
    const out = await run(line);
    expect([out.result, out.line]).toEqual(['read_through', { text: 'A new report may relate to your reason: DE\'s earnings per share, reported Thursday, February 11.', by: 'code', code: 'read_through_report' }]);
    // counted apart: not passed, not removed. The verdict, the item and the quote are as judged
    expect(out.record.paid[1]).toMatchObject({ sentence: 'report_line_is_codes', removed: [], verdict: 'read_through', itemId: 'DE|2027-01-31|2027-02-11', quote: 'reported earnings per share of 4.77' });
    expect(out.record.decisions.find((d) => d.step === 'paid_two').facts.sentence).toBe('report_line_is_codes');
    expect(out.known.add).toBe(null);
    expect(out.update.figures).toBe('earnings_per_share_only');
    if (line !== null) expect(JSON.stringify(out)).not.toContain(line.slice(0, 40));
  });
  it('strained by a report, and a wrong-if claimed on one, have their own approved lines', async () => {
    expect((await run('Deere reported earnings per share of 4.77.', 'strained')).line).toEqual({ text: 'A new report may go against your reason: DE\'s earnings per share, reported Thursday, February 11.', by: 'code', code: 'strained_report' });
    expect((await run('Deere reported earnings per share of 4.77.', 'wrong_if_claim', { plan: withWrongIf(FIGURE_WRONG_IF) })).line).toMatchObject({ by: 'code', code: 'strained_wrong_if_report' });
  });
  it('a quote that is not in the report\'s sentence is still refused', async () => {
    const base = inputs({ paidStep: modelOf({ one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: 'reported revenue of 4.77 billion', line: null } }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.result, out.record.refusedClaim, out.record.paid[1].sentence]).toEqual(['data_gap', 'quote_not_in_item', null]);
  });
});

describe('what the check read, on the update (the round after the Gate B sitting, section 6)', () => {
  const readOf = async (o) => (await runCheck(o)).update.read;
  const readings = (over, o = {}) => { const base = inputs(o); return { ...base, readings: { ...base.readings, ...over } }; };
  it('the headlines it was handed, new or not, and whether the vendor\'s list was cut', async () => {
    const { paidStep } = modelOf({ one: { flagged: [] } });
    expect(await readOf(withNews([item('a'), item('b')], { paidStep }))).toMatchObject({ headlines: 2, headlinesCut: false });
    // both seen by an earlier check: still handed in, and nothing is paid
    expect(await readOf(withNews([item('a'), item('b')], { last: { ...LAST, seen: { news: ['a', 'b'], reports: [], moves: [] } } }))).toMatchObject({ headlines: 2 });
    const cut = withNews([item('a')], { paidStep });
    cut.readings.news.cut = true;
    expect(await readOf(cut)).toMatchObject({ headlines: 1, headlinesCut: true });
    // a read that failed handed in none, whatever else it says
    expect(await readOf(readings({ news: { state: 'failed', reason: 'timeout', cut: true, items: [item('a')] } }))).toMatchObject({ headlines: 0, headlinesCut: false });
  });
  it('the nights of stored prices: each day with a stored close up to the night, once; a first check\'s starting night among them', async () => {
    const days = [session('2027-02-09'), session('2027-02-10'), session(NIGHT)];
    expect(await readOf(withSessions(days))).toMatchObject({ priceNights: 3 });
    const start = { date: '2027-02-08', close: 505, fund: { symbol: 'XLI', close: 141 }, market: { symbol: 'SPY', close: 701 } };
    const first = withSessions(days, { last: null });
    expect(await readOf({ ...first, readings: { ...first.readings, start } })).toMatchObject({ priceNights: 4 });
    // the starting night listed among the days too is one night, and a day with no close is none
    expect(await readOf({ ...first, readings: { ...first.readings, start: { ...start, date: '2027-02-09' } } })).toMatchObject({ priceNights: 3 });
    expect(await readOf(withSessions([session('2027-02-09'), { ...session('2027-02-10'), close: null }, session(NIGHT)]))).toMatchObject({ priceNights: 2 });
    // a read that failed is no night read, whatever is beside it
    for (const sessions of [[], days]) expect(await readOf(readings({ prices: { state: 'failed', source: 'row', sessions, splits: [] } }))).toMatchObject({ priceNights: 0 });
  });
  it('the report calendar is "read" only when it was read for the plan\'s own stock', async () => {
    const row = async (earnings) => (await readOf(readings({ earnings }))).reportCalendar;
    expect(await row({ state: 'read', readAt: NOW, bySymbol: { DE: { state: 'read', reports: [] } } })).toBe(true);
    // a peer whose read failed does not undo the stock's own
    expect(await row({ state: 'read', readAt: NOW, bySymbol: { DE: { state: 'read', reports: [] }, CNH: { state: 'failed' } } })).toBe(true);
    expect(await row({ state: 'read', readAt: NOW, bySymbol: { DE: { state: 'failed' }, CNH: { state: 'read', reports: [] } } })).toBe(false);
    expect(await row({ state: 'read', readAt: NOW, bySymbol: { DE: { state: 'unknown' } } })).toBe(false);
    expect(await row({ state: 'read', readAt: NOW, bySymbol: { CNH: { state: 'read', reports: [] } } })).toBe(false);
    expect(await row({ state: 'failed', reason: 'timeout', bySymbol: null })).toBe(false);
  });
  it('a check that sends no update stores none, and its own record holds no such block', async () => {
    const out = await runCheck(inputs({ plan: planOf({ health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } }) }));
    expect([out.result, out.update, out.record.updateNotSent]).toEqual(['quiet', null, 'strained_quiet']);
    expect(Object.hasOwn(out.record, 'read')).toBe(false);
  });
});

describe('what a player\'s update never holds of a refused sentence: why, its category, its length, its hash (the round after the Gate B sitting, section 4)', () => {
  const LS = String.fromCharCode(10);
  it.each([
    ['a tail', `${LINE}"}x`, 'stray_tail', 'other'],
    ['a line break', `${LINE}${LS}more`, 'invisible_character', 'line_break_then_word'],
    ['a second sentence after a short capital word', 'Dealers near Mt. Vernon said farms cancelled orders.', 'more_than_one_sentence', 'after_short_capital_word'],
  ])('%s: the record says why and in one word what kind, and the update says neither', async (_what, line, code, category) => {
    const out = await runCheck(withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line } }).paidStep }));
    expect(out.record.paid[1]).toMatchObject({ sentence: 'removed', removed: [{ code, category, length: line.length, hash: expect.stringMatching(/^[0-9a-f]{64}$/) }] });
    expect(out.line).toMatchObject({ by: 'code', code: 'strained_item' });
    const sent = JSON.stringify(out.update);
    // ("other" is also a word of code's own line: a category that is a plain word is looked for as a field's value)
    for (const words of [code, `"${category}"`, 'removed', 'category', out.record.paid[1].removed[0].hash, 'Dealers near Mt']) expect(sent, words).not.toContain(words);
    expect(out.record.paid[1]).not.toHaveProperty('dropped');
  });
  it.each([
    ['closing marks', '"}', 'closers'], ['backticks', `]}${'`'.repeat(3)}`, 'backticks'], ['a line break, then a closing mark', `${LS}}`, 'line_break_then_closers'],
  ])('the answer\'s own ending, %s: the player reads the sentence without it, what is stored holds the sentence without it, and only the record says what was dropped', async (_what, tail, category) => {
    const run = (line) => runCheck(withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line } }).paidStep }));
    const out = await run(`${LINE}${tail}`);
    const plain = await run(LINE);
    expect(out.line).toEqual({ text: LINE, by: 'model', code: null });
    expect(out.known.add.text).toBe(LINE);
    expect(out.record.paid[1]).toMatchObject({ sentence: 'passed', removed: [], dropped: { code: 'tail_dropped', category } });
    expect(plain.record.paid[1]).not.toHaveProperty('dropped');
    // all the check gives back but the record's one note is what it gives for the sentence with no ending
    const { dropped: _note, ...step } = out.record.paid[1];
    expect({ ...out, record: { ...out.record, paid: [out.record.paid[0], step] } }).toEqual(plain);
    expect(JSON.stringify(out.update)).toBe(JSON.stringify(plain.update));
    for (const words of ['tail_dropped', 'dropped', category, JSON.stringify(tail).slice(1, -1)]) expect(JSON.stringify([out.update, out.known, out.line]).replaceAll('"}', ''), words).not.toContain(words);
    expect(JSON.stringify(out)).not.toContain(JSON.stringify(`${LINE}${tail}`).slice(1, -1));
  });
  it('the plan\'s own company name reaches the sentence\'s check as the plan writes it: the same sentence on the same item is kept with it and refused without it', async () => {
    const line = 'Dealers said DEERE cut orders for large tractors.';
    const run = (name) => { const p = withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line } }).paidStep }); return runCheck({ ...p, plan: { ...p.plan, choice: { ...p.plan.choice, name } } }); };
    expect((await run('DEERE & Company')).line).toEqual({ text: line, by: 'model', code: null });
    for (const name of [null, 'Some Other Company']) {
      const out = await run(name);
      expect(out.line.by).toBe('code');
      expect(out.record.paid[1].removed.map((x) => x.code)).toEqual(['stray_ticker']);
    }
  });
  it('an ending that was dropped hides no refusal: the record says both, and the player reads code\'s line', async () => {
    const line = 'You should sell your Deere shares now.';
    const out = await runCheck(withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, line: `${line}"}` } }).paidStep }));
    expect(out.record.paid[1]).toMatchObject({ sentence: 'removed', dropped: { code: 'tail_dropped', category: 'closers' }, removed: [{ code: 'forbidden', length: line.length, hash: expect.stringMatching(/^[0-9a-f]{64}$/) }] });
    expect(out.line).toMatchObject({ by: 'code', code: 'strained_item' });
    expect(out.known.add).toBe(null);
    expect(JSON.stringify(out)).not.toContain('sell your Deere');
    expect(JSON.stringify(out.update)).not.toMatch(/dropped|closers|forbidden/);
  });
});

describe('a call the vendor stopped at its ceiling (the round after the Gate B sitting, section 1 point 5)', () => {
  it('the paid step\'s record says so by name, from the vendor\'s own reply to the record: the call was made, it failed as cut off, and its cost is kept', async () => {
    const create = async () => ({ content: [{ type: 'text', text: '{"verdict":"strained","item":1,"quote":"farms had' }], stop_reason: 'max_tokens', usage: { input_tokens: 900, output_tokens: 600 } });
    const paidStep = async ({ step, build }) => {
      const request = build(null);
      if (step === 'one') return { ok: true, output: { flagged: [1] }, model: 'row-model', costUsd: 0.008, elapsedMs: 7 };
      return stepAnswerOf({ turn: await runTurn({ kind: 'step', system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens, create }) });
    };
    const out = await runCheck(withNews([item('a')], { paidStep }));
    expect([out.result, out.reason, out.line.code]).toEqual(['data_gap', 'reading_not_finished', 'gap_reading']);
    expect(out.record.paid[1]).toMatchObject({ step: 'two', called: true, ok: false, failed: 'output_cut_off', sentence: null });
    expect(out.record.paid[1].costUsd).toBeGreaterThan(0);
    expect(out.record.gaps.find((g) => g.code === 'reading_not_finished')).toMatchObject({ why: 'output_cut_off' });
  });
});

describe('code\'s fallback line for a report and for a move is its own: no filler words (ruling 3 on session 1)', () => {
  const two = (verdict, quote) => ({ verdict, item: 1, quote, line: null });
  it('a peer\'s report names the peer, not the plan\'s stock; the line holds no title and no publication', async () => {
    const counted = [{ symbol: 'DE', as: 'stock' }, { symbol: 'CNH', as: 'peer' }];
    // reported after the close on the day of the last check, and read by this one: the line says the report's own day
    const bySymbol = { DE: { state: 'read', reports: [] }, CNH: { state: 'read', reports: [{ date: '2027-02-10', timing: 'AfterMarket', period: '2026-12-31', epsActual: 0.31, epsEstimate: 0.36 }] } };
    const base = inputs({ counted, paidStep: modelOf({ one: { flagged: [1] }, two: two('strained', 'CNH reported earnings per share of 0.31') }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.result, out.line]).toEqual(['strained', { text: 'A new report may go against your reason: CNH\'s earnings per share, reported Wednesday, February 10.', by: 'code', code: 'strained_report' }]);
    expect(out.items).toMatchObject([{ kind: 'report', symbol: 'CNH', date: '2027-02-10' }]);
    expect(out.line.text).not.toMatch(/earnings calendar|source not stated|DE/);
  });
  it('a report read as matching a figure wrong-if: the report\'s own "not confirmed" line', async () => {
    const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const base = inputs({ plan: withWrongIf(FIGURE_WRONG_IF), paidStep: modelOf({ one: { flagged: [1] }, two: two('wrong_if_claim', 'reported earnings per share of 4.77') }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.result, out.ends, out.line]).toEqual(['strained', null, { text: 'A new report may match your wrong-if. It is not confirmed: DE\'s earnings per share, reported Thursday, February 11.', by: 'code', code: 'strained_wrong_if_report' }]);
  });
  it('a move read as bearing on the reason: the move\'s own line, with the stock\'s move and its day', async () => {
    const moved = [session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 })];
    const run = (verdict) => {
      const base = withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: two(verdict, 'Its sector fund XLI moved') }).paidStep });
      return runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: moved } } });
    };
    const strained = await run('strained');
    expect([strained.result, strained.line]).toEqual(['strained', { text: 'A price move may go against your reason: DE moved -9.4% on Thursday, February 11.', by: 'code', code: 'strained_move' }]);
    expect(strained.items).toMatchObject([{ kind: 'move', id: 'move:2027-02-11' }]);
    const through = await run('read_through');
    expect([through.result, through.line]).toEqual(['read_through', { text: 'A price move may relate to your reason: DE moved -9.4% on Thursday, February 11.', by: 'code', code: 'read_through_move' }]);
    expect(strained.line.text).not.toMatch(/stored prices|source not stated|price move,/);
  });
});

describe('a price test that cannot run is said once, then it is a standing gap (ruling 3 of the go; ruling 2 on session 1)', () => {
  const STOPPED = 'We can no longer test your price wrong-if on DE. A change to its shares means we cannot restate your level exactly.';
  const NOT_RUN = 'We could not test your price wrong-if on DE at this check.';
  const NEXT = { night: '2027-02-12', nightCloseIso: '2027-02-12T21:00:00.000Z', nowIso: '2027-02-13T12:00:00.000Z' };
  const BOTH = [session(NIGHT), session('2027-02-12')];
  const PRICE_PLAN = withWrongIf(PRICE_WRONG_IF);
  const STRAINED_PRICE_PLAN = withWrongIf(PRICE_WRONG_IF, { health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } });
  const FLAG = { running: false, why: 'price_split_no_ratio', since: NIGHT };
  // a split on the night with no exact ratio: the level cannot be restated from that day on
  const split = ({ news = [], sessions = null, ...o } = {}) => {
    const base = withNews(news, { plan: PRICE_PLAN, ...o });
    return { ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: sessions ?? base.readings.prices.sessions, splits: [{ date: NIGHT, kind: 'indicated' }] } } };
  };
  it('the first check that meets it: data_gap by its name, with the "can no longer test" line; the health and the schedule are as they were; the flag is on the update and the record', async () => {
    const out = await runCheck(split());
    expect([out.result, out.reason, out.ends]).toEqual(['data_gap', 'price_split_no_ratio', null]);
    expect(out.line).toEqual({ text: STOPPED, by: 'code', code: 'price_test_stopped' });
    expect(out.health.after).toMatchObject({ state: 'holding', strainedChecks: 0, calmChecks: 0 });
    expect(out.nextCheck).toMatchObject({ date: '2027-02-19', broughtForward: false });
    expect(out.record.gaps).toEqual([{ code: 'price_split_no_ratio', symbol: 'DE', day: NIGHT, result: true, forward: false, standing: false, run: null }]);
    expect([out.priceTest, out.update.priceTest, out.record.priceTest]).toEqual([FLAG, FLAG, FLAG]);
    expect(out.carry.priceStopped).toEqual({ why: 'price_split_no_ratio', since: NIGHT });
  });
  it('from the next check on, while the cause lasts: recorded on every check, not the result, no line of its own; the flag stays on every update', async () => {
    const first = await runCheck(split());
    const second = await runCheck(split({ ...NEXT, last: first.carry, sessions: BOTH }));
    expect([second.result, second.reason, second.line.text]).toEqual(['quiet', 'nothing_new', 'Nothing new on DE since the last check on Thursday, February 11.']);
    expect(second.record.gaps).toEqual([{ code: 'price_split_no_ratio', symbol: 'DE', day: NIGHT, said: true, result: false, forward: false, standing: true, run: null }]);
    expect([second.priceTest, second.update.priceTest, second.record.priceTest]).toEqual([FLAG, FLAG, FLAG]);
    expect(second.carry.priceStopped).toEqual({ why: 'price_split_no_ratio', since: NIGHT });
    expect(second.record.decisions.find((d) => d.step === 'price').facts.stopped).toEqual({ why: 'price_split_no_ratio', since: NIGHT, metBefore: true, heldUntested: false });
    expect(second.health.after.state).toBe('holding');
  });
  it('a read-through on a later check is a read-through again, and returns a strained plan to holding', async () => {
    const first = await runCheck(split({ plan: STRAINED_PRICE_PLAN }));
    expect([first.result, first.health.after.state, first.carry.priceStopped]).toEqual(['data_gap', 'strained', { why: 'price_split_no_ratio', since: NIGHT }]);
    const paidStep = modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } }).paidStep;
    const later = await runCheck(split({ ...NEXT, last: first.carry, plan: STRAINED_PRICE_PLAN, sessions: BOTH, news: [item('b', { publishedAt: '2027-02-12T13:40:00.000Z' })], paidStep }));
    expect([later.result, later.reason, later.line.by, later.health.after.state, later.known.add !== null]).toEqual(['read_through', 'model_read_through', 'model', 'holding', true]);
    expect(later.record.gaps.map((g) => [g.code, g.result, g.standing])).toEqual([['price_split_no_ratio', false, true]]);
    expect(later.update).toMatchObject({ result: 'read_through', health: { before: 'strained', after: 'holding' }, priceTest: FLAG });
  });
  it('with a headline read as a read-through beside it on the first check: still the gap, by the order of results; the item is shown under the price line, and nothing joins what we know', async () => {
    const out = await runCheck(split({ news: [item('a')], paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } }).paidStep }));
    expect([out.result, out.reason, out.line.code, out.known.add]).toEqual(['data_gap', 'price_split_no_ratio', 'price_test_stopped', null]);
    expect(out.update).toMatchObject({ result: 'data_gap', line: { text: STOPPED }, items: [{ id: 'a', quote: QUOTE }], knownAdded: false });
  });
  it('with a headline read as strained beside it: strained, as the order says; from the next check on the gap is standing all the same, and the flag has carried the news from the first', async () => {
    const out = await runCheck(split({ news: [item('a')], paidStep: modelOf({ one: { flagged: [1] }, two: STRAINED }).paidStep }));
    expect([out.result, out.line.by, out.record.gaps.map((g) => [g.code, g.result]), out.carry.priceStopped]).toEqual(['strained', 'model', [['price_split_no_ratio', true]], { why: 'price_split_no_ratio', since: NIGHT }]);
    // the flag is on the strained update: the price line itself was not this check's line
    expect(out.update.priceTest).toEqual(FLAG);
    // the ruling's letter: from the next check on, not the result and no line (the strained plan's quiet check sends nothing)
    const next = await runCheck(split({ ...NEXT, last: out.carry, plan: STRAINED_PRICE_PLAN, sessions: BOTH }));
    expect([next.result, next.reason, next.update, next.record.gaps.map((g) => [g.code, g.result, g.standing]), next.priceTest]).toEqual(['quiet', 'nothing_new', null, [['price_split_no_ratio', false, true]], FLAG]);
  });
  it('a night whose stored prices were not read cannot tell whether the cause lasts: the stop is kept as it was, and it is not said again when the prices are back', async () => {
    const first = await runCheck(split());
    const failed = split({ ...NEXT, last: first.carry });
    const noPrices = await runCheck({ ...failed, readings: { ...failed.readings, prices: { state: 'failed', source: 'row', sessions: [], splits: [] } } });
    expect([noPrices.result, noPrices.reason, noPrices.line.code]).toEqual(['data_gap', 'prices_not_in', 'gap_prices']);
    expect([noPrices.priceTest, noPrices.carry.priceStopped]).toEqual([FLAG, { why: 'price_split_no_ratio', since: NIGHT }]);
    expect(noPrices.record.decisions.find((d) => d.step === 'price').facts).toMatchObject({ restartedFromLevelDay: false, stopped: { why: 'price_split_no_ratio', since: NIGHT, metBefore: true, heldUntested: true } });
    // the gap is recorded on every check while it lasts, this one too: standing, with a mark that it was not tested
    expect(noPrices.record.gaps.map((g) => [g.code, g.result, g.standing, g.held ?? false])).toEqual([['prices_not_in', true, false, false], ['price_split_no_ratio', false, true, true]]);
    // Tuesday 16 February: the prices are read again and the split is still there: standing, not said a second time
    const back = await runCheck(split({ night: '2027-02-16', nightCloseIso: '2027-02-16T21:00:00.000Z', nowIso: '2027-02-17T12:00:00.000Z', last: noPrices.carry, sessions: [session(NIGHT), session('2027-02-12'), session('2027-02-16')] }));
    expect([back.result, back.line.code, back.record.gaps.map((g) => [g.code, g.result, g.standing]), back.carry.priceStopped]).toEqual(['quiet', 'quiet', [['price_split_no_ratio', false, true]], { why: 'price_split_no_ratio', since: NIGHT }]);
    // with no stop left by the last check, a night with no prices leaves none, and the flag says the test is not stopped
    const plain = inputs({ plan: PRICE_PLAN });
    const none = await runCheck({ ...plain, readings: { ...plain.readings, prices: { state: 'failed', source: 'row', sessions: [], splits: [] } } });
    expect([none.result, none.priceTest, none.carry.priceStopped]).toEqual(['data_gap', { running: true, why: null, since: null }, null]);
  });
  it('a night whose "not trusted" list was not read never looked at the split: the split is kept as it was, nothing is said, and it is not said again when the list is back', async () => {
    const first = await runCheck(split());
    expect(first.line.text).toBe(STOPPED);
    const noList = await runCheck(split({ ...NEXT, last: first.carry, sessions: BOTH, notTrusted: null }));
    expect([noList.result, noList.reason, noList.line.code]).toEqual(['quiet', 'nothing_new', 'quiet']);
    expect([noList.priceTest, noList.update.priceTest, noList.carry.priceStopped]).toEqual([FLAG, FLAG, { why: 'price_split_no_ratio', since: NIGHT }]);
    expect(noList.record.gaps.map((g) => [g.code, g.kind ?? null, g.result, g.standing, g.held ?? false])).toEqual([['price_not_trusted', 'list_not_read', false, true, false], ['price_split_no_ratio', null, false, true, true]]);
    expect(noList.record.decisions.find((d) => d.step === 'price').facts.stopped).toEqual({ why: 'price_split_no_ratio', since: NIGHT, metBefore: true, heldUntested: true });
    // Tuesday 16 February: the list is read again and the split is still there: standing, not said a second time, since the first night
    const back = await runCheck(split({ night: '2027-02-16', nightCloseIso: '2027-02-16T21:00:00.000Z', nowIso: '2027-02-17T12:00:00.000Z', last: noList.carry, sessions: [session(NIGHT), session('2027-02-12'), session('2027-02-16')] }));
    expect([back.result, back.line.code, back.record.gaps.map((g) => [g.code, g.result, g.standing]), back.carry.priceStopped]).toEqual(['quiet', 'quiet', [['price_split_no_ratio', false, true]], { why: 'price_split_no_ratio', since: NIGHT }]);
    // a listed span left by the last check, and the list not read now: the same, held
    const listedBefore = await runCheck(inputs({ plan: PRICE_PLAN, last: { ...LAST, priceStopped: { why: 'price_not_trusted', since: '2027-02-10' } }, notTrusted: null }));
    expect([listedBefore.result, listedBefore.carry.priceStopped]).toEqual(['quiet', { why: 'price_not_trusted', since: '2027-02-10' }]);
    // a level that was unset is known to be set once the test reaches the list: the list not read is a new cause, and is said
    const unsetBefore = await runCheck(inputs({ plan: PRICE_PLAN, last: { ...LAST, priceStopped: { why: 'price_level_unset', since: '2027-02-10' } }, notTrusted: null }));
    expect([unsetBefore.result, unsetBefore.line.text, unsetBefore.carry.priceStopped]).toEqual(['data_gap', NOT_RUN, { why: 'price_not_trusted:list_not_read', since: NIGHT }]);
    // what the last check left is believed only when it names a cause the test knows
    const odd = await runCheck(inputs({ plan: PRICE_PLAN, last: { ...LAST, priceStopped: { why: 'something_else', since: '2027-02-10' } }, notTrusted: null }));
    expect([odd.result, odd.line.text, odd.carry.priceStopped]).toEqual(['data_gap', NOT_RUN, { why: 'price_not_trusted:list_not_read', since: NIGHT }]);
    // and on a night with no prices such a thing is not held: there is no stop to keep
    const plain = inputs({ plan: PRICE_PLAN, last: { ...LAST, priceStopped: { why: 'something_else', since: '2027-02-10' } } });
    const oddNoPrices = await runCheck({ ...plain, readings: { ...plain.readings, prices: { state: 'failed', source: 'row', sessions: [], splits: [] } } });
    expect([oddNoPrices.result, oddNoPrices.priceTest, oddNoPrices.carry.priceStopped, oddNoPrices.record.gaps.map((g) => g.code)]).toEqual(['data_gap', { running: true, why: null, since: null }, null, ['prices_not_in']]);
  });
  it('the "not trusted" list is handed in by the caller: listed days are a cause that lasts; a list that was not read is not; another kind of wrong-if never asks', async () => {
    const asked = [];
    const listed = await runCheck(inputs({ plan: PRICE_PLAN, notTrusted: (from, to) => { asked.push([from, to]); return { kind: 'stock_dividend_likely', from: '2027-02-09', to: '2027-02-09' }; } }));
    // asked from the level's day to the night, whatever day was last tested
    expect(asked).toEqual([['2027-02-01', NIGHT]]);
    expect([listed.result, listed.reason, listed.line, listed.ends]).toEqual(['data_gap', 'price_not_trusted', { text: STOPPED, by: 'code', code: 'price_test_stopped' }, null]);
    expect(listed.record.gaps[0]).toMatchObject({ code: 'price_not_trusted', kind: 'stock_dividend_likely', from: '2027-02-09', to: '2027-02-09' });
    expect([listed.carry.priceStopped, listed.update.priceTest]).toEqual([{ why: 'price_not_trusted', since: NIGHT }, { running: false, why: 'price_not_trusted', since: NIGHT }]);
    for (const notTrusted of [undefined, null, 'no', {}]) {
      const unread = await runCheck(inputs({ plan: PRICE_PLAN, notTrusted }));
      expect([unread.result, unread.reason, unread.record.gaps[0].kind, unread.line], String(notTrusted)).toEqual(['data_gap', 'price_not_trusted', 'list_not_read', { text: NOT_RUN, by: 'code', code: 'price_test_not_run' }]);
      expect(unread.carry.priceStopped).toEqual({ why: 'price_not_trusted:list_not_read', since: NIGHT });
      // a close far under the level does not end the plan while the list is not read
      const far = await runCheck({ ...inputs({ plan: PRICE_PLAN, notTrusted }), readings: { ...inputs().readings, prices: { state: 'read', source: 'row', sessions: [session(NIGHT, 100)], splits: [] } } });
      expect([far.result, far.ends]).toEqual(['data_gap', null]);
    }
    const news = await runCheck(inputs({ notTrusted: () => { throw new Error('asked for a news wrong-if'); } }));
    expect([news.result, news.priceTest, news.update.priceTest, news.record.priceTest, news.carry.priceStopped]).toEqual(['quiet', null, null, null, null]);
  });
  it('the other causes are said as "could not test at this check": a split answer that was never recorded, a level that cannot be worked out', async () => {
    const base = inputs({ plan: PRICE_PLAN });
    const unknown = await runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, splits: [{ date: NIGHT, kind: 'unknown' }] } } });
    expect([unknown.result, unknown.reason, unknown.line, unknown.carry.priceStopped.why]).toEqual(['data_gap', 'price_splits_unknown', { text: NOT_RUN, by: 'code', code: 'price_test_not_run' }, 'price_splits_unknown']);
    const unset = await runCheck(inputs({ plan: withWrongIf({ ...PRICE_WRONG_IF, value: { ...PRICE_WRONG_IF.value, direction: 'sideways' } }) }));
    expect([unset.result, unset.reason, unset.line.code, unset.update.priceTest]).toEqual(['data_gap', 'price_level_unset', 'price_test_not_run', { running: false, why: 'price_level_unset', since: NIGHT }]);
  });
  it('a price test that runs says so: the flag is "running" on the update and the record, and nothing is carried', async () => {
    const out = await runCheck(inputs({ plan: PRICE_PLAN }));
    const running = { running: true, why: null, since: null };
    expect([out.result, out.priceTest, out.update.priceTest, out.record.priceTest, out.carry.priceStopped]).toEqual(['quiet', running, running, running, null]);
  });
  it('the cause goes away: the test runs again from the level\'s own day, the flag clears, and a close it could not test before ends the plan', async () => {
    // the market days after the level's day (Monday 1 Feb) up to the night
    const days = ['2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', NIGHT];
    const last = { ...LAST, priceStopped: { why: 'price_not_trusted', since: '2027-02-05' } };
    const running = { running: true, why: null, since: null };
    const calm = await runCheck(withSessions(days.map((d) => session(d)), { plan: PRICE_PLAN, last }));
    expect([calm.result, calm.priceTest, calm.update.priceTest, calm.carry.priceStopped, calm.carry.priceTestedTo]).toEqual(['quiet', running, running, null, NIGHT]);
    expect(calm.record.decisions.find((d) => d.step === 'price').facts).toMatchObject({ restartedFromLevelDay: true, tested: days, stopped: null });
    // a close of 430 on 3 Feb, under the level of 435.54, on a day the stopped test never reached
    const closes = days.map((d) => session(d, d === '2027-02-03' ? 430 : 509.1));
    const hit = await runCheck(withSessions(closes, { plan: PRICE_PLAN, last }));
    expect([hit.result, hit.ends.day, hit.ends.close, hit.line.text]).toEqual(['wrong_if', '2027-02-03', 430, 'DE closed at $430.00 on Wednesday, February 3, below your wrong-if level of $435.54. This plan has ended.']);
    // with no stop left by the last check, the test starts after the day last tested, as before
    const plain = await runCheck(withSessions(closes, { plan: PRICE_PLAN }));
    expect([plain.result, plain.record.decisions.find((d) => d.step === 'price').facts.tested, plain.record.decisions.find((d) => d.step === 'price').facts.restartedFromLevelDay]).toEqual(['quiet', [NIGHT], false]);
  });
  it('the same cause, already said, stays standing; a different cause, or one that went and came back, is said again', async () => {
    const listed = () => ({ kind: 'stock_dividend_likely', from: '2027-02-09', to: '2027-02-09' });
    const last = { ...LAST, priceStopped: { why: 'price_not_trusted:list_not_read', since: '2027-02-10' } };
    // the same cause: the list is still not read
    const same = await runCheck(inputs({ plan: PRICE_PLAN, last, notTrusted: null }));
    expect([same.result, same.carry.priceStopped, same.update.priceTest]).toEqual(['quiet', { why: 'price_not_trusted:list_not_read', since: '2027-02-10' }, { running: false, why: 'price_not_trusted:list_not_read', since: '2027-02-10' }]);
    // a different cause: the list is read now, and the days are on it
    const other = await runCheck(inputs({ plan: PRICE_PLAN, last, notTrusted: listed }));
    expect([other.result, other.line.code, other.carry.priceStopped]).toEqual(['data_gap', 'price_test_stopped', { why: 'price_not_trusted', since: NIGHT }]);
    // gone for one check, then back: said again, from the night it came back
    const gone = await runCheck(inputs({ plan: PRICE_PLAN, last }));
    expect([gone.priceTest.running, gone.carry.priceStopped]).toEqual([true, null]);
    const back = await runCheck(withSessions([session('2027-02-12')], { ...NEXT, plan: PRICE_PLAN, last: gone.carry, notTrusted: null }));
    expect([back.result, back.line.code, back.carry.priceStopped]).toEqual(['data_gap', 'price_test_not_run', { why: 'price_not_trusted:list_not_read', since: '2027-02-12' }]);
  });
});

describe('a gap past its three brought-forward checks keeps its line without the last sentence, and still shows what was found (rulings 7 and 8 of the go; ruling 1 on session 1)', () => {
  it('a reading that failed with its gap past three: the shorter line, the item, the plan\'s own schedule', async () => {
    const out = await runCheck(withNews([item('a')], { last: { ...LAST, gapRuns: { 'reading_not_finished||': 3 } }, paidStep: modelOf({ one: { fail: 'timeout' } }).paidStep }));
    expect([out.result, out.reason, out.line, out.nextCheck.date]).toEqual(['data_gap', 'reading_not_finished', { text: 'This check could not finish its reading.', by: 'code', code: 'gap_reading_short' }, '2027-02-19']);
    expect(out.update).toMatchObject({ result: 'data_gap', line: { code: 'gap_reading_short' }, items: [{ kind: 'headline', id: 'a' }], nextCheckDate: '2027-02-19' });
  });
});

describe('a reading that failed three times on the same new things is not paid for a fourth time (ruling 11 on session 1)', () => {
  const at = (day) => ({ night: day, nightCloseIso: `${day}T21:00:00.000Z`, nowIso: new Date(Date.parse(`${day}T12:00:00.000Z`) + 86_400_000).toISOString() });
  const on = (day, { news = [item('a')], sessions = null, ...o } = {}) => {
    const base = withNews(news, { ...at(day), ...o });
    return { ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: sessions ?? [session(day)] } } };
  };
  const failing = () => modelOf({ one: { fail: 'timeout' } }).paidStep;
  const SHORT = { text: 'This check could not finish its reading.', by: 'code', code: 'gap_reading_short' };
  const FULL = 'This check could not finish its reading. We will check again on the next market day.';
  it('three failed readings on one headline, each brought forward; the fourth check does not pay: it shows the headline under the short line and marks it seen; the fifth has nothing new', async () => {
    // Thursday 11 Feb, Friday 12, then (Presidents\' Day closed) Tuesday 16, Wednesday 17
    const one = await runCheck(on(NIGHT, { paidStep: failing() }));
    expect([one.result, one.reason, one.line.text, one.paidSteps, one.nextCheck.date, one.carry.unread]).toEqual(['data_gap', 'reading_not_finished', FULL, 1, '2027-02-12', { a: { failed: 1, why: 'timeout' } }]);
    const two = await runCheck(on('2027-02-12', { last: one.carry, paidStep: failing() }));
    expect([two.line.text, two.nextCheck.date, two.carry.unread]).toEqual([FULL, '2027-02-16', { a: { failed: 2, why: 'timeout' } }]);
    const three = await runCheck(on('2027-02-16', { last: two.carry, paidStep: failing() }));
    expect([three.line.text, three.nextCheck.date, three.carry.unread, three.carry.gapRuns]).toEqual([FULL, '2027-02-17', { a: { failed: 3, why: 'timeout' } }, { 'reading_not_finished||': 3 }]);
    // the fourth: no paid step is asked for at all
    const four = await runCheck(on('2027-02-17', { last: three.carry, paidStep: never }));
    expect([four.result, four.reason, four.line, four.paidSteps]).toEqual(['data_gap', 'reading_given_up', SHORT, 0]);
    expect(four.items).toEqual([{ kind: 'headline', id: 'a', title: item('a').title, url: 'https://finance.example.com/a', source: 'finance.example.com', publication: 'finance.example.com', publishedDate: '2027-02-11' }]);
    expect(four.update).toMatchObject({ result: 'data_gap', line: SHORT, items: [{ id: 'a' }] });
    // named in the record as not read, and why; marked as seen; nothing left to count; the plan\'s own schedule
    expect(four.record.gaps).toEqual([{ code: 'reading_given_up', things: [{ id: 'a', kind: 'headline', failed: 3, why: 'timeout' }], result: true, forward: false, standing: false, run: null }]);
    expect(four.record.decisions.find((d) => d.step === 'given_up')).toMatchObject({ code: 'not_read_again', facts: { things: [{ id: 'a', kind: 'headline', failed: 3, why: 'timeout' }], after: 3 } });
    expect(four.record.decisions.find((d) => d.step === 'paid').code).toBe('not_run_nothing_new');
    expect([four.carry.seen.news, four.carry.unread, four.carry.gapRuns, four.nextCheck.date, four.nextCheck.broughtForward]).toEqual([['a'], {}, {}, '2027-02-24', false]);
    expect(four.health.after.state).toBe('holding');
    const five = await runCheck(on('2027-02-24', { last: four.carry, paidStep: never }));
    expect([five.result, five.reason, five.line.text]).toEqual(['quiet', 'nothing_new', 'Nothing new on DE since the last check on Wednesday, February 17.']);
  });
  it('what counts as a failed reading, and on which things: a failed turn, an answer that could not be read, a refused claim, a lost call; the things that reading was handed', async () => {
    const whyOf = async (model) => (await runCheck(on(NIGHT, { paidStep: modelOf(model).paidStep }))).carry.unread;
    expect(await whyOf({ one: { fail: 'timeout' } })).toEqual({ a: { failed: 1, why: 'timeout' } });
    expect(await whyOf({ one: { items: [1] } })).toEqual({ a: { failed: 1, why: 'answer_unreadable' } });
    expect(await whyOf({ one: { flagged: [1] }, two: { fail: 'call_lost' } })).toEqual({ a: { failed: 1, why: 'call_lost' } });
    expect(await whyOf({ one: { flagged: [1] }, two: { verdict: 'strained', item: 9, quote: QUOTE, line: LINE } })).toEqual({ a: { failed: 1, why: 'claim_refused' } });
    // step one read two headlines and flagged one; step two failed on it: only the flagged one is counted, the other is read
    const two = await runCheck(on(NIGHT, { news: [item('a'), item('b', { publishedAt: '2027-02-11T13:00:00.000Z' })], paidStep: modelOf({ one: { flagged: [1] }, two: { fail: 'timeout' } }).paidStep }));
    expect([two.carry.unread, two.carry.seen.news]).toEqual([{ a: { failed: 1, why: 'timeout' } }, ['b']]);
    // step one flagged four and step two takes three: its failure counts against the three it was handed, not the fourth
    const four = Array.from({ length: 4 }, (_, k) => item(`f${k}`, { publishedAt: `2027-02-11T10:0${k}:00.000Z` }));
    const three = await runCheck(on(NIGHT, { news: four, paidStep: modelOf({ one: { flagged: [1, 2, 3, 4] }, two: { fail: 'timeout' } }).paidStep }));
    expect([Object.keys(three.carry.unread).sort(), three.carry.unread.f3, three.carry.seen.news]).toEqual([['f1', 'f2', 'f3'], { failed: 1, why: 'timeout' }, []]);
    // a reading that finishes clears the count: the thing is read
    const read = await runCheck(on(NIGHT, { last: { ...LAST, unread: { a: { failed: 2, why: 'timeout' } } }, paidStep: modelOf({ one: { flagged: [] } }).paidStep }));
    expect([read.carry.unread, read.carry.seen.news]).toEqual([{}, ['a']]);
  });
  it('a check that made no reading on a thing neither adds to its count nor clears it: a refused reservation, paid calls stopped, a strained plan\'s rest turn', async () => {
    const before = { a: { failed: 2, why: 'timeout' } };
    for (const refuse of ['month_limit', 'open_full', 'paid_calls_stopped']) {
      const out = await runCheck(on(NIGHT, { last: { ...LAST, unread: before }, paidStep: modelOf({ refuse }).paidStep }));
      expect([out.result, out.carry.unread], refuse).toEqual(['data_gap', before]);
      expect((await runCheck(on(NIGHT, { paidStep: modelOf({ refuse }).paidStep }))).carry.unread, refuse).toEqual({});
    }
    const rest = await runCheck(on(NIGHT, { last: { ...LAST, unread: before }, plan: planOf({ health: { state: 'strained', strainedChecks: 3, calmChecks: 0 } }) }));
    expect([rest.reason, rest.carry.unread]).toEqual(['rest_turn', before]);
    // a refusal with a code the check does not know is said as a reading that did not finish, and made no call: not counted either
    const unknown = await runCheck(on(NIGHT, { last: { ...LAST, unread: before }, paidStep: modelOf({ refuse: 'ledger_fault' }).paidStep }));
    expect([unknown.result, unknown.reason, unknown.paidSteps, unknown.carry.unread]).toEqual(['data_gap', 'reading_not_finished', 0, before]);
    // step one read the headline and step two's reservation was refused: no reading failed on it
    const second = await runCheck(on(NIGHT, { last: { ...LAST, unread: before }, paidStep: modelOf({ one: { flagged: [1] }, refuseTwo: 'ledger_fault' }).paidStep }));
    expect([second.reason, second.paidSteps, second.carry.unread]).toEqual(['reading_not_finished', 1, before]);
    // two failures are not three: the thing is handed to a paid step again
    const again = await runCheck(on(NIGHT, { last: { ...LAST, unread: before }, paidStep: failing() }));
    expect([again.paidSteps, again.carry.unread]).toEqual([1, { a: { failed: 3, why: 'timeout' } }]);
    // a thing that did not fit in the twenty handed to step one keeps its count through a reading that failed
    const many = Array.from({ length: 21 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, { publishedAt: `2027-02-11T10:${String(k).padStart(2, '0')}:00.000Z`, body: null }));
    const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const full = on(NIGHT, { news: many.slice(1), last: { ...LAST, unread: { n01: { failed: 2, why: 'timeout' } } }, paidStep: failing() });
    // the report takes one of the twenty places: nineteen headlines go, the oldest of the twenty new ones (n01) does not
    const left = await runCheck({ ...full, readings: { ...full.readings, earnings: { ...full.readings.earnings, bySymbol } } });
    expect(left.record.paid[0].handed.some((h) => h.id === 'n01')).toBe(false);
    expect([left.carry.unread.n01, left.carry.unread.n02, Object.keys(left.carry.unread).length]).toEqual([{ failed: 2, why: 'timeout' }, { failed: 1, why: 'timeout' }, 21]);
  });
  it('a new thing that arrives beside one read three times is read as usual; a finding leaves the old one waiting, unread and unpaid, and the next check gives it up under its own line', async () => {
    const counts = { a: { failed: 3, why: 'claim_refused' } };
    const last = { ...LAST, unread: counts };
    const news = [item('a'), item('b', { publishedAt: '2027-02-11T14:00:00.000Z' })];
    const strained = await runCheck(on(NIGHT, { last, news, paidStep: modelOf({ one: { flagged: [1] }, two: STRAINED }).paidStep }));
    expect(strained.record.paid[0].handed.map((h) => h.id)).toEqual(['b']);
    expect([strained.result, strained.line.by, strained.items.map((i) => [i.id, i.quote ?? null])]).toEqual(['strained', 'model', [['b', QUOTE]]]);
    expect([strained.carry.seen.news, strained.carry.unread, strained.record.gaps]).toEqual([['b'], counts, []]);
    expect(strained.record.decisions.find((d) => d.step === 'given_up')).toMatchObject({ code: 'waits', facts: { things: [], waiting: ['a'] } });
    // the next check: nothing is paid, and the old one is given up, shown under the short line, and marked seen
    const next = await runCheck(on('2027-02-12', { last: strained.carry, news, paidStep: never }));
    expect([next.result, next.reason, next.line, next.items.map((i) => i.id), next.paidSteps]).toEqual(['data_gap', 'reading_given_up', SHORT, ['a'], 0]);
    expect([[...next.carry.seen.news].sort(), next.carry.unread]).toEqual([['a', 'b'], {}]);
    // a read-through beside it keeps its whole effect: it is the result, and it joins what we know; the old one waits
    const through = await runCheck(on(NIGHT, { last, news, paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } }).paidStep }));
    expect([through.result, through.reason, through.line.by, through.items.map((i) => i.id), through.known.add?.text, through.carry.unread]).toEqual(['read_through', 'model_read_through', 'model', ['b'], LINE, counts]);
    // nothing flagged: the old one is given up by this check, shown first under the short line
    const quiet = await runCheck(on(NIGHT, { last, news, paidStep: modelOf({ one: { flagged: [] } }).paidStep }));
    expect([quiet.result, quiet.line, quiet.items.map((i) => i.id), quiet.paidSteps]).toEqual(['data_gap', SHORT, ['a', 'b'], 1]);
    // the new one's own reading fails: the short line of the things given up is said (it is said once; the other gap is
    // said again), the new failure is counted, and the next check is brought forward for it
    const failed = await runCheck(on(NIGHT, { last, news, paidStep: failing() }));
    expect([failed.result, failed.reason, failed.line, failed.items.map((i) => i.id)]).toEqual(['data_gap', 'reading_given_up', SHORT, ['a', 'b']]);
    expect([failed.carry.unread, failed.carry.seen.news, failed.nextCheck.date, failed.nextCheck.broughtForward]).toEqual([{ b: { failed: 1, why: 'timeout' } }, ['a'], '2027-02-12', true]);
  });
  it('a count stays until its thing is read or given up: a night whose news was not read, or that did not return the headline, neither adds to it nor clears it', async () => {
    for (const failed of [2, 3]) {
      const counts = { a: { failed, why: 'timeout' } };
      const base = on(NIGHT, { last: { ...LAST, unread: counts }, paidStep: never });
      const noNews = await runCheck({ ...base, readings: { ...base.readings, news: { state: 'failed', reason: 'timeout' } } });
      expect([noNews.result, noNews.reason, noNews.carry.unread, noNews.carry.seen.news], String(failed)).toEqual(['data_gap', 'news_not_read', counts, []]);
      // the vendor leaves the headline out for a night
      const leftOut = await runCheck(on(NIGHT, { news: [], last: { ...LAST, unread: counts }, paidStep: never }));
      expect([leftOut.result, leftOut.carry.unread], String(failed)).toEqual(['quiet', counts]);
      // it comes back on the next check: at three it is given up, not paid for; at two it is handed to a paid step once more
      const back = await runCheck(on('2027-02-12', { last: leftOut.carry, paidStep: failed === 3 ? never : failing() }));
      expect([back.reason, back.paidSteps, back.carry.unread], String(failed)).toEqual(failed === 3 ? ['reading_given_up', 0, {}] : ['reading_not_finished', 1, { a: { failed: 3, why: 'timeout' } }]);
    }
    // a move and a report keep theirs the same way on a night that does not return them
    const others = { 'move:2027-02-10': { failed: 2, why: 'timeout' }, 'DE|2027-01-31|2027-02-10': { failed: 3, why: 'claim_refused' } };
    const none = await runCheck(on(NIGHT, { news: [], last: { ...LAST, unread: others }, paidStep: never }));
    expect([none.result, none.carry.unread]).toEqual(['quiet', others]);
    // no more than sixty counts are kept from one check to the next: past that the oldest go first
    const many = Object.fromEntries(Array.from({ length: 61 }, (_, k) => [`old${String(k).padStart(2, '0')}`, { failed: 1, why: 'timeout' }]));
    const capped = await runCheck(on(NIGHT, { news: [], last: { ...LAST, unread: many }, paidStep: never }));
    expect([Object.keys(capped.carry.unread).length, Object.keys(capped.carry.unread)[0], Object.keys(capped.carry.unread)[59]]).toEqual([60, 'old01', 'old60']);
    // a count that is not a count is not kept
    const junk = await runCheck(on(NIGHT, { news: [], last: { ...LAST, unread: { x: { failed: 0, why: 'timeout' }, y: null, z: { failed: 'two' } } }, paidStep: never }));
    expect(junk.carry.unread).toEqual({});
  });
  it('a headline read three times that sits behind twenty newer ones is given up like any other: named, shown and marked seen, and never handed to a paid step', async () => {
    const twenty = Array.from({ length: 20 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, { publishedAt: `2027-02-11T10:${String(k).padStart(2, '0')}:00.000Z`, body: null }));
    const old = item('a', { publishedAt: '2027-02-11T09:00:00.000Z' });
    const last = { ...LAST, unread: { a: { failed: 3, why: 'timeout' } } };
    const read = await runCheck(on(NIGHT, { news: [...twenty, old], last, paidStep: modelOf({ one: { flagged: [] } }).paidStep }));
    expect([read.record.paid[0].handed.length, read.record.paid[0].handed.some((h) => h.id === 'a')]).toEqual([20, false]);
    expect([read.result, read.reason, read.line, read.items[0].id, read.items.length]).toEqual(['data_gap', 'reading_given_up', SHORT, 'a', 5]);
    expect(read.record.gaps.find((g) => g.code === 'reading_given_up').things).toEqual([{ id: 'a', kind: 'headline', failed: 3, why: 'timeout' }]);
    expect([read.carry.seen.news.includes('a'), read.carry.seen.news.length, read.carry.unread]).toEqual([true, 21, {}]);
    // the reading of the twenty fails: the old one is given up all the same, and each of the twenty has one failure
    const failed = await runCheck(on(NIGHT, { news: [...twenty, old], last, paidStep: failing() }));
    expect([failed.reason, failed.line, failed.carry.seen.news, Object.keys(failed.carry.unread).length, failed.carry.unread.a ?? null, failed.carry.unread.n00]).toEqual(['reading_given_up', SHORT, ['a'], 20, null, { failed: 1, why: 'timeout' }]);
  });
  it('one check gives up no more things than its update shows: the rest wait, unread and unpaid, and the next check gives them up', async () => {
    const seven = Array.from({ length: 7 }, (_, k) => item(`h${k}`, { publishedAt: `2027-02-11T10:0${k}:00.000Z`, body: null }));
    const counts = Object.fromEntries(seven.map((i, k) => [`h${k}`, { failed: 3, why: 'timeout' }]));
    const first = await runCheck(on(NIGHT, { news: seven, last: { ...LAST, unread: counts }, paidStep: never }));
    // the newest five
    expect([first.reason, first.line, first.items.map((i) => i.id), first.paidSteps]).toEqual(['reading_given_up', SHORT, ['h6', 'h5', 'h4', 'h3', 'h2'], 0]);
    expect(first.record.decisions.find((d) => d.step === 'given_up').facts).toMatchObject({ things: [{ id: 'h6' }, { id: 'h5' }, { id: 'h4' }, { id: 'h3' }, { id: 'h2' }], waiting: ['h1', 'h0'] });
    expect([[...first.carry.seen.news].sort(), first.carry.unread]).toEqual([['h2', 'h3', 'h4', 'h5', 'h6'], { h0: counts.h0, h1: counts.h1 }]);
    const second = await runCheck(on('2027-02-12', { news: seven, last: first.carry, paidStep: never }));
    expect([second.reason, second.line, second.items.map((i) => i.id), second.carry.unread, second.carry.seen.news.length]).toEqual(['reading_given_up', SHORT, ['h1', 'h0'], {}, 7]);
    // a move that waits keeps the span it is read from open, so the next check still finds it
    const moved = session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 });
    const five = seven.slice(0, 5);
    const withMove = { ...Object.fromEntries(five.map((i, k) => [`h${k}`, { failed: 3, why: 'timeout' }])), 'move:2027-02-11': { failed: 3, why: 'timeout' } };
    const strained = await runCheck(on(NIGHT, { news: [...five, item('b', { publishedAt: '2027-02-11T14:00:00.000Z' })], sessions: [moved], canSearch: true, last: { ...LAST, unread: withMove }, paidStep: modelOf({ one: { flagged: [1] }, two: STRAINED }).paidStep }));
    // neither the move nor the five headlines are handed to a paid step: only the new headline is
    expect(strained.record.paid.map((p) => p.handed.map((h) => h.id))).toEqual([['b'], ['b']]);
    expect([strained.result, strained.items.map((i) => i.id), strained.carry.movesSince, strained.carry.seen.moves, Object.keys(strained.carry.unread).length]).toEqual(['strained', ['b'], LAST.movesSince, [], 6]);
    const after = await runCheck(on('2027-02-12', { news: five, sessions: [moved, session('2027-02-12')], canSearch: true, last: strained.carry, paidStep: never }));
    expect([after.reason, after.items.map((i) => i.id), after.carry.seen.moves, after.carry.unread]).toEqual(['reading_given_up', ['move:2027-02-11', 'h4', 'h3', 'h2', 'h1'], ['move:2027-02-11'], { h0: { failed: 3, why: 'timeout' } }]);
  });
  it('a price test met for the first time on the same check has the line: the things read three times wait for a check of their own', async () => {
    const last = { ...LAST, unread: { a: { failed: 3, why: 'timeout' } } };
    const base = on(NIGHT, { last, plan: withWrongIf(PRICE_WRONG_IF), paidStep: never });
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, splits: [{ date: NIGHT, kind: 'indicated' }] } } });
    expect([out.result, out.reason, out.line.code, out.items, out.carry.unread, out.carry.seen.news]).toEqual(['data_gap', 'price_split_no_ratio', 'price_test_stopped', [], last.unread, []]);
    // the next check: the price gap is standing, and the short line of the things given up is said
    const nextBase = on('2027-02-12', { last: out.carry, plan: withWrongIf(PRICE_WRONG_IF), sessions: [session(NIGHT), session('2027-02-12')], paidStep: never });
    const next = await runCheck({ ...nextBase, readings: { ...nextBase.readings, prices: { ...nextBase.readings.prices, splits: [{ date: NIGHT, kind: 'indicated' }] } } });
    expect([next.result, next.reason, next.line, next.items.map((i) => i.id), next.update.priceTest.running]).toEqual(['data_gap', 'reading_given_up', SHORT, ['a'], false]);
  });
  it('a report and a move are given up the same way, each shown by its own fields; a given-up move is not new again', async () => {
    const bySymbol = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const id = 'DE|2027-01-31|2027-02-11';
    const base = on(NIGHT, { news: [], last: { ...LAST, unread: { [id]: { failed: 3, why: 'claim_refused' } } }, paidStep: never });
    const report = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([report.result, report.reason, report.line, report.carry.seen.reports]).toEqual(['data_gap', 'reading_given_up', SHORT, [id]]);
    expect(report.update).toMatchObject({ items: [{ kind: 'report', id, symbol: 'DE', date: NIGHT, epsActual: 4.77, epsEstimate: 5.2, figures: 'earnings_per_share_only' }], figures: 'earnings_per_share_only' });
    const moved = session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 });
    const move = await runCheck(on(NIGHT, { news: [], sessions: [moved], canSearch: true, last: { ...LAST, unread: { 'move:2027-02-11': { failed: 3, why: 'timeout' } } }, paidStep: never }));
    expect([move.result, move.reason, move.line, move.items]).toEqual(['data_gap', 'reading_given_up', SHORT, [{ kind: 'move', id: 'move:2027-02-11', symbol: 'DE', day: NIGHT, move: -0.094, fundSymbol: 'XLI', fundMove: -0.012, marketSymbol: 'SPY', marketMove: 0.004 }]]);
    expect([move.carry.seen.moves, move.carry.unread]).toEqual([['move:2027-02-11'], {}]);
    // the record does not count it among the night's unusual moves to read: it is named as given up, and only there
    expect([move.record.decisions.find((d) => d.step === 'moves'), move.record.decisions.find((d) => d.step === 'given_up').facts.things.map((t) => t.id)]).toMatchObject([{ code: 'none_unusual', facts: { days: [] } }, ['move:2027-02-11']]);
    // the next check, with the day still in the span it reads moves from: the move is not new, and nothing is said of it
    const next = await runCheck(on('2027-02-12', { news: [], sessions: [moved, session('2027-02-12')], canSearch: true, last: { ...move.carry, movesSince: '2027-02-10' }, paidStep: never }));
    expect([next.result, next.reason, next.line.code]).toEqual(['quiet', 'nothing_new', 'quiet']);
  });
  it('a plan code ends on the same check gives nothing up and shows no such item: the ending is the whole of it', async () => {
    const out = await runCheck(on(NIGHT, { last: { ...LAST, unread: { a: { failed: 3, why: 'timeout' } } }, plan: withWrongIf(PRICE_WRONG_IF), sessions: [session(NIGHT, 430)] }));
    expect([out.result, out.items, out.ends.by, out.record.gaps.some((g) => g.code === 'reading_given_up')]).toEqual(['wrong_if', [], 'code', false]);
    // a wrong-if date reached on the same check is said by itself too: the thing waits
    const dated = await runCheck(on(NIGHT, { last: { ...LAST, unread: { a: { failed: 3, why: 'timeout' } } }, plan: withWrongIf(DATE_WRONG_IF(NIGHT)), paidStep: never }));
    expect([dated.result, dated.reason, dated.items, dated.carry.unread]).toEqual(['strained', 'date_reached', [], { a: { failed: 3, why: 'timeout' } }]);
  });
});

describe('the check that returns a strained plan to holding after five calm checks says so, once (ruling 10 on session 1)', () => {
  const strained = (strainedChecks, calmChecks) => planOf({ health: { state: 'strained', strainedChecks, calmChecks } });
  const BACK = { text: 'Nothing new has gone against your reason on DE for five checks in a row.', by: 'code', code: 'back_to_holding' };
  it('the fifth calm check sends an update with the line and the health change; the fourth says nothing', async () => {
    const fifth = await runCheck(inputs({ plan: strained(5, 4) }));
    expect([fifth.result, fifth.reason, fifth.line, fifth.health.after.state]).toEqual(['quiet', 'nothing_new', BACK, 'holding']);
    expect(fifth.update).toMatchObject({ result: 'quiet', health: { before: 'strained', after: 'holding' }, line: BACK });
    const fourth = await runCheck(inputs({ plan: strained(4, 3) }));
    expect([fourth.health.after.state, fourth.update, fourth.record.updateNotSent]).toEqual(['strained', null, 'strained_quiet']);
  });
  it('a paid check that flags nothing, and a rest turn that holds unread things, say it too', async () => {
    const paid = await runCheck(withNews([item('a')], { plan: strained(2, 4), paidStep: modelOf({ one: { flagged: [] } }).paidStep }));
    expect([paid.reason, paid.paidSteps, paid.line]).toEqual(['nothing_flagged', 1, BACK]);
    const rest = await runCheck(withNews([item('a')], { plan: strained(3, 4) }));
    expect([rest.reason, rest.paidSteps, rest.line, rest.update.health]).toEqual(['rest_turn', 0, BACK, { before: 'strained', after: 'holding' }]);
  });
  it('a move to state wins the line; the health change is on the update\'s health fields', async () => {
    const moved = [session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 })];
    const out = await runCheck(withSessions(moved, { plan: strained(5, 4) }));
    expect([out.line.code, out.health.after.state]).toEqual(['quiet_moved_no_reading', 'holding']);
    expect(out.update).toMatchObject({ health: { before: 'strained', after: 'holding' }, line: { code: 'quiet_moved_no_reading' } });
  });
  it('it is said once: the next check is an ordinary holding check; a read-through that returns the plan at once keeps its own line; a plan that was not strained never hears it', async () => {
    const after = await runCheck(inputs({ plan: planOf({ health: { state: 'holding', strainedChecks: 0, calmChecks: 0 } }) }));
    expect(after.line.code).toBe('quiet');
    const through = await runCheck(withNews([item('a')], { plan: strained(1, 4), paidStep: modelOf({ one: { flagged: [1] }, two: { ...STRAINED, verdict: 'read_through' } }).paidStep }));
    expect([through.result, through.line.by, through.health.after.state]).toEqual(['read_through', 'model', 'holding']);
    for (const state of ['holding', 'not_checked']) expect((await runCheck(inputs({ plan: planOf({ health: { state, strainedChecks: 0, calmChecks: 4 } }) }))).line.code, state).toBe('quiet');
    // a gap on what would have been the fifth calm check leaves the health as it was: nothing is said of holding
    const gap = await runCheck({ ...inputs({ plan: strained(5, 4) }), readings: { ...inputs().readings, news: { state: 'failed' } } });
    expect([gap.result, gap.health.after.state, gap.line.code]).toEqual(['data_gap', 'strained', 'gap_news']);
  });
});

describe('every update has a line (ruling 8 on session 1)', () => {
  it('across every kind of check: no update is made without a line, and a check that sends none is named in its record', async () => {
    const strainedPlan = planOf({ health: { state: 'strained', strainedChecks: 3, calmChecks: 0 } });
    const failedNews = (o = {}) => ({ ...inputs(o), readings: { ...inputs().readings, news: { state: 'failed' } } });
    const figures = { DE: { state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2027-01-31', epsActual: null, epsEstimate: 5.2 }] } };
    const noSchedule = planOf({ choice: { symbol: 'DE', name: 'Deere & Company', option: 'sell' } });
    const lateReport = (o) => { const base = withNews(o.news ?? [], { plan: noSchedule, ...o }); return { ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol: figures } } }; };
    const rows = [
      ['quiet', inputs()],
      ['a first check', inputs({ last: null, plan: planOf({ health: { state: 'not_checked' } }) })],
      ['a strained plan\'s quiet check', inputs({ plan: strainedPlan })],
      ['a rest turn that holds a headline', withNews([item('a')], { plan: strainedPlan })],
      ['a failed news read', failedNews()],
      ['a failed news read past its three', failedNews({ last: { ...LAST, gapRuns: { [NEWS_GAP]: 3 } } })],
      ['a price test that cannot run', inputs({ plan: withWrongIf(PRICE_WRONG_IF), notTrusted: null })],
      ['a price test that cannot run, already said', inputs({ plan: withWrongIf(PRICE_WRONG_IF), notTrusted: null, last: { ...LAST, priceStopped: { why: 'price_not_trusted:list_not_read', since: '2027-02-10' } } })],
      ['a given-up headline', withNews([item('a')], { last: { ...LAST, unread: { a: { failed: 3, why: 'timeout' } } } })],
      ['a late report with no date to promise', lateReport({})],
      ['a late report with no date to promise, and a headline', lateReport({ news: [item('a')], paidStep: modelOf({ one: { flagged: [] } }).paidStep })],
      ['a close at the level', withSessions([session(NIGHT, 435.54)], { plan: withWrongIf(PRICE_WRONG_IF) })],
      ['the day of a date wrong-if', inputs({ plan: withWrongIf(DATE_WRONG_IF(NIGHT)) })],
      ['a strained reading', withNews([item('a')], { paidStep: modelOf({ one: { flagged: [1] }, two: STRAINED }).paidStep })],
      ['a refused reservation', withNews([item('a')], { paidStep: modelOf({ refuse: 'month_limit' }).paidStep })],
      ['a move with nothing stored beside it', withSessions([{ date: NIGHT, close: 461.2, move: -0.094, unusual: true, fund: null, market: null }])],
    ];
    const named = {};
    for (const [name, given] of rows) {
      const out = await runCheck(given);
      expect(out.ran, name).toBe(true);
      if (out.update !== null) {
        expect(typeof out.update.line.text === 'string' && out.update.line.text.length > 0, name).toBe(true);
        expect([out.update.line.code, out.record.updateNotSent], name).toEqual([out.line.code, null]);
      } else {
        named[name] = out.record.updateNotSent;
        if (out.record.updateNotSent !== 'strained_quiet') expect(out.line, name).toBe(null);
      }
    }
    // the checks that send nothing, each by its name: written by hand
    expect(named).toEqual({
      'a strained plan\'s quiet check': 'strained_quiet',
      'a rest turn that holds a headline': 'strained_quiet',
      'a late report with no date to promise': 'no_line',
      'a late report with no date to promise, and a headline': 'no_line_with_items',
    });
  });
});

describe('a report on the day the plan was made is the check\'s to read, as the wake job wakes for it (F-1\'s duty; R-4)', () => {
  it('a first check hands it to step one and records it as read', async () => {
    const bySymbol = { DE: { state: 'read', reports: [{ date: '2027-02-01', timing: 'AfterMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const base = inputs({ last: null, plan: planOf({ health: { state: 'not_checked' } }), paidStep: modelOf({ one: { flagged: [] } }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect(out.record.paid[0].handed.map((h) => h.kind)).toEqual(['report']);
    expect([out.reason, out.carry.seen.reports]).toEqual(['nothing_flagged', ['DE|2027-01-31|2027-02-01']]);
  });
  it('a report from before the plan was made is not', async () => {
    const bySymbol = { DE: { state: 'read', reports: [{ date: '2027-01-29', timing: 'AfterMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2 }] } };
    const base = inputs({ last: null, plan: planOf({ health: { state: 'not_checked' } }) });
    const out = await runCheck({ ...base, readings: { ...base.readings, earnings: { ...base.readings.earnings, bySymbol } } });
    expect([out.reason, out.paidSteps, out.carry.seen.reports]).toEqual(['nothing_new', 0, []]);
  });
});

describe('a strained plan\'s rest turn: a move is still stated and is held for the next paying check; a plan never rests twice running (R-6, R-7, R-8)', () => {
  const strained = (strainedChecks, calmChecks = 0) => planOf({ health: { state: 'strained', strainedChecks, calmChecks } });
  const moved = session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 });
  const NEXT = { night: '2027-02-12', nightCloseIso: '2027-02-12T21:00:00.000Z', nowIso: '2027-02-13T12:00:00.000Z' };
  it('an unusual move on a rest turn: the approved "moved" line is said, and the move is held', async () => {
    const out = await runCheck(withSessions([moved], { plan: strained(3) }));
    expect([out.result, out.reason, out.paidSteps]).toEqual(['quiet', 'moved_no_reading', 0]);
    expect(out.line.text).toBe('DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%.');
    expect(out.update).toMatchObject({ result: 'quiet', line: { code: 'quiet_moved_no_reading' }, items: [{ kind: 'move', day: NIGHT }] });
    expect(out.record.decisions.find((d) => d.step === 'paid')).toMatchObject({ code: 'not_run_rest_turn', facts: { ordinal: 4, held: ['move:2027-02-11'] } });
    expect([out.carry.rested, out.carry.movesSince, out.carry.moveSaid]).toEqual([true, '2027-02-10', NIGHT]);
    expect([out.health.after.strainedChecks, out.health.after.calmChecks]).toEqual([4, 1]);
  });
  it('the next check reads the held move: with a search, one is asked for it; with none, the same line is not said twice', async () => {
    const rest = await runCheck(withSessions([moved], { plan: strained(3) }));
    const sessions = [moved, session('2027-02-12')];
    const found = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: '2027-02-11', highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
    const { paidStep, calls } = modelOf({ two: { verdict: 'none', item: null, quote: null, line: null }, found });
    const read = await runCheck(withSessions(sessions, { ...NEXT, plan: strained(4, 1), last: rest.carry, canSearch: true, paidStep }));
    expect(calls.map((c) => c.search)).toEqual([{ symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-11?' }]);
    expect([read.reason, read.line.text]).toEqual(['moved_nothing_found', 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%. We found no public cause.']);
    expect([read.carry.rested, read.carry.movesSince]).toEqual([false, '2027-02-12']);
    const plain = await runCheck(withSessions(sessions, { ...NEXT, plan: strained(4, 1), last: rest.carry }));
    expect([plain.reason, plain.line, plain.update, plain.carry.movesSince]).toEqual(['nothing_new', expect.objectContaining({ code: 'quiet' }), null, '2027-02-12']);
  });
  it('a move beside a headline when the budget refuses: the move is held for the next check, like the headline', async () => {
    const base = withNews([item('a')], { paidStep: modelOf({ refuse: 'month_limit' }).paidStep });
    const out = await runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: [moved] } } });
    expect([out.result, out.reason, out.carry.movesSince, out.carry.seen.news]).toEqual(['data_gap', 'budget', '2027-02-10', []]);
    // a reading that finished marks it read
    const done = withNews([item('a')], { paidStep: modelOf({ one: { flagged: [] } }).paidStep });
    expect((await runCheck({ ...done, readings: { ...done.readings, prices: { ...done.readings.prices, sessions: [moved] } } })).carry.movesSince).toBe(NIGHT);
  });
  it('after a rest the next check pays, even where a gap left its number in the row unchanged', async () => {
    // a peer\'s earnings read fails night after night: each night is a gap, and the count stays at three
    const failing = (o) => { const base = withNews([item('a')], { plan: strained(3), ...o }); return { ...base, readings: { ...base.readings, earnings: { state: 'failed' } } }; };
    const first = await runCheck(failing({}));
    expect([first.result, first.paidSteps, first.health.after.strainedChecks, first.carry.rested]).toEqual(['data_gap', 0, 3, true]);
    const { paidStep, calls } = modelOf({ one: { flagged: [] } });
    const second = await runCheck(failing({ last: { ...LAST, rested: true }, paidStep }));
    expect([second.result, calls.length, second.paidSteps, second.health.after.strainedChecks, second.carry.rested]).toEqual(['data_gap', 1, 1, 3, false]);
  });
  it('the fifth check in a row with no new strained result returns the plan to holding, a rest turn included; what it held is read by the next check', async () => {
    const out = await runCheck(withNews([item('a')], { plan: strained(3, 4) }));
    expect([out.reason, out.paidSteps, out.health.after.state, out.health.after.strainedChecks, out.health.after.calmChecks, out.carry.seen.news]).toEqual(['rest_turn', 0, 'holding', 0, 0, []]);
    expect((await runCheck(withNews([item('a')], { plan: strained(3, 3) }))).health.after).toMatchObject({ state: 'strained', strainedChecks: 4, calmChecks: 4 });
  });
  it('code\'s price test does not rest: a close at the level on a rest turn ends the plan', async () => {
    const out = await runCheck(withNews([item('a')], { plan: withWrongIf(PRICE_WRONG_IF, { health: { state: 'strained', strainedChecks: 3, calmChecks: 0 } }), readings: { ...inputs().readings, prices: { state: 'read', source: 'row', sessions: [session(NIGHT, 435.54)], splits: [] }, news: { state: 'read', readAt: NOW, cut: false, items: [item('a')] } } }));
    expect([out.result, out.ends.by, out.paidSteps, out.health.after.state]).toEqual(['wrong_if', 'code', 0, 'broken']);
  });
});

describe('the model\'s sentence may state only numbers from the item its verdict rests on (rule 9; the review\'s planted bug B5)', () => {
  it('a number that is only in another item\'s text removes the sentence', async () => {
    const news = [item('a'), item('b', { body: `${BODY} (made up) A survey of 37 dealers found the same.` })];
    const line = 'Deere dealers said 37 of them saw farms cancel spring orders.';
    const onA = await runCheck(withNews(news, { paidStep: modelOf({ one: { flagged: [1, 2] }, two: { verdict: 'strained', item: 1, quote: QUOTE, line } }).paidStep }));
    expect([onA.items[0].id, onA.line.by, onA.known.add]).toEqual(['a', 'code', null]);
    const onB = await runCheck(withNews(news, { paidStep: modelOf({ one: { flagged: [1, 2] }, two: { verdict: 'strained', item: 2, quote: QUOTE, line } }).paidStep }));
    expect([onB.items[0].id, onB.line.by, onB.line.text]).toEqual(['b', 'model', line]);
  });
});

describe('one search, and for a move only when no headline was flagged beside it (ruling 4 and Phase 0\'s accepted wording; R-19)', () => {
  const moved = session(NIGHT, 461.2, { move: -0.094, unusual: true, fundMove: -0.012, marketMove: 0.004 });
  const none = { verdict: 'none', item: null, quote: null, line: null };
  const run = (news, flagged) => {
    const { paidStep, calls } = modelOf({ one: { flagged }, two: none, found: { items: [] } });
    const base = withNews(news, { canSearch: true, paidStep });
    return runCheck({ ...base, readings: { ...base.readings, prices: { ...base.readings.prices, sessions: [moved] } } }).then(() => calls.map((c) => [c.step, c.search]));
  };
  it('a flagged move and a flagged headline that has its text: no search', async () => {
    expect(await run([item('a')], [1, 2])).toEqual([['one', null], ['two', null]]);
  });
  it('a flagged move and a flagged headline with no body: the one search is for the headline', async () => {
    const bare = item('a', { body: null });
    expect(await run([bare], [1, 2])).toEqual([['one', null], ['two', { symbol: 'DE', question: bare.title }]]);
  });
  it('only the move flagged, of a move and a headline: the search is for the move', async () => {
    expect(await run([item('a')], [1])).toEqual([['one', null], ['two', { symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-11?' }]]);
  });
});
