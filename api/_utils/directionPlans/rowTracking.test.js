// api/_utils/directionPlans/rowTracking.test.js
//
// THE TRACKED NUMBERS ON THE FOLLOWED ROWS, THE TAB'S SIDE ("Feel alive", part B, page 1; the plan thread's page of
// 1 Jan 2027, section 4 point 5): "The read: beside the Plans tab's own reads, all plans together, with one deadline of its
// own, as `rowPatterns.js` does it. A plan whose numbers are late or threw is sent as it is today. Never rejects, never
// slows the tab. No cache. Writes nothing." And point 6: "A switch of its own, `PLAN_TRACKED_NUMBERS_ENABLED = false` ...
// Off, nothing runs and nothing is sent."
// The clock is a fake one: no row waits a real second. The tab's own use of this is held in tab.tracking.test.js.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLAN_FOLLOW_MAX } from '../ideaPlans/model.js';
import { PLAN_PATTERN_DEADLINE_MS } from './rowPatterns.js';
import { PLAN_TRACKING_DEADLINE_MS, PLAN_TRACKING_ROWS_MAX, beginRowTracking, planTrackedNumbersOn } from './rowTracking.js';

// THE SWITCH, read when it is asked: 'shipped' is the file's own value, whatever it is
const sw = vi.hoisted(() => ({ value: 'shipped' }));
vi.mock('../../../src/config/planTrackedNumbersFlags.js', async (original) => {
  const shipped = await original();
  return { get PLAN_TRACKED_NUMBERS_ENABLED() { return sw.value === 'shipped' ? shipped.PLAN_TRACKED_NUMBERS_ENABLED : sw.value; } };
});

// THE WAITING, as it is, with what it was handed written down: the deadline this file hands it is its own
const handed = vi.hoisted(() => ({ calls: [] }));
vi.mock('./rowPatterns.js', async (original) => {
  const waiting = await original();
  return { ...waiting, beginRowPatterns: (a) => { handed.calls.push(a); return waiting.beginRowPatterns(a); } };
});

const plan = (planId) => ({ planId, status: 'following' });
const piece = (id) => ({ version: 'plan-tracking/1', state: { id: 'starter_only' }, plan: id });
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
const lines = () => console.warn.mock.calls.map((c) => c.join(' '));

beforeEach(() => {
  sw.value = 'shipped';
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the switch, as this file reads it for the route', () => {
  it('off as it ships', () => {
    expect(planTrackedNumbersOn()).toBe(false);
  });
  it('read when it is asked, and anything but a literal true is off', () => {
    sw.value = true;
    expect(planTrackedNumbersOn()).toBe(true);
    for (const value of [false, 'true', 1, {}, null, undefined, 'on']) {
      sw.value = value;
      expect(planTrackedNumbersOn(), String(value)).toBe(false);
    }
  });
});

describe('the deadline and the count are constants of this file', () => {
  // today the two deadlines are the same number, so no clock can tell them apart: what the waiting is handed can
  it('the waiting is handed this file\'s own deadline, never left to its default; and one handed in is passed on', async () => {
    handed.calls.length = 0;
    await beginRowTracking({ plans: [plan('p0')], trackedOf: (p) => piece(p.planId) });
    expect(handed.calls).toHaveLength(1);
    expect(handed.calls[0].deadlineMs).toBe(PLAN_TRACKING_DEADLINE_MS);
    await beginRowTracking({ plans: [plan('p0')], trackedOf: (p) => piece(p.planId), deadlineMs: 40 });
    expect(handed.calls[1].deadlineMs).toBe(40);
  });
  it('1,500 milliseconds of its own, and ten rows: the five a player follows and as many again that ended lately', () => {
    expect(PLAN_TRACKING_DEADLINE_MS).toBe(1500);
    expect(PLAN_TRACKING_ROWS_MAX).toBe(2 * PLAN_FOLLOW_MAX);
    expect(PLAN_TRACKING_ROWS_MAX).toBe(10);
    const text = readFileSync(fileURLToPath(new URL('./rowTracking.js', import.meta.url)), 'utf8');
    expect(text).toMatch(/^export const PLAN_TRACKING_DEADLINE_MS = 1500;$/m);
    // it takes the waiting from the pattern state's file and not its deadline: today the two numbers are equal, and that is all
    expect(text).not.toMatch(/PLAN_PATTERN_DEADLINE_MS|OFFERS_DEADLINE_MS/);
    expect(PLAN_PATTERN_DEADLINE_MS).toBe(1500);
    expect(text.match(/^import .*$/gm)).toEqual([
      "import { PLAN_TRACKED_NUMBERS_ENABLED } from '../../../src/config/planTrackedNumbersFlags.js';",
      "import { PLAN_FOLLOW_MAX } from '../ideaPlans/model.js';",
      "import { beginRowPatterns } from './rowPatterns.js';",
    ]);
    // no clock, no cache and no database of its own
    const code = text.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).not.toMatch(/setTimeout|Date\.now|new Map|new Set|\bdb\b|\.get\(|console\./);
  });
});

describe('nothing to read: no read, no timer', () => {
  it('no plan: an empty answer at once, and no timer was ever set', async () => {
    const trackedOf = vi.fn();
    for (const plans of [[], null, undefined]) expect(await beginRowTracking({ plans, trackedOf })).toEqual(new Map());
    expect(trackedOf).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('all plans together, one deadline for the set', () => {
  it('every read begins in one turn, and when all are back early the answer does not wait for the deadline', async () => {
    const order = [];
    const pending = beginRowTracking({ plans: ['a', 'b', 'c'].map(plan), trackedOf: (p) => { order.push(`asked ${p.planId}`); return Promise.resolve().then(() => { order.push(`back ${p.planId}`); return piece(p.planId); }); } });
    expect(order).toEqual(['asked a', 'asked b', 'asked c']);
    expect(await settledNow(pending)).toBe('answered');
    expect([...(await pending)].map(([id, p]) => [id, p.plan])).toEqual([['a', 'a'], ['b', 'b'], ['c', 'c']]);
    expect(vi.getTimerCount()).toBe(0);
    expect(lines()).toEqual([]);
  });
  it('a late read: the answer comes at the deadline and not before, with the pieces that are back; one line in the log says how many', async () => {
    const pending = beginRowTracking({ plans: ['a', 'b', 'c'].map(plan), trackedOf: (p) => (p.planId === 'b' ? new Promise(() => {}) : piece(p.planId)) });
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS - 1);
    expect(await settledNow(pending)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(pending)).toBe('answered');
    expect([...(await pending).keys()]).toEqual(['a', 'c']);
    expect(lines()).toEqual(['[direction-plans] the tracked numbers\' piece of 1 of 3 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('a read that threw, now or later: no piece for that row, the others keep theirs, and the answer never rejects', async () => {
    const pending = beginRowTracking({ plans: ['a', 'b', 'c'].map(plan), trackedOf: (p) => { if (p.planId === 'a') throw new TypeError('planted: thrown as it is called'); return p.planId === 'b' ? Promise.reject(new Error('planted: the store is down')) : piece(p.planId); } });
    expect(await settledNow(pending)).toBe('answered');
    expect([...(await pending).keys()]).toEqual(['c']);
    expect(lines()).toEqual(['[direction-plans] the tracked numbers\' piece of 0 of 3 followed rows was not read within 1500 ms, and 2 could not be read: those rows are sent without it']);
    expect(lines().join(' ')).not.toMatch(/store is down|planted/);
  });
  it('a late read is left alone and its answer is thrown away', async () => {
    const late = held();
    const pending = beginRowTracking({ plans: ['a', 'b'].map(plan), trackedOf: (p) => (p.planId === 'b' ? late.promise : piece(p.planId)) });
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS);
    const out = await pending;
    late.answer(piece('b'));
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS);
    expect([...out.keys()]).toEqual(['a']);
  });
  it('a deadline handed in is the one used', async () => {
    const pending = beginRowTracking({ plans: [plan('a')], trackedOf: () => new Promise(() => {}), deadlineMs: 40 });
    await vi.advanceTimersByTimeAsync(39);
    expect(await settledNow(pending)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(pending)).toBe('answered');
    expect(lines()[0]).toContain('within 40 ms');
  });
  it('the tab has failed (`gone`): no read begins; reads already out are closed at once, with no line', async () => {
    const before = new AbortController();
    before.abort();
    const never = vi.fn();
    expect(await beginRowTracking({ plans: [plan('a')], trackedOf: never, gone: before.signal })).toEqual(new Map());
    expect(never).not.toHaveBeenCalled();
    const during = new AbortController();
    const pending = beginRowTracking({ plans: [plan('a')], trackedOf: () => new Promise(() => {}), gone: during.signal });
    expect(vi.getTimerCount()).toBe(1);
    during.abort();
    expect(await settledNow(pending)).toBe('answered');
    expect(vi.getTimerCount()).toBe(0);
    expect(lines()).toEqual([]);
  });
});

describe('no more reads than the count', () => {
  it('ten begin, in the order handed; an eleventh row has no read and no piece, and is not counted late', async () => {
    const asked = [];
    const plans = Array.from({ length: 12 }, (_, i) => plan(`p${i}`));
    const out = await beginRowTracking({ plans, trackedOf: (p) => { asked.push(p.planId); return piece(p.planId); } });
    expect(asked).toEqual(plans.slice(0, 10).map((p) => p.planId));
    expect([...out.keys()]).toEqual(asked);
    expect(lines()).toEqual([]);
    // the list handed in is left as it was
    expect(plans).toHaveLength(12);
  });
});
