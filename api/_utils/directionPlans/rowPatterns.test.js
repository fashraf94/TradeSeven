// api/_utils/directionPlans/rowPatterns.test.js
//
// THE PATTERN'S STATE ON THE FOLLOWED ROWS, THE TAB'S SIDE: THE DEADLINE (the plan thread's answer of 31 Dec 2026, section 4,
// "How the reads go"). Each row quotes the line of that page it holds:
//   3. "One deadline for the whole set. A constant of its own, `PLAN_PATTERN_DEADLINE_MS = 1500`, counted from the moment
//      those reads begin. Do not reuse the offers' constant: the two may move apart later."
//   4. "At the deadline, each row stands on its own. A row whose read has answered gets its piece. A row whose read is late,
//      or threw, is drawn without the piece ... The server writes one log line that says how many were late."
//   5. "A late read is left alone and its answer is thrown away."
//   6. "The tab can never fail because of the piece."
// The clock is a fake one: no row waits a real second. The tab's own use of this is held in tab.test.js.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLAN_PATTERN_DEADLINE_MS, beginRowPatterns, planPatternStateOn } from './rowPatterns.js';
import { OFFERS_DEADLINE_MS } from './offers.js';

const plan = (planId) => ({ planId, status: 'following' });
const piece = (answer) => ({ archetype: 'momentum_chaser', answer, night: '2027-01-11', nightWords: 'Mon Jan 11', why: null });
/** A read the test answers by hand: `answer(value)`, `fail(error)`. */
function held() {
  let answer;
  let fail;
  const promise = new Promise((resolve, reject) => { answer = resolve; fail = reject; });
  return { promise, answer, fail };
}
/** Whether a promise has settled by now: every microtask that is due has run first. */
async function settledNow(promise) {
  let state = 'pending';
  promise.then(() => { state = 'answered'; }, () => { state = 'rejected'; });
  await vi.advanceTimersByTimeAsync(0);
  return state;
}

let warn;
beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the deadline is a constant of its own', () => {
  it('1,500 milliseconds, written in this file and not taken from the offers\' file', () => {
    expect(PLAN_PATTERN_DEADLINE_MS).toBe(1500);
    const text = readFileSync(fileURLToPath(new URL('./rowPatterns.js', import.meta.url)), 'utf8');
    expect(text).toMatch(/^export const PLAN_PATTERN_DEADLINE_MS = 1500;$/m);
    // it names nothing of the offers: not their file, not their constant. Today the two numbers are equal, and that is all
    expect(text).not.toMatch(/offers\.js|OFFERS_DEADLINE_MS/);
    expect(text.match(/^import .*$/gm)).toEqual(["import { PLAN_PATTERN_STATE_ENABLED } from '../../../src/config/planPatternStateFlags.js';"]);
    expect(OFFERS_DEADLINE_MS).toBe(1500);
  });
  it('the switch, as this file reads it for the route: off as it ships', () => {
    expect(planPatternStateOn()).toBe(false);
  });
});

describe('nothing to read: no read, no timer', () => {
  it('no plan: an empty answer at once, and no timer was ever set', async () => {
    const patternOf = vi.fn();
    for (const plans of [[], null, undefined]) {
      const out = beginRowPatterns({ plans, patternOf });
      expect(await settledNow(out)).toBe('answered');
      expect([...(await out)]).toEqual([]);
    }
    expect(patternOf).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('the reads begin together, and each row stands on its own', () => {
  it('every plan\'s read is begun before any has answered, each handed its own plan', () => {
    const reads = [held(), held(), held()];
    const seen = [];
    beginRowPatterns({ plans: ['a', 'b', 'c'].map(plan), patternOf: (p) => { seen.push(p.planId); return reads[seen.length - 1].promise; } });
    expect(seen).toEqual(['a', 'b', 'c']);
  });
  it('all back before the deadline: the tab is answered at that moment, with every piece, and no timer is left', async () => {
    const reads = { a: held(), b: held() };
    const out = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: (p) => reads[p.planId].promise });
    await vi.advanceTimersByTimeAsync(200);
    reads.a.answer(piece('found'));
    expect(await settledNow(out)).toBe('pending');
    expect(vi.getTimerCount()).toBe(1);
    reads.b.answer(piece('waiting'));
    expect(await settledNow(out)).toBe('answered');
    expect(Object.fromEntries(await out)).toEqual({ a: piece('found'), b: piece('waiting') });
    expect(vi.getTimerCount()).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });
  it('a read that answers no piece (an ended plan, a plan the read does not know) is not late and has no entry', async () => {
    const out = beginRowPatterns({ plans: [plan('a'), plan('b'), plan('c'), plan('d')], patternOf: (p) => ({ a: piece('found'), b: null, c: undefined, d: 'not a piece' })[p.planId] });
    expect(await settledNow(out)).toBe('answered');
    expect([...(await out).keys()]).toEqual(['a']);
    expect(warn).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a read that never answers (the page\'s planted fault 1)', () => {
  it('the answer comes at the deadline and not a millisecond before, with the other rows\' pieces; one log line says how many were late', async () => {
    const reads = { a: held(), b: held(), c: held() };
    const out = beginRowPatterns({ plans: [plan('a'), plan('b'), plan('c')], patternOf: (p) => reads[p.planId].promise });
    reads.a.answer(piece('found'));
    reads.c.answer(piece('nothing_yet'));
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS - 1);
    expect(await settledNow(out)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(out)).toBe('answered');
    expect(Object.fromEntries(await out)).toEqual({ a: piece('found'), c: piece('nothing_yet') });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toBe('[direction-plans] the pattern\'s state of 1 of 3 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it');
  });
  it('none answers: an empty answer at the deadline, and the line says all of them', async () => {
    const out = beginRowPatterns({ plans: ['a', 'b', 'c', 'd', 'e'].map(plan), patternOf: () => new Promise(() => {}) });
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    expect([...(await out)]).toEqual([]);
    expect(warn.mock.calls.map((c) => c[0])).toEqual(['[direction-plans] the pattern\'s state of 5 of 5 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
  });
  it('the deadline counts from the moment the reads begin, and it is one for the whole set: a later read gets no time of its own', async () => {
    const reads = { a: held(), b: held() };
    const out = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: (p) => reads[p.planId].promise });
    await vi.advanceTimersByTimeAsync(1400);
    reads.a.answer(piece('found')); // back at 1,400 ms: in time
    await vi.advanceTimersByTimeAsync(100);
    expect(await settledNow(out)).toBe('answered'); // 1,500 ms after the reads began, though `a` answered 100 ms ago
    expect([...(await out).keys()]).toEqual(['a']);
  });
  it('another deadline can be handed in, and is the one in the log line', async () => {
    const out = beginRowPatterns({ plans: [plan('a')], patternOf: () => new Promise(() => {}), deadlineMs: 40 });
    await vi.advanceTimersByTimeAsync(39);
    expect(await settledNow(out)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(out)).toBe('answered');
    expect(warn.mock.calls[0][0]).toContain('within 40 ms');
  });
});

describe('a read that throws (the page\'s planted fault 2)', () => {
  it('a rejected read and one that throws as it is called: neither is waited for, the other rows keep their pieces, one line says how many', async () => {
    const out = beginRowPatterns({
      plans: ['a', 'b', 'c', 'd'].map(plan),
      patternOf: (p) => {
        if (p.planId === 'b') throw new Error('planted: thrown as it is called');
        if (p.planId === 'c') return Promise.reject(new Error('planted: the store failed'));
        return piece(p.planId === 'a' ? 'found' : 'not_judged');
      },
    });
    // all four are back (two with a piece, two failed): answered at once, long before the deadline
    expect(await settledNow(out)).toBe('answered');
    expect(Object.fromEntries(await out)).toEqual({ a: piece('found'), d: piece('not_judged') });
    expect(vi.getTimerCount()).toBe(0);
    expect(warn.mock.calls.map((c) => c[0])).toEqual(['[direction-plans] the pattern\'s state of 0 of 4 followed rows was not read within 1500 ms, and 2 could not be read: those rows are sent without it']);
  });
  it('it never rejects, whatever the reads do: every read throwing, and a rule that is no function at all', async () => {
    const all = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: () => { throw new TypeError('planted'); } });
    expect(await settledNow(all)).toBe('answered');
    expect([...(await all)]).toEqual([]);
    const none = beginRowPatterns({ plans: [plan('a')], patternOf: null });
    expect(await settledNow(none)).toBe('answered');
    expect([...(await none)]).toEqual([]);
  });
  it('the log line holds counts and no word of an error: nothing a store said reaches the log', async () => {
    const out = beginRowPatterns({ plans: [plan('a')], patternOf: () => Promise.reject(new Error('a secret path /players/u-1')) });
    await out;
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/secret|players/);
  });
});

describe('a late read is left alone and its answer is thrown away (the page\'s planted fault 4)', () => {
  it('an answer that lands after the deadline is in nothing the tab was handed, then or later', async () => {
    const reads = { a: held(), b: held() };
    const out = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: (p) => reads[p.planId].promise });
    reads.a.answer(piece('found'));
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    const pieces = await out;
    expect([...pieces.keys()]).toEqual(['a']);
    // the late one answers now, a millisecond after the deadline; the tab may still be reading its own last parts
    reads.b.answer(piece('waiting'));
    await vi.advanceTimersByTimeAsync(5000);
    expect([...pieces.keys()]).toEqual(['a']);
    expect([...(await out).keys()]).toEqual(['a']);
    // and it is said once: the late answer adds no second line
    expect(warn).toHaveBeenCalledTimes(1);
  });
  it('a late read that throws after the deadline is nobody\'s error: nothing is left unhandled', async () => {
    const unhandled = [];
    const onUnhandled = (err) => unhandled.push(err);
    process.on('unhandledRejection', onUnhandled);
    try {
      const late = held();
      const out = beginRowPatterns({ plans: [plan('a')], patternOf: () => late.promise });
      await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
      await out;
      late.fail(new Error('planted: failed after the deadline'));
      await vi.advanceTimersByTimeAsync(10);
      // the process says a rejection nobody handled a turn of the real clock later: wait for that turn
      vi.useRealTimers();
      await new Promise((resolve) => { setImmediate(resolve); });
      expect(unhandled).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});

// THE REVIEW'S ONE ROUND OF MENDS (findings PC-1 and PA-1). The page's line, "The server writes one log line that says how many were late", speaks
// of rows that are sent without their piece. A tab that fails on its own account sends no row, so its reads are closed at that moment and without
// a word: no read begins from then on, the timer is cleared, and no line is written then or at the deadline.
describe('the tab failed on its own account (`gone`): the set is closed at once, and without a word', () => {
  it('given before the reads begin: no read begins, no timer is set, and the answer is empty at once', async () => {
    const gone = new AbortController();
    gone.abort();
    const patternOf = vi.fn(() => piece('found'));
    const answer = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf, gone: gone.signal });
    expect(await settledNow(answer)).toBe('answered');
    expect([...(await answer)]).toEqual([]);
    expect(patternOf).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });
  it('given while reads are out: answered at that moment with what was back, the timer cleared, and no line then or when the deadline passes', async () => {
    const gone = new AbortController();
    const reads = { a: held(), b: held(), c: held() };
    const answer = beginRowPatterns({ plans: [plan('a'), plan('b'), plan('c')], patternOf: (p) => reads[p.planId].promise, gone: gone.signal });
    reads.a.answer(piece('found'));
    reads.b.fail(new Error('test: the store is down'));
    expect(await settledNow(answer)).toBe('pending');
    expect(vi.getTimerCount()).toBe(1);
    gone.abort();
    expect(await settledNow(answer)).toBe('answered');
    expect([...(await answer).keys()]).toEqual(['a']);
    expect(vi.getTimerCount()).toBe(0);
    // what lands later is thrown away, and the deadline passing says nothing: one read was late and one threw, and no row was sent
    reads.c.answer(piece('waiting'));
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS * 2);
    expect([...(await answer).keys()]).toEqual(['a']);
    expect(warn).not.toHaveBeenCalled();
  });
  it('given after the set has closed at its deadline: nothing more happens, and the one line that was written stands alone', async () => {
    const gone = new AbortController();
    const answer = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: (p) => (p.planId === 'a' ? piece('found') : new Promise(() => {})), gone: gone.signal });
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    expect([...(await answer).keys()]).toEqual(['a']);
    expect(warn).toHaveBeenCalledTimes(1);
    gone.abort();
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('never given: the set closes as it does without a signal, the line is written as before, and no listener is left on the signal', async () => {
    const gone = new AbortController();
    const listen = vi.spyOn(gone.signal, 'addEventListener');
    const unlisten = vi.spyOn(gone.signal, 'removeEventListener');
    const answer = beginRowPatterns({ plans: [plan('a'), plan('b')], patternOf: (p) => (p.planId === 'a' ? piece('found') : new Promise(() => {})), gone: gone.signal });
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    expect([...(await answer).keys()]).toEqual(['a']);
    expect(warn.mock.calls.map((c) => c.join(' '))).toEqual(['[direction-plans] the pattern\'s state of 1 of 2 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
    expect(listen).toHaveBeenCalledTimes(1);
    expect(unlisten).toHaveBeenCalledTimes(1);
    expect([listen.mock.calls[0][0], unlisten.mock.calls[0][0]]).toEqual(['abort', 'abort']);
    expect(unlisten.mock.calls[0][1]).toBe(listen.mock.calls[0][1]);
  });
});

// Finding PC-3: a plan that is no object has no id for a piece to be kept by. Its read is begun like any other (the rule is the caller's), and
// nothing is thrown for it: the set still closes the moment every read is back.
describe('a plan that is no object', () => {
  it('its piece has no row to go to: nothing is thrown, the rest keep theirs, and the answer comes when all are back, not at the deadline', async () => {
    const patternOf = vi.fn(() => piece('found'));
    const answer = beginRowPatterns({ plans: [plan('b'), {}, 7, null], patternOf });
    expect(await settledNow(answer)).toBe('answered');
    expect([...(await answer).keys()]).toEqual(['b']);
    expect(patternOf).toHaveBeenCalledTimes(4);
    expect(vi.getTimerCount()).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });
});
