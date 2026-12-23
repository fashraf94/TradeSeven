// src/hooks/hubPlansRun.test.js
//
// The loop that moves a run (the go of 23 Dec 2026, section 4), on a clock of its own: when the next advance goes, when the run is only
// read, and everything that must never happen (two advances at once, a request while the app is hidden, a state going backwards).
// No React, no network, no real timer.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: () => { throw new Error('the loop asks through what it is handed'); } }));

import { RUN_ADVANCES, RUN_WAIT_MS, createRunLoop, forgetRunLoopForTests } from './hubPlansRun';

const flush = async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve(); };
let at;
let timers;
let seen;
const clock = {
  now: () => at,
  setTimer: (next, ms) => { const t = { next, due: at + ms }; timers.push(t); return t; },
  clearTimer: (t) => { timers = timers.filter((x) => x !== t); },
};
/** Let the clock run: every timer that falls due, in order. */
async function pass(ms) {
  const until = at + ms;
  for (;;) {
    const [t] = timers.filter((x) => x.due <= until).sort((a, b) => a.due - b.due);
    if (!t) break;
    timers = timers.filter((x) => x !== t);
    at = t.due;
    t.next();
    await flush();
  }
  at = until;
}

const run = (over = {}) => ({ runId: 'run-1', state: 'filling', movedAt: 'm0', forms: [], message: null, ...over });
/** One plan with its first `n` parts filled. */
const built = (n) => ({ sessionId: 's', parts: [0, 1, 2, 3, 4].map((i) => ({ name: `p${i}`, state: i < n ? 'filled' : 'waiting' })) });
const ok = (r, over = {}) => ({ ok: true, run: r, ...over });

/** A loop whose requests are answered by hand: `asked` holds them in the order they were made. */
function loopOf(over = {}) {
  const asked = [];
  const log = { took: [], ended: [], failed: [], working: [] };
  const ask = (what) => (runId) => new Promise((resolve) => { asked.push({ what, runId, at, answer: async (a) => { resolve(a); await flush(); } }); });
  const loop = createRunLoop({
    key: 'uid-A:2', clock, inView: () => seen, advance: ask('advance'), read: ask('read'),
    took: (r, o) => log.took.push([r, o]), ended: (r) => log.ended.push(r.runId), failed: (a) => log.failed.push(a), working: (on) => log.working.push(on), ...over,
  });
  const names = () => asked.map((x) => x.what);
  const last = () => asked.at(-1);
  return { loop, asked, log, names, last, count: (what) => names().filter((n) => n === what).length };
}

beforeEach(() => { at = 1_000_000; timers = []; seen = true; forgetRunLoopForTests(); });

it('the wait is five seconds, the go\'s own number', () => { expect(RUN_WAIT_MS).toBe(5000); });

describe('one advance at a time', () => {
  it('a run in flight is advanced at once, and the next goes only when the answer is back', async () => {
    const { loop, names, last } = loopOf();
    loop.sync(run(), loop.mark());
    expect(names()).toEqual(['advance']);
    loop.sync(run(), loop.mark());
    loop.begin(run());
    loop.open(run());
    await flush();
    expect(names()).toEqual(['advance']);
    await last().answer(ok(run({ movedAt: 'm1' })));
    expect(names()).toEqual(['advance', 'advance']);
  });

  it.each([['done'], ['stopped']])('nothing is asked once the run is %s, and its end is said once', async (state) => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run({ state, movedAt: 'm1' })));
    await pass(120_000);
    await loop.again();
    loop.sync(run({ state, movedAt: 'm1' }), loop.mark());
    await pass(120_000);
    expect([names(), log.ended, timers, log.working.at(-1)]).toEqual([['advance'], ['run-1'], [], false]);
  });

  it('a run already over when the tab is read asks for nothing and says nothing', async () => {
    const { loop, names, log } = loopOf();
    expect(loop.sync(run({ state: 'done' }), loop.mark()).state).toBe('done');
    await pass(60_000);
    expect([names(), log.ended]).toEqual([[], []]);
  });

  it('a hub opened again while an advance is out follows it, and never sends a second', async () => {
    const first = loopOf();
    first.loop.sync(run(), first.loop.mark());
    first.loop.leave();
    const second = loopOf();
    second.loop.open(run());
    second.loop.sync(run(), second.loop.mark());
    await flush();
    expect(second.names()).toEqual([]);
    await first.last().answer(ok(run({ movedAt: 'm1' })));
    // The answer was taken by the hub that is open now; the one that has gone took nothing and asks nothing.
    expect([second.log.took.map(([r]) => r.movedAt), second.names()]).toEqual([['m1'], ['advance']]);
    expect([first.log.took, first.names()]).toEqual([[], ['advance']]);
  });

  it('another owner has an advance of their own', () => {
    const a = loopOf();
    const b = loopOf({ key: 'uid-B:1' });
    a.loop.sync(run(), a.loop.mark());
    b.loop.sync(run({ runId: 'run-9' }), b.loop.mark());
    expect([a.names(), b.names(), b.last().runId]).toEqual([['advance'], ['advance'], 'run-9']);
  });
});

describe('five seconds', () => {
  it.each([
    ['after busy, whether or not it moved', { busy: true }, 'm1'],
    ['after an advance that moved nothing', {}, 'm0'],
  ])('%s', async (_what, over, movedAt) => {
    const { loop, names, last } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run({ movedAt }), over));
    await pass(RUN_WAIT_MS - 1);
    expect(names()).toEqual(['advance']);
    await pass(1);
    expect(names()).toEqual(['advance', 'advance']);
  });

  it('"moved nothing" is judged against the run as it was when the advance was sent, not a light read since', async () => {
    const { loop, names, asked } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    expect(names()).toEqual(['advance', 'read']);
    await asked[1].answer(ok(run({ movedAt: 'm1' })));
    await asked[0].answer(ok(run({ movedAt: 'm1' })));
    // It moved: the next goes at once.
    expect(names()).toEqual(['advance', 'read', 'advance']);
  });

  it('while an advance is out the run alone is read every five seconds, one read at a time', async () => {
    const { loop, names, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS - 1);
    expect(names()).toEqual(['advance']);
    await pass(1);
    expect(names()).toEqual(['advance', 'read']);
    await pass(60_000);
    expect(names()).toEqual(['advance', 'read']);
    await asked[1].answer(ok(run({ forms: [built(2)] })));
    expect(log.took.at(-1)).toEqual([run({ forms: [built(2)] }), { returned: false }]);
    await pass(RUN_WAIT_MS);
    expect(names()).toEqual(['advance', 'read', 'read']);
    // A light read that fails says nothing: the advance is still out, and the next read asks again.
    await asked[2].answer({ ok: false, network: true });
    expect(log.failed).toEqual([]);
    await pass(RUN_WAIT_MS);
    expect(names()).toEqual(['advance', 'read', 'read', 'read']);
    expect(timers).toHaveLength(0);
  });

  it('there is never more than one timer', async () => {
    const { loop, asked } = loopOf();
    loop.sync(run(), loop.mark());
    for (let i = 0; i < 12; i += 1) {
      loop.sync(run(), loop.mark());
      expect(timers.length).toBeLessThanOrEqual(1);
      await asked.at(-1).answer(ok(run({ movedAt: `m${i % 3}` }), i % 2 ? { busy: true } : {}));
      expect(timers.length).toBeLessThanOrEqual(1);
      await pass(RUN_WAIT_MS);
    }
  });
});

describe('the minute\'s limit', () => {
  it('no more than eight advances in any minute, however fast the server answers; then on as the minute frees', async () => {
    const { loop, asked, count, log } = loopOf();
    loop.sync(run(), loop.mark());
    let n = 0;
    const answerAll = async () => { while (asked[n]) { const x = asked[n]; n += 1; await x.answer(ok(run({ movedAt: `m${n}` }))); } };
    await answerAll();
    // Most of a minute with nothing out: no step is running, so nothing is said to be.
    expect([count('advance'), log.working.at(-1)]).toEqual([RUN_ADVANCES.most, false]);
    await pass(RUN_ADVANCES.inMs);
    expect([count('advance'), log.working.at(-1)]).toEqual([RUN_ADVANCES.most + 1, true]);
    for (let s = 0; s < 240; s += 1) { await pass(1000); await answerAll(); }
    const sent = asked.filter((x) => x.what === 'advance').map((x) => x.at);
    for (const t of sent) expect(sent.filter((x) => x >= t && x < t + RUN_ADVANCES.inMs).length).toBeLessThanOrEqual(RUN_ADVANCES.most);
    expect(sent.length).toBeGreaterThan(RUN_ADVANCES.most * 3);
  });

  it('a paused run asked every five seconds stays under it too', async () => {
    const { loop, asked } = loopOf();
    loop.sync(run(), loop.mark());
    let n = 0;
    for (let s = 0; s < 180; s += 1) { while (asked[n]) { const x = asked[n]; n += 1; await x.answer(ok(run())); } await pass(1000); }
    const sent = asked.map((x) => x.at);
    for (const t of sent) expect(sent.filter((x) => x >= t && x < t + 60_000).length).toBeLessThanOrEqual(8);
  });

  it('a paused run is not work: not at each question, only once a step moves it or takes its time', async () => {
    const { loop, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    expect(log.working).toEqual([true]);
    await last().answer(ok(run()));
    await pass(RUN_WAIT_MS);
    await last().answer(ok(run()));
    await pass(RUN_WAIT_MS);
    expect(new Set(log.working.slice(1))).toEqual(new Set([false]));
    // This one is still out after five seconds: a step is running.
    await pass(RUN_WAIT_MS);
    expect(log.working.at(-1)).toBe(true);
  });

  it('too many requests is a wait as long as the server asks, not a failure', async () => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer({ ok: false, message: 'Too many requests', code: 'rate_limited', waitMs: 20_000 });
    await pass(19_999);
    expect([names(), log.failed]).toEqual([['advance'], []]);
    await pass(1);
    expect(names()).toEqual(['advance', 'advance']);
  });
});

describe('while the app is hidden', () => {
  it('an answer asked for already is taken, and nothing new is asked', async () => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    loop.hide();
    await pass(60_000);
    await last().answer(ok(run({ movedAt: 'm1' })));
    await pass(60_000);
    expect([names(), log.took.length, timers]).toEqual([['advance'], 1, []]);
  });

  it('on the return: one read of the run, then on from what it says', async () => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    loop.hide();
    await last().answer(ok(run({ movedAt: 'm1' })));
    seen = true;
    loop.again({ returned: true });
    await flush();
    expect(names()).toEqual(['advance', 'read']);
    await last().answer(ok(run({ movedAt: 'm5' })));
    expect(log.took.at(-1)).toEqual([run({ movedAt: 'm5' }), { returned: true }]);
    expect(names()).toEqual(['advance', 'read', 'advance']);
  });

  it('a return to a run that ended meanwhile reads it once and asks no more', async () => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    loop.hide();
    await last().answer(ok(run({ movedAt: 'm1' })));
    seen = true;
    loop.again({ returned: true });
    await flush();
    await last().answer(ok(run({ state: 'done' })));
    await pass(60_000);
    expect([names(), log.ended]).toEqual([['advance', 'read'], ['run-1']]);
  });

  it('a return while the same advance is still out follows it, and sends no second', async () => {
    const { loop, names, asked } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    loop.hide();
    seen = true;
    loop.again({ returned: true });
    await flush();
    await asked[1].answer(ok(run()));
    expect(names()).toEqual(['advance', 'read']);
    await pass(RUN_WAIT_MS);
    expect(names()).toEqual(['advance', 'read', 'read']);
    await asked[0].answer(ok(run({ movedAt: 'm1' })));
    expect(names()).toEqual(['advance', 'read', 'read', 'advance']);
  });
});

describe('a failure stops it', () => {
  it.each([
    ['the connection cut', { ok: false, network: true }],
    ['the server failing', { ok: false, message: 'Something went wrong with the research. Try again.', code: 'server_error', unsure: true }],
    ['the run not found', { ok: false, message: 'That run was not found.', code: 'run_not_found' }],
  ])('%s: said once, nothing more by itself; Try again reads the run and goes on', async (_what, answer) => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(answer);
    await pass(300_000);
    // A read of the tab does not set it going again by itself either.
    loop.sync(run(), loop.mark());
    await flush();
    expect([names(), log.failed, loop.stopped(), log.working.at(-1)]).toEqual([['advance'], [answer], true, false]);
    loop.again();
    await flush();
    expect(names()).toEqual(['advance', 'read']);
    await last().answer(ok(run()));
    expect([names(), loop.stopped()]).toEqual([['advance', 'read', 'advance'], false]);
  });

  it('a second failure, of the read itself, is said again and stays still', async () => {
    const { loop, names, last, log } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer({ ok: false, network: true });
    loop.again();
    await flush();
    await last().answer({ ok: false, network: true });
    await pass(60_000);
    expect([names(), log.failed.length, timers]).toEqual([['advance', 'read'], 2, []]);
  });

  it('a cut advance whose run a light read already saw end is no failure', async () => {
    const { loop, names, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    await asked[1].answer(ok(run({ state: 'done' })));
    await asked[0].answer({ ok: false, network: true });
    await pass(60_000);
    expect([names(), log.ended, log.failed]).toEqual([['advance', 'read'], ['run-1'], []]);
  });
});

describe('never backwards', () => {
  it('a light read asked for before the advance landed is dropped', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    await asked[0].answer(ok(run({ movedAt: 'm1', forms: [built(2)] })));
    await asked[1].answer(ok(run({ forms: [built(1)] })));
    expect(log.took.map(([r]) => r.forms[0])).toEqual([built(2)]);
  });

  it('a read of the tab asked for before the advance landed keeps the newer run, and one of another run never replaces a run just begun', async () => {
    const { loop, last } = loopOf();
    const before = loop.mark();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run({ movedAt: 'm1' })));
    expect(loop.sync(run(), before).movedAt).toBe('m1');
    expect(loop.sync(null, before).movedAt).toBe('m1');
    const old = loop.mark();
    loop.begin(run({ runId: 'run-2' }));
    expect(loop.sync(run({ state: 'done' }), old).runId).toBe('run-2');
    expect(loop.inFlight()).toBe(true);
  });

  it('a run that is over never goes back to being in flight', async () => {
    const { loop, names, last } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run({ state: 'done', movedAt: 'm1' })));
    expect(loop.sync(run({ movedAt: 'm9' }), loop.mark()).state).toBe('done');
    loop.begin(run({ movedAt: 'm9' }));
    await pass(60_000);
    expect([names(), loop.inFlight()]).toEqual([['advance'], false]);
  });

  it('the server no longer holding the run ends the asking', async () => {
    const { loop, names, last } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run()));
    expect(loop.sync(null, loop.mark())).toBeNull();
    await pass(60_000);
    expect([names(), timers]).toEqual([['advance'], []]);
  });

  it('an end the light read said, and then the advance itself: said once', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    const [advance, read] = asked;
    await read.answer(ok(run({ state: 'done', movedAt: 'm1' })));
    await advance.answer(ok(run({ state: 'done', movedAt: 'm1' })));
    expect([log.ended, asked.length, timers]).toEqual([['run-1'], 2, []]);
  });

  it('a new run that ended in its first answer is not advanced when an older run\'s advance lands', async () => {
    const { loop, last, names } = loopOf();
    loop.sync(run(), loop.mark());
    const older = last();
    loop.begin(run({ runId: 'run-2', state: 'done', movedAt: 'm0' }));
    await older.answer(ok(run({ movedAt: 'm1' })));
    await pass(60_000);
    expect(names()).toEqual(['advance']);
  });

  it('the app hidden with no event to say so: what falls due then asks for nothing; and a hub that is gone leaves no timer behind', async () => {
    const { loop, names, asked } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    await pass(RUN_WAIT_MS);
    expect(names()).toEqual(['advance']);
    seen = true;
    loop.sync(run(), loop.mark());
    await asked[0].answer(ok(run(), { busy: true }));
    expect(timers).toHaveLength(1);
    loop.leave();
    expect(timers).toEqual([]);
  });

  it('a run come upon while the app was hidden is not moving, so the return can tell; asked again, it is', async () => {
    const { loop, names, last } = loopOf();
    seen = false;
    loop.sync(run(), loop.mark());
    expect([names(), loop.inFlight(), loop.moving()]).toEqual([[], true, false]);
    // Hidden, nothing is asked, whoever calls.
    loop.again();
    await flush();
    expect(names()).toEqual([]);
    seen = true;
    loop.again({ returned: true });
    expect([names(), loop.moving()]).toEqual([['read'], true]);
    await last().answer(ok(run()));
    expect([names(), loop.moving()]).toEqual([['read', 'advance'], true]);
    await last().answer(ok(run(), { busy: true }));
    expect(loop.moving()).toBe(true);
    await pass(RUN_WAIT_MS);
    await last().answer({ ok: false, network: true });
    expect([loop.moving(), loop.stopped()]).toEqual([false, true]);
  });

  it.each([['the read first', true], ['the lost advance first', false]])('an advance lost while the app was away, %s: the newer state is drawn, nothing is called a failure, and the run goes on', async (_what, readFirst) => {
    const { loop, asked, log, names } = loopOf();
    loop.sync(run(), loop.mark());
    loop.hide();
    seen = false;
    await pass(60_000);
    seen = true;
    loop.again({ returned: true });
    const [advance, read] = asked;
    const lost = () => advance.answer({ ok: false, network: true });
    if (!readFirst) await lost();
    await read.answer(ok(run({ movedAt: 'm1' })));
    if (readFirst) {
      await lost();
      await asked.at(-1).answer(ok(run({ movedAt: 'm1' })));
    }
    expect([log.failed, log.took.at(-1)[0].movedAt, names().at(-1), log.working.at(-1)]).toEqual([[], 'm1', 'advance', true]);
  });

  it('the same, and the connection really is gone: the read says so', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    loop.hide();
    await asked[0].answer({ ok: false, network: true });
    expect(log.failed).toEqual([]);
    await asked[1].answer({ ok: false, network: true });
    expect([log.failed.length, loop.stopped()]).toEqual([1, true]);
  });

  it.each([['comes', ok(run())], ['is cut too', { ok: false, network: true }]])('a read an advance has overtaken is nobody\'s answer: the next advance cut while it is still out is a failure, said at once, whether that read %s', async (_what, late) => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    loop.again();
    const [first, read] = asked;
    await first.answer(ok(run({ movedAt: 'm1' })));
    expect(asked.at(-1).what).toBe('advance');
    await asked.at(-1).answer({ ok: false, network: true });
    expect([log.failed.length, loop.stopped(), loop.moving(), log.working.at(-1)]).toEqual([1, true, false, false]);
    await read.answer(late);
    expect([log.failed.length, loop.stopped()]).toEqual([1, true]);
  });

  it('come back, and the advance that was out lands before the read made on the return: what it brings is of the return too', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    loop.hide();
    loop.again({ returned: true });
    const [advance, read] = asked;
    await advance.answer(ok(run({ movedAt: 'm1' })));
    await read.answer(ok(run()));
    // The next one is asked for with the player there: its ticks are played.
    await asked.at(-1).answer(ok(run({ movedAt: 'm2' })));
    expect(log.took.map(([r, { returned }]) => [r.movedAt, returned])).toEqual([['m1', true], ['m2', false]]);
  });

  it('the same, with the read first: the advance that lands later is watched, so it is played', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    loop.hide();
    loop.again({ returned: true });
    const [advance, read] = asked;
    await read.answer(ok(run({ movedAt: 'm1' })));
    await advance.answer(ok(run({ movedAt: 'm2' })));
    expect(log.took.map(([r, { returned }]) => [r.movedAt, returned])).toEqual([['m1', true], ['m2', false]]);
  });

  it('an advance that failed on the server with a read out: said, and the read that lands after it goes on', async () => {
    const { loop, asked, log, names } = loopOf();
    loop.sync(run(), loop.mark());
    loop.again();
    await asked[0].answer({ ok: false, message: 'x', unsure: true });
    expect(log.failed).toHaveLength(1);
    await asked[1].answer(ok(run({ movedAt: 'm1' })));
    expect(names()).toEqual(['advance', 'read', 'advance']);
  });

  it.each([['busy', (r) => ok(r, { busy: true }), RUN_WAIT_MS], ['too many requests', () => ({ ok: false, waitMs: 20_000 }), 20_000]])('%s: a read of the tab, and the hub opened again, do not cut the wait short', async (_what, answerOf, ms) => {
    const { loop, last, names, count } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(answerOf(run()));
    await pass(1_000);
    loop.sync(run(), loop.mark());
    expect(names()).toEqual(['advance']);
    loop.leave();
    const next = loopOf();
    next.loop.open(run());
    next.loop.sync(run(), next.loop.mark());
    await pass(ms - 1_001);
    expect([count('advance'), next.names()]).toEqual([1, []]);
    await pass(1);
    expect(next.names()).toEqual(['advance']);
  });

  it('a wait the server asks for is the player\'s: asked of a read of the run, or of the run before, no advance goes sooner', async () => {
    const { loop, asked, names, count } = loopOf();
    loop.sync(run(), loop.mark());
    await asked[0].answer({ ok: false, message: 'x' });
    loop.again();
    await asked[1].answer({ ok: false, waitMs: 40_000 });
    loop.sync(run(), loop.mark());
    await pass(39_999);
    expect(names()).toEqual(['advance', 'read']);
    await pass(1);
    expect(count('advance')).toBe(2);
    loop.begin(run({ runId: 'run-2' }));
    await asked.at(-1).answer({ ok: false, waitMs: 30_000 });
    await pass(29_999);
    expect(count('advance')).toBe(2);
    await pass(1);
    expect(asked.at(-1)).toMatchObject({ what: 'advance', runId: 'run-2' });
  });

  it('asked of a light read, the next one waits as long', async () => {
    const { loop, asked, names } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    await asked[1].answer({ ok: false, waitMs: 30_000 });
    await pass(29_999);
    expect(names()).toEqual(['advance', 'read']);
    await pass(1);
    expect(names()).toEqual(['advance', 'read', 'read']);
  });

  it('a shorter wait never takes the place of a longer one: forty seconds asked of a read, then "busy"', async () => {
    const { loop, asked, count } = loopOf();
    loop.sync(run(), loop.mark());
    loop.again();
    await asked[1].answer({ ok: false, waitMs: 40_000 });
    await asked[0].answer(ok(run(), { busy: true }));
    await pass(39_999);
    expect(count('advance')).toBe(1);
    await pass(1);
    expect(count('advance')).toBe(2);
  });

  it('a clock set back does not stretch the wait', async () => {
    const { loop, last, names } = loopOf();
    loop.sync(run(), loop.mark());
    await last().answer(ok(run(), { busy: true }));
    at -= 3_600_000;
    loop.sync(run(), loop.mark());
    expect(names()).toEqual(['advance', 'advance']);
  });

  it('an older state never replaces a newer one, whichever read brought it: the tab\'s, or a light read that was slow; an end is never old', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run({ movedAt: 'm1' }), loop.mark());
    const mark = loop.mark();
    await pass(RUN_WAIT_MS);
    await asked[1].answer(ok(run({ movedAt: 'm3' })));
    expect(loop.sync(run({ movedAt: 'm2' }), mark).movedAt).toBe('m3');
    await pass(RUN_WAIT_MS);
    await asked[2].answer(ok(run({ movedAt: 'm2' })));
    expect(log.took.map(([r]) => r.movedAt)).toEqual(['m3']);
    await pass(RUN_WAIT_MS);
    await asked[3].answer(ok(run({ state: 'done', movedAt: 'm2' })));
    expect([log.ended, log.took.at(-1)[0].state]).toEqual([['run-1'], 'done']);
  });

  it('a run come upon with a line of the server\'s on it may be paused: it is work only once a step moves it or takes its time', async () => {
    const { loop, last, log } = loopOf();
    loop.sync(run({ message: 'Research is paused for today.' }), loop.mark());
    expect(log.working).toEqual([]);
    await pass(RUN_WAIT_MS);
    expect(log.working).toEqual([true]);
    await last().answer(ok(run({ movedAt: 'm1', message: 'x' })));
    expect(log.working.at(-1)).toBe(true);
  });

  it('a state of the same moment with fewer parts filled is older: the server saves the parts before it dates the run', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run({ forms: [built(0)] }), loop.mark());
    const at0 = loop.mark();
    await pass(RUN_WAIT_MS);
    await asked[1].answer(ok(run({ forms: [built(4)] })));
    expect(loop.sync(run({ forms: [built(1)] }), at0).forms).toEqual([built(4)]);
    await pass(RUN_WAIT_MS);
    await asked[2].answer(ok(run({ forms: [built(3)] })));
    expect(log.took.map(([r]) => r.forms)).toEqual([[built(4)]]);
  });

  it('a late read of a run never takes the place of the one the tab holds by now, nor brings back one it dropped', async () => {
    for (const [now, late] of [[run({ runId: 'run-2' }), 'watch'], [null, 'watch'], [run({ runId: 'run-2' }), 'again'], [null, 'again']]) {
      forgetRunLoopForTests();
      timers = [];
      const { loop, asked, log } = loopOf();
      loop.sync(run(), loop.mark());
      if (late === 'watch') await pass(RUN_WAIT_MS);
      else loop.again();
      const read = asked.at(-1);
      loop.sync(now, loop.mark());
      await read.answer(ok(run({ state: 'done', movedAt: 'm9' })));
      expect([log.took, log.ended, loop.inFlight()]).toEqual([[], [], now !== null]);
    }
  });

  it('the hub opened again on a paused run, its advance still out: no work until it moves or takes its time', async () => {
    const first = loopOf();
    first.loop.sync(run({ message: 'Research is paused for today.' }), first.loop.mark());
    first.loop.leave();
    const { loop, log } = loopOf();
    loop.open(run({ message: 'Research is paused for today.' }));
    expect(log.working).toEqual([]);
    await pass(RUN_WAIT_MS);
    expect(log.working).toEqual([true]);
  });

  it('a light read asked for before the advance answered is dropped even when the run has not moved: it would take the server\'s line away', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    const [advance, light] = asked;
    await advance.answer(ok(run({ message: 'Research is paused for today.' })));
    await light.answer(ok(run()));
    expect(log.took.map(([r]) => r.message)).toEqual(['Research is paused for today.']);
  });

  it('nor a light read that a read made on the return has overtaken, with the next advance out', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    await pass(RUN_WAIT_MS);
    loop.again();
    const [, light, read] = asked;
    await read.answer(ok(run({ message: 'Research is paused for today.' })));
    await light.answer(ok(run()));
    expect(log.took.map(([r]) => r.message)).toEqual(['Research is paused for today.']);
  });

  it.each([['made on the return', { returned: true }, false], ['made before it', {}, true]])('an advance out while the app was hidden, then a read of the tab %s: is what the advance brings still taken as missed?', async (_what, how, missed) => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    seen = false;
    loop.hide();
    seen = true;
    loop.sync(run(), loop.mark(), how);
    await asked[0].answer(ok(run({ movedAt: 'm1' })));
    expect(log.took.at(-1)).toEqual([run({ movedAt: 'm1' }), { returned: missed }]);
  });

  it.each([['too many requests, to an advance', false], ['too many requests, to the read of the return', true]])('%s: no step is running while it waits, and the next one that goes is work', async (_what, onReturn) => {
    const { loop, last, log, names } = loopOf();
    loop.sync(run(), loop.mark());
    if (onReturn) {
      await last().answer(ok(run({ movedAt: 'm1' }), { busy: true }));
      loop.again({ returned: true });
    }
    expect(log.working.at(-1)).toBe(true);
    await last().answer({ ok: false, waitMs: 20_000 });
    expect(log.working.at(-1)).toBe(false);
    await pass(20_000);
    if (onReturn) await last().answer(ok(run({ movedAt: 'm2' })));
    await pass(RUN_WAIT_MS);
    expect([names().filter((x) => x === 'advance').length, log.working.at(-1)]).toEqual([2, true]);
  });

  it('too many requests, to the read of the return, with an advance still out: a step is running all the same', async () => {
    const { loop, asked, log } = loopOf();
    loop.sync(run(), loop.mark());
    loop.again({ returned: true });
    await asked[1].answer({ ok: false, waitMs: 20_000 });
    expect(log.working.at(-1)).toBe(true);
  });

  it.each([['at work', null, true], ['paused by the server', 'Research is paused for today.', false]])('a run %s that waits for the minute\'s limit: does it go on by itself, as far as the player is told?', async (_what, message, waits) => {
    const { loop, last } = loopOf({ working: (...a) => said.push(a) });
    const said = [];
    loop.sync(run({ message }), loop.mark());
    await last().answer({ ok: false, waitMs: 20_000 });
    expect(said.at(-1)).toEqual([false, waits]);
  });

  it.each(['finished', 'not_finished'])('a plan that is %s never goes back to running: such a state of the same moment, with the same parts, is older', async (state) => {
    const { loop, asked, log } = loopOf();
    const now = run({ forms: [{ ...built(5), state }] });
    loop.sync(run({ forms: [{ ...built(5), state: 'running' }] }), loop.mark());
    await pass(RUN_WAIT_MS);
    await asked[1].answer(ok(now));
    await pass(RUN_WAIT_MS);
    await asked[2].answer(ok(run({ forms: [{ ...built(5), state: 'running' }] })));
    expect(log.took.map(([r]) => r.forms[0].state)).toEqual([state]);
  });

  it('a new run waits for the advance of an older one, then goes', async () => {
    const { loop, asked, names } = loopOf();
    loop.sync(run(), loop.mark());
    loop.begin(run({ runId: 'run-2' }));
    expect(names()).toEqual(['advance']);
    await asked[0].answer(ok(run({ state: 'done' })));
    expect(asked.map((x) => [x.what, x.runId])).toEqual([['advance', 'run-1'], ['advance', 'run-2']]);
  });
});
