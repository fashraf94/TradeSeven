// api/_utils/directionPlans/offers.test.js
//
// TONIGHT'S OFFERED DIRECTIONS FOR THE PLANS TAB, UNDER THEIR DEADLINE (offers.js). The plan thread's go of 28 Dec 2026, section 4:
//   1  "Nothing is read while the switch is off"
//   2  "The cap counts from the moment the read starts. When it passes, or the read fails, the tab answers as today with `offers: []`."
//   3  a read that ran past it "is kept alive the way the route keeps its log write alive ... Where the runtime has none, nothing waits
//      for it. In both cases a late failure is caught: no rejection is ever left unhandled."
//   4  "When the cap passes, one log line says so. When that late read ends, one more line says how it ended and how many milliseconds
//      it took. No player's id, no company and no text is in either."
// The reader is the real one on its own made-up stored world, unless a row says how it reads. The clock is held by the rows.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const state = vi.hoisted(() => ({ on: true, read: null }));
vi.mock('../offeredDirections/mode.js', () => ({ isOn: (m) => m === 'on', offeredDirectionsIsOn: () => state.on }));
vi.mock('../offeredDirections/reader.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, offeredDirectionsFor: (asked) => (state.read ? state.read(asked, real.offeredDirectionsFor) : real.offeredDirectionsFor(asked)) };
});

import { OFFERS_DEADLINE_MS, readTabOffers } from './offers.js';
import { UNUSUAL_MOVE_FOOTNOTE } from '../offeredDirections/lines.js';
import { MORNING_AFTER, NIGHT, nightPath, worldOf } from '../offeredDirections/__fixtures__/world.js';

const nowMs = MORNING_AFTER.getTime();
/** A world where Energy moved furthest from the market and Financials has the highest share of marked stocks. */
const usual = (over = {}) => worldOf({ market: 1.1, moves: { XLE: 6.4, XLK: 2.2, XLU: -1.3 }, marks: { XLF: 9, XLV: 6 }, ...over });
/** A read that waits until the row lets it go: then the real one, or a failure. */
function gated(fail = null) {
  let open;
  const gate = new Promise((resolve) => { open = resolve; });
  state.read = async (asked, real) => { await gate; if (fail) throw fail; return real(asked); };
  return open;
}

let lines;
let unhandled;
const note = (err) => unhandled.push(err);
beforeEach(() => {
  Object.assign(state, { on: true, read: null });
  lines = [];
  unhandled = [];
  process.on('unhandledRejection', note);
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, ...args]); });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await new Promise((resolve) => { setImmediate(resolve); });
  process.off('unhandledRejection', note);
  expect(unhandled).toEqual([]);
});

describe('in time', () => {
  it('the night\'s three, in the reader\'s order, each its id, its words and its reason; the footnote on the "unusually large move" one alone, word for word', async () => {
    const w = usual();
    const kept = [];
    const offers = await readTabOffers(w.db, { nowMs, keepAlive: (p) => kept.push(p) });
    const stored = w.fake.get(nightPath(NIGHT)).offered;
    expect(offers.map((o) => o.id)).toEqual(stored.map((o) => o.id));
    expect(stored.map((o) => o.whyCode)).toEqual(['sector_move', 'unusual_moves', null]);
    // exactly these fields: no reason's code, no slot, and no footnote on a reason that is not that one, or on no reason
    expect(offers.map((o) => Object.keys(o))).toEqual([['id', 'text', 'why'], ['id', 'text', 'why', 'footnote'], ['id', 'text', 'why']]);
    expect(offers[0].why).toMatch(/^The Energy sector fund moved /);
    expect(offers[1].why).toMatch(/ made an unusually large move on Tuesday, December 22\.$/);
    expect(offers[1].footnote).toBe(UNUSUAL_MOVE_FOOTNOTE);
    expect(offers[2].why).toBeNull();
    expect([lines, kept, vi.getTimerCount()]).toEqual([[], [], 0]);
  });
  it('before the night\'s facts are in: three with no reason, and nothing stored', async () => {
    const w = usual({ factsStatus: null });
    const offers = await readTabOffers(w.db, { nowMs });
    expect(offers.map((o) => [Object.keys(o), o.why])).toEqual(Array(3).fill([['id', 'text', 'why'], null]));
    expect([w.fake.writes, lines]).toEqual([[], []]);
  });
  it('a read that takes a while and ends before the deadline is shown, and leaves no line', async () => {
    const w = usual();
    const open = gated();
    const asked = readTabOffers(w.db, { nowMs });
    await vi.advanceTimersByTimeAsync(OFFERS_DEADLINE_MS - 1);
    open();
    expect(await asked).toHaveLength(3);
    expect([lines, vi.getTimerCount()]).toEqual([[], 0]);
  });
});

describe('the switch off', () => {
  it('no offer, nothing read, nothing written, nothing in the log: a database that refuses every call is never asked', async () => {
    state.on = false;
    const w = usual();
    const refuses = new Proxy({}, { get: (_t, k) => { throw new Error(`the database was asked for ${String(k)}`); } });
    const kept = [];
    for (const db of [w.db, refuses, null]) expect(await readTabOffers(db, { nowMs, keepAlive: (p) => kept.push(p) })).toEqual([]);
    expect([w.fake.readTotal(), w.fake.writes, lines, kept, vi.getTimerCount()]).toEqual([0, [], [], [], 0]);
    // the control: with the switch on, the same three are asked
    state.on = true;
    expect(await readTabOffers(refuses, { nowMs })).toEqual([]);
    expect(lines).toHaveLength(1);
  });
});

describe('past the deadline', () => {
  it('no offers at 1.5 seconds from the moment the read began, and not before; one line; the read is handed on, ends, stores the night, and says how long it took', async () => {
    expect(OFFERS_DEADLINE_MS).toBe(1500);
    const w = usual();
    const open = gated();
    const kept = [];
    let answered = null;
    readTabOffers(w.db, { nowMs, keepAlive: (p) => kept.push(p) }).then((v) => { answered = v; });
    await vi.advanceTimersByTimeAsync(1499);
    expect([answered, lines, kept]).toEqual([null, [], []]);
    await vi.advanceTimersByTimeAsync(1);
    expect(answered).toEqual([]);
    expect(lines).toEqual([['warn', '[direction-plans] the offered directions were not read within 1500 ms, so the tab has none']]);
    expect(kept).toHaveLength(1);
    expect(w.fake.writes).toEqual([]);

    await vi.advanceTimersByTimeAsync(2750);
    open();
    expect(await kept[0]).toBeUndefined();
    expect(w.fake.writes.map((x) => [x.kind, x.path])).toEqual([['create', nightPath(NIGHT)]]);
    expect(lines.slice(1)).toEqual([['warn', '[direction-plans] the late read of the offered directions: it ended as chosen, after 4250 ms']]);
    // and the next request of the night has them, for one document
    state.read = null;
    const before = w.fake.readTotal();
    expect(await readTabOffers(w.db, { nowMs })).toHaveLength(3);
    expect([w.fake.readTotal() - before, lines.length]).toEqual([1, 2]);
  });
  it.each([['the runtime keeps it alive', true], ['the runtime has no such way', false]])('a late failure is caught, and says its code and never its message: %s', async (_what, has) => {
    const open = gated(Object.assign(new Error('UNAVAILABLE: offeredDirectionNights/2026-12-22 for player u1'), { code: 14 }));
    const kept = [];
    const asked = readTabOffers(usual().db, { nowMs, ...(has ? { keepAlive: (p) => kept.push(p) } : {}) });
    await vi.advanceTimersByTimeAsync(1500);
    expect(await asked).toEqual([]);
    open();
    await vi.advanceTimersByTimeAsync(500);
    await Promise.all(kept);
    expect(kept).toHaveLength(has ? 1 : 0);
    expect(lines.map(([, line]) => line)).toEqual([
      '[direction-plans] the offered directions were not read within 1500 ms, so the tab has none',
      '[direction-plans] the late read of the offered directions: it failed (code 14), after 1500 ms',
    ]);
  });
});

describe('a read that fails', () => {
  it.each([
    ['the store refuses', Object.assign(new Error('PERMISSION_DENIED: a path'), { code: 7 }), 'code 7'],
    ['a plain error', new TypeError('x is not a function'), 'TypeError'],
    ['a thing that is no error', 'gone', 'unknown'],
  ])('no offers, at once, and one line with its code or its kind: %s', async (_what, thrown, kind) => {
    const kept = [];
    for (const read of [async () => { throw thrown; }, () => { throw thrown; }]) {
      lines.length = 0;
      state.read = read;
      expect(await readTabOffers(usual().db, { nowMs, keepAlive: (p) => kept.push(p) })).toEqual([]);
      expect(lines).toEqual([['warn', `[direction-plans] the offered directions were not read, so the tab has none: it failed (${kind})`]]);
    }
    expect([kept, vi.getTimerCount()]).toEqual([[], 0]);
  });
  it('a database that throws in the middle of the first read of a night, and an answer in a shape this code does not know, are failures too', async () => {
    const w = usual();
    w.fake.failCreate = Object.assign(new Error('x'), { code: 10 });
    expect(await readTabOffers(w.db, { nowMs })).toEqual([]);
    state.read = async () => ({ state: 'chosen' });
    expect(await readTabOffers(w.db, { nowMs })).toEqual([]);
    expect(lines.map(([, line]) => line.split(': ')[1])).toEqual(['it failed (code 10)', 'it failed (TypeError)']);
  });
});
