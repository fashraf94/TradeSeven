// api/_utils/directionPlans/job.test.js
//
// Plans from a direction, session 3 — THE PASS'S OWN RULES (job.js; the go of 23 Dec 2026, section 4). The advance and
// the settling are doubles here, so each row sees what the pass asks for and nothing else: which runs, in what order,
// how many, by when, after which questions. The same pass through the route's real step is in
// api/forge/shared-research.run.route.test.js ("the job that finishes a run").
//
// The store is the run's race double (a transaction whose reads changed is run again), so the lease is taken as the
// server SDK would take it. Every read and every write of a pass is in `env.reads` and `env.writes`.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRaceFirestore } from './__fixtures__/raceFirestore.js';
import { makeMaskedDb } from './__fixtures__/maskedFirestore.js';

const state = vi.hoisted(() => ({ advance: null, settle: null }));
vi.mock('./advance.js', () => ({ advanceRun: (...args) => state.advance(...args) }));
vi.mock('./store.js', async (importOriginal) => ({ ...(await importOriginal()), settleRun: (...args) => state.settle(...args) }));

const {
  runJobPass, jobTurnOf, takeJobLease, jobStepOf, jobLogLineOf, fromTurn, passOrderOf,
  JOB_STALLED_MS, JOB_RUNS_A_PASS, JOB_OLDEST_PLACES, JOB_CLOSES_A_PASS, JOB_TAKE_BY_MS, JOB_LEASE_MS, JOB_LEASE_AHEAD_MS, JOB_OPEN_READ, JOB_COLLECTION, JOB_LEASE_ID, JOB_LOG_PREFIX, JOB_COUNTS,
} = await import('./job.js');
const { newRunOf, RUN_IDLE_MS, RUN_JOB_TRIES, jobGaveUp, jobTriesOf, withoutJobTries } = await import('./run.js');
const { FORM_SHAPE } = await import('../../../src/constants/sharedResearch.js');

const NOW = '2026-12-17T15:00:00.000Z'; // 10:00 AM Eastern
const T0 = Date.parse(NOW);
const MIN = 60_000;
const iso = (ms) => new Date(ms).toISOString();
const LEASE = `${JOB_COLLECTION}/${JOB_LEASE_ID}`;
const SWITCH = 'playerSpendConfig/switch';
const STEP = async () => ({ status: 200, body: {} });
const ZERO = { open: 0, advanced: 0, busy: 0, waiting: 0, closed: 0, gaveUp: 0, fresh: 0, idle: 0, notAllowed: 0, later: 0, failed: 0, lease: 'none', full: false };

let env;
let clock;
let calls;
let settles;
let settleDbs;
let asked;
let admit;
let notices;
let outcome;

const pathOf = (id) => `sharedResearchSessions/${id}`;
/** A run's first session, as the store holds it: `moved` milliseconds before the pass, with what a player typed. */
const origin = (id, { moved = 10 * MIN, uid = `player-${id}`, over = {} } = {}) => ({
  sessionId: id, userId: uid, shape: FORM_SHAPE, observation: `TYPED-WORDS-${id}`,
  run: { ...newRunOf({ id, nowIso: iso(T0 - moved) }), ...over },
});
const seed = (...docs) => { env = makeRaceFirestore(Object.fromEntries(docs.map((d) => [pathOf(d.sessionId), d]))); return env; };
const pass = (over = {}) => runJobPass({
  db: env.db, t0: T0, now: () => clock.ms, step: STEP,
  admissionOf: (uid) => { asked.push(uid); return Object.hasOwn(admit, uid) ? admit[uid] : 'owner'; },
  noticeAcceptedOf: async (uid) => notices[uid] === true,
  ...over,
});
/** What an advance hands back, as advance.js does: the run as it was settled, whether it was busy, its steps' endings. */
const settledAs = (o, run, { busy = false } = {}) => ({ read: { origin: { ...o, run: { ...o.run, ...run } }, siblings: [] }, busy, endings: [] });
const ENDS = {
  advanced: (o) => settledAs(o, { movedAt: iso(clock.ms), movedBy: 'job' }),
  busy: (o) => settledAs(o, {}, { busy: true }),
  busyClosed: (o) => settledAs(o, { open: false }, { busy: true }),
  closed: (o) => settledAs(o, { open: false }),
  waitingDay: (o) => settledAs(o, { wait: { code: 'day', at: iso(clock.ms) } }),
  waitingPaused: (o) => settledAs(o, { wait: { code: 'paused', at: iso(clock.ms) } }),
  waitingMonth: (o) => settledAs(o, { wait: { code: 'month', at: iso(clock.ms) } }),
  idle: (o) => settledAs(o, {}),
  failed: () => { throw Object.assign(new Error('the store refused player-SECRET with TYPED-WORDS'), { code: 14 }); },
};
const quietly = async (work) => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  try { return [await work(), spy.mock.calls.map((c) => [...c])]; } finally { spy.mockRestore(); }
};
const flush = async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setTimeout(r, 0)); };

beforeEach(() => {
  clock = { ms: T0 };
  calls = [];
  settles = [];
  settleDbs = [];
  asked = [];
  admit = {};
  notices = {};
  outcome = {};
  state.advance = async (args, handed) => {
    calls.push({ ...args, step: handed.step });
    return (outcome[args.runId] ?? ENDS.advanced)(env.doc(pathOf(args.runId)));
  };
  state.settle = async (db, args) => {
    settles.push(args);
    settleDbs.push(db);
    const o = env.doc(pathOf(args.runId));
    return { origin: { ...o, run: { ...o.run, open: false } }, siblings: [] };
  };
});
afterEach(() => { vi.restoreAllMocks(); });

describe('the numbers, as ruled (the go of 23 Dec 2026, section 4, item 1)', () => {
  it('stalled at two minutes, three runs a pass, none taken after five seconds, a lease of 50 seconds, closed at seven days, five tries', () => {
    expect([JOB_STALLED_MS, JOB_RUNS_A_PASS, JOB_TAKE_BY_MS, JOB_LEASE_MS, RUN_IDLE_MS, RUN_JOB_TRIES]).toEqual([120_000, 3, 5_000, 50_000, 7 * 24 * 60 * 60_000, 5]);
    expect([JOB_CLOSES_A_PASS, JOB_OPEN_READ]).toEqual([3, 200]);
    expect([JOB_COLLECTION, JOB_LEASE_ID, JOB_LOG_PREFIX]).toEqual(['directionPlansJob', 'lease', '[direction-plans] job']);
    expect(JOB_COUNTS).toEqual(['advanced', 'busy', 'waiting', 'closed', 'gaveUp', 'fresh', 'idle', 'notAllowed', 'later', 'failed']);
  });

  it('a pass every minute, all day: vercel.json schedules the job once, at every minute of every hour of every day', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
    const crons = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8')).crons;
    expect(crons.filter((c) => /direction-plans/.test(c.path))).toEqual([{ path: '/api/cron/direction-plans-job', schedule: '* * * * *' }]);
    // the lease is shorter than the time between two passes, and longer than a function lives (30 seconds)
    expect(JOB_LEASE_MS).toBeLessThan(60_000);
    expect(JOB_LEASE_MS).toBeGreaterThan(30_000);
  });
});

describe('one run\'s turn, from its stored block and the time (jobTurnOf)', () => {
  const at = (nowIso, over, moved = 10 * MIN) => jobTurnOf(
    { sessionId: 'r', userId: 'p', shape: FORM_SHAPE, run: { ...newRunOf({ id: 'r', nowIso: iso(Date.parse(nowIso) - moved) }), ...over } },
    { nowMs: Date.parse(nowIso) },
  );
  it.each([
    // moved so long ago, the block's other fields, the turn
    ['nothing moved it for 1 ms under two minutes', JOB_STALLED_MS - 1, {}, 'fresh'],
    ['it moved this instant', 0, {}, 'fresh'],
    ['nothing moved it for two minutes', JOB_STALLED_MS, {}, 'advance'],
    ['nothing moved it for 1 ms under seven days', RUN_IDLE_MS - 1, {}, 'advance'],
    ['nothing moved it for seven days', RUN_IDLE_MS, {}, 'close'],
    ['nothing moved it for eight days', RUN_IDLE_MS + 24 * 60 * MIN, {}, 'close'],
    ['the job has four tries that moved nothing', 10 * MIN, { jobTries: RUN_JOB_TRIES - 1 }, 'advance'],
    ['the job has five tries that moved nothing', 10 * MIN, { jobTries: RUN_JOB_TRIES }, 'gave_up'],
    ['five tries, and it moved a moment ago (a screen is on it)', 1_000, { jobTries: RUN_JOB_TRIES }, 'fresh'],
    ['five tries, and its seven days are over: it is closed all the same', RUN_IDLE_MS, { jobTries: RUN_JOB_TRIES }, 'close'],
    ['it waits for paid research: the pass reads the switch, not this', 10 * MIN, { wait: { code: 'paused', at: iso(T0 - 5 * MIN) } }, 'advance'],
    ['it waits for the month\'s room: one of the five tries', 10 * MIN, { wait: { code: 'month', at: iso(T0 - 5 * MIN) } }, 'advance'],
    ['it waits for the day, since five minutes ago', 10 * MIN, { wait: { code: 'day', at: iso(T0 - 5 * MIN) } }, 'waiting'],
    ['it waits for the day and the job gave it up: given up', 10 * MIN, { wait: { code: 'day', at: iso(T0 - 5 * MIN) }, jobTries: RUN_JOB_TRIES }, 'gave_up'],
    ['a wait with no readable time is no reason to skip', 10 * MIN, { wait: { code: 'day', at: 'not a time' } }, 'advance'],
  ])('%s: %s', (_title, moved, over, turn) => {
    expect(at(NOW, over, moved)).toBe(turn);
  });

  it('the day is New York\'s: a wait ends when the New York date changes, not the UTC date, in winter and in summer', () => {
    const day = (waitAt, nowIso) => at(nowIso, { wait: { code: 'day', at: waitAt } });
    // written at 11:59:59 PM Eastern on Dec 16; one second later it is Dec 17 in New York
    expect(day('2026-12-17T04:59:59.000Z', '2026-12-17T04:59:59.999Z')).toBe('waiting');
    expect(day('2026-12-17T04:59:59.000Z', '2026-12-17T05:00:00.000Z')).toBe('advance');
    // written at 6:30 PM Eastern; an hour later the UTC date has changed and New York's has not
    expect(day('2026-12-17T23:30:00.000Z', '2026-12-18T00:30:00.000Z')).toBe('waiting');
    expect(day('2026-12-17T23:30:00.000Z', '2026-12-18T05:00:00.000Z')).toBe('advance');
    // summer time: midnight in New York is 04:00 UTC, not 05:00
    expect(day('2026-07-02T03:59:59.000Z', '2026-07-02T03:59:59.999Z')).toBe('waiting');
    expect(day('2026-07-02T03:59:59.000Z', '2026-07-02T04:00:00.000Z')).toBe('advance');
    // two days later: still not the same date
    expect(day('2026-12-15T15:00:00.000Z', NOW)).toBe('advance');
  });

  it('the job\'s count: none until the job counts one, given up at five, and taken off whole', () => {
    expect([undefined, null, 0, -1, 1.5, '3', 3, 5, 6].map((n) => [jobTriesOf({ jobTries: n }), jobGaveUp({ jobTries: n })])).toEqual([
      [0, false], [0, false], [0, false], [0, false], [0, false], [0, false], [3, false], [5, true], [6, true],
    ]);
    expect([jobTriesOf(undefined), jobGaveUp(null)]).toEqual([0, false]);
    const plain = { open: true, idleTries: 2 };
    expect(withoutJobTries(plain)).toBe(plain); // a block with no count is handed back as it is, not copied
    expect(withoutJobTries({ open: true, jobTries: 4, idleTries: 0 })).toEqual({ open: true, idleTries: 0 });
    // the pass that counted last goes with the count (the follow-up of 24 Dec 2026, question 13), also where it stands
    // alone; and the block handed in is not changed
    const counted = { open: true, jobTries: 4, jobTryPass: '2026-12-24T10:00:00.000Z', idleTries: 0 };
    expect(withoutJobTries(counted)).toEqual({ open: true, idleTries: 0 });
    expect(counted).toEqual({ open: true, jobTries: 4, jobTryPass: '2026-12-24T10:00:00.000Z', idleTries: 0 });
    expect(withoutJobTries({ open: true, jobTryPass: '2026-12-24T10:00:00.000Z' })).toEqual({ open: true });
  });
});

describe('a pass with nothing to do reads once and writes nothing', () => {
  it('nothing open: one query that finds none, no lease, no write, every count zero', async () => {
    seed();
    expect(await pass()).toEqual(ZERO);
    expect(env.reads).toEqual([['query', 'sharedResearchSessions']]);
    expect(env.writes).toEqual([]);
    expect(env.doc(LEASE)).toBeUndefined();
    expect([calls, settles, asked]).toEqual([[], [], []]);
  });

  it('runs that are fresh, waiting for the day or given up: one query, no lease, no question, no switch read, nothing advanced', async () => {
    seed(
      origin('a', { moved: 30_000 }),
      origin('b', { over: { wait: { code: 'day', at: iso(T0 - 5 * MIN) } } }),
      origin('c', { over: { jobTries: RUN_JOB_TRIES } }),
      origin('d', { moved: JOB_STALLED_MS - 1 }),
    );
    expect(await pass()).toEqual({ ...ZERO, open: 4, fresh: 2, waiting: 1, gaveUp: 1 });
    expect(env.reads).toEqual([['query', 'sharedResearchSessions']]);
    expect(env.writes).toEqual([]);
    expect([calls, settles, asked]).toEqual([[], [], []]);
  });

  it('documents that are not a run\'s first session are passed over, whatever they say is open', async () => {
    const good = origin('a');
    seed(
      { ...origin('b'), run: { ...origin('b').run, index: 1 } }, // another form of a run
      { ...origin('c'), run: { ...origin('c').run, id: 'another' } }, // a block that names another session
      { ...origin('d'), shape: 'question' }, // not a research form
      { ...origin('e'), userId: '' }, // nobody's
      { ...origin('f'), userId: undefined },
      { ...origin('g'), run: { ...origin('g').run, schema: 'direction-run/v0' } },
      good,
    );
    expect(await pass()).toMatchObject({ open: 1, advanced: 1 });
    expect(calls.map((c) => c.runId)).toEqual(['a']);
  });

  it('the read is capped, and a pass that read its cap says so', async () => {
    const many = (n) => Array.from({ length: n }, (_, i) => origin(`r${String(i).padStart(3, '0')}`, { moved: 1_000 }));
    seed(...many(JOB_OPEN_READ + 5));
    expect(await pass()).toEqual({ ...ZERO, open: JOB_OPEN_READ, fresh: JOB_OPEN_READ, full: true });
    seed(...many(JOB_OPEN_READ - 1));
    expect(await pass()).toEqual({ ...ZERO, open: JOB_OPEN_READ - 1, fresh: JOB_OPEN_READ - 1, full: false });
  });
});

describe('three runs a pass, side by side: two places for the runs that moved longest ago, the third in turn', () => {
  // The clock of these rows (15:00 UTC) is a minute that divides by 2, 3, 4 and 5: at T0 the place that goes round is
  // the first of the others, whatever their number. The rows that move the clock say which place each minute gives.
  it('five stalled runs: the two oldest are advanced first, then the first of the others, and two wait for a later pass', async () => {
    seed(origin('a', { moved: 3 * MIN }), origin('b', { moved: 5 * MIN }), origin('c', { moved: 9 * MIN }), origin('d', { moved: 4 * MIN }), origin('e', { moved: 7 * MIN }));
    expect(await pass()).toEqual({ ...ZERO, open: 5, advanced: 3, later: 2, lease: 'taken' });
    expect(calls.map((c) => c.runId)).toEqual(['c', 'e', 'b']);
    // the later ones were not asked about either: nothing is read for a run that is not taken
    expect(asked).toEqual(['player-c', 'player-e', 'player-b']);
  });

  // THE THIRD PLACE GOES ROUND (review JA-2, JB-2, KB-3). A run that never moves keeps the oldest move for ever: with
  // all three places given oldest first, three of them would hold the three places against every other run until
  // their seven days ran out.
  it('each minute: the two oldest again, and the third place moves on by one among the others, and goes round', async () => {
    seed(origin('a', { moved: 3 * MIN }), origin('b', { moved: 5 * MIN }), origin('c', { moved: 9 * MIN }), origin('d', { moved: 4 * MIN }), origin('e', { moved: 7 * MIN }));
    const taken = [];
    for (let k = 0; k < 7; k += 1) {
      calls.length = 0;
      clock.ms = T0 + k * MIN;
      await pass({ t0: clock.ms });
      taken.push(calls.map((c) => c.runId).join(''));
    }
    // oldest first is c e b d a: c and e keep their places, and b, d, a take the third in turn
    expect(taken).toEqual(['ceb', 'ced', 'cea', 'ceb', 'ced', 'cea', 'ceb']);
  });

  it('fromTurn: the same list begun at another place; a pass number past the list goes round; an empty list stays empty', () => {
    expect([0, 1, 2, 3, 4, 7].map((turn) => fromTurn(['a', 'b', 'c'], turn).join(''))).toEqual(['abc', 'bca', 'cab', 'abc', 'bca', 'bca']);
    expect(fromTurn([], 5)).toEqual([]);
    const list = ['a', 'b'];
    expect(fromTurn(list, 1)).not.toBe(list);
    expect(list).toEqual(['a', 'b']);
  });

  it('passOrderOf: the first two keep their places, the others go round; a list of two or fewer is itself', () => {
    expect(JOB_OLDEST_PLACES).toBe(2);
    expect(JOB_OLDEST_PLACES).toBeLessThan(JOB_RUNS_A_PASS);
    expect([0, 1, 2, 3, 4].map((turn) => passOrderOf(['a', 'b', 'c', 'd', 'e'], turn).join(''))).toEqual(['abcde', 'abdec', 'abecd', 'abcde', 'abdec']);
    expect([0, 1, 2].map((turn) => passOrderOf(['a', 'b', 'c'], turn).join(''))).toEqual(['abc', 'abc', 'abc']);
    expect([passOrderOf(['a', 'b'], 7), passOrderOf(['a'], 7), passOrderOf([], 7)]).toEqual([['a', 'b'], ['a'], []]);
    const list = ['a', 'b', 'c', 'd'];
    expect(passOrderOf(list, 1)).toEqual(['a', 'b', 'd', 'c']);
    expect(list).toEqual(['a', 'b', 'c', 'd']);
  });

  it.each([
    ['throws', 'failed'],
    ['finds a step in flight', 'busy'],
  ])('three runs whose advance %s every time cannot hold all three places: a run moved after them is advanced every other pass', async (_title, end) => {
    seed(origin('s1', { moved: 90 * MIN }), origin('s2', { moved: 80 * MIN }), origin('s3', { moved: 70 * MIN }), origin('well', { moved: 3 * MIN }));
    for (const id of ['s1', 's2', 's3']) outcome[id] = ENDS[end];
    const well = [];
    await quietly(async () => {
      for (let k = 0; k < 8; k += 1) {
        calls.length = 0;
        clock.ms = T0 + k * MIN;
        await pass({ t0: clock.ms });
        well.push(calls.some((c) => c.runId === 'well'));
      }
    });
    // the third place alternates between the third of them and the run that can move
    expect(well).toEqual([false, true, false, true, false, true, false, true]);
  });

  // KNOWN, pinned (review KB-3): the two first places are not shared.
  it('two runs that never move hold the two first places every pass: the others share the third, one a pass, each in its turn', async () => {
    seed(origin('s1', { moved: 90 * MIN }), origin('s2', { moved: 80 * MIN }), origin('h1', { moved: 9 * MIN }), origin('h2', { moved: 7 * MIN }), origin('h3', { moved: 5 * MIN }));
    for (const id of ['s1', 's2']) outcome[id] = ENDS.busy;
    const taken = [];
    for (let k = 0; k < 6; k += 1) {
      calls.length = 0;
      clock.ms = T0 + k * MIN;
      expect(await pass({ t0: clock.ms })).toEqual({ ...ZERO, open: 5, busy: 2, advanced: 1, later: 2, lease: 'taken' });
      taken.push(calls.map((c) => c.runId).join(' '));
    }
    expect(taken).toEqual(['s1 s2 h1', 's1 s2 h2', 's1 s2 h3', 's1 s2 h1', 's1 s2 h2', 's1 s2 h3']);
  });

  // KNOWN, pinned (review KB-3): the place is the minute divided by how many runs wait. When that number changes
  // between passes the place jumps, and a run's turn can be passed over. No bound is promised.
  it('no bound: with the number of waiting runs changing between passes, a run can be passed over pass after pass', async () => {
    const stuck = [origin('s1', { moved: 90 * MIN }), origin('s2', { moved: 80 * MIN })];
    const well = origin('well', { moved: 9 * MIN });
    const others = ['o1', 'o2', 'o3', 'o4'].map((id, i) => origin(id, { moved: (8 - i) * MIN }));
    const taken = [];
    for (let k = 1; k <= 12; k += 1) {
      // the runs behind `well` come and go so that the place never falls on it: as many (one to four) as make the
      // minute not divide by the number that wait for the third place
      const minute = T0 / MIN + k;
      const behind = [1, 2, 3, 4].find((n) => minute % (n + 1) !== 0);
      expect(behind).toBeGreaterThan(0);
      seed(...stuck, well, ...others.slice(0, behind));
      for (const id of ['s1', 's2']) outcome[id] = ENDS.busy;
      calls.length = 0;
      clock.ms = T0 + k * MIN;
      await pass({ t0: clock.ms });
      taken.push(calls.some((c) => c.runId === 'well'));
    }
    expect(taken).toEqual(Array(12).fill(false));
  });

  it('side by side: all three are begun before any has ended', async () => {
    seed(origin('a', { moved: 3 * MIN }), origin('b', { moved: 5 * MIN }), origin('c', { moved: 9 * MIN }));
    const begun = [];
    const ends = [];
    state.advance = (args) => new Promise((resolve) => {
      begun.push(args.runId);
      ends.push(() => resolve(ENDS.advanced(env.doc(pathOf(args.runId)))));
    });
    const running = pass();
    await flush();
    expect(begun).toEqual(['c', 'b', 'a']);
    for (const end of ends) end();
    expect(await running).toMatchObject({ advanced: 3, later: 0 });
  });

  it('the advance is the screen\'s own, with the job\'s name on it: the run\'s player, the function\'s start, the step handed in', async () => {
    seed(origin('a', { uid: 'player-one' }));
    const db = env.db;
    await pass();
    expect(calls).toHaveLength(1);
    expect(Object.keys(calls[0]).sort()).toEqual(['by', 'db', 'paidIsOn', 'paidOn', 'runId', 'step', 't0', 'uid']);
    expect([calls[0].uid, calls[0].runId, calls[0].t0, calls[0].by, calls[0].paidOn, typeof calls[0].paidIsOn]).toEqual(['player-one', 'a', T0, 'job', false, 'function']);
    expect(calls[0].db).toBe(db);
    expect(calls[0].step).toBe(STEP);
  });

  it('one run that throws does not stop the others, and the log has its name and code, never its message', async () => {
    seed(origin('a', { moved: 9 * MIN }), origin('b', { moved: 5 * MIN }), origin('c', { moved: 3 * MIN }));
    outcome.a = ENDS.failed;
    const [counts, printed] = await quietly(() => pass());
    expect(counts).toEqual({ ...ZERO, open: 3, advanced: 2, failed: 1, lease: 'taken' });
    expect(calls.map((c) => c.runId)).toEqual(['a', 'b', 'c']);
    expect(printed).toEqual([['[direction-plans] job: a run could not be advanced', '{"name":"Error","code":14}']]);
  });
});

// Review KB-1. The pass cannot tell what an advance knew when it threw: its run may only wait for the day or for paid
// research, a step of it may be in flight, or its settling may have landed with only the answer lost. A try counted
// there would be a try the go's item 3 says is not spent ("spend no try").
describe('a try whose advance threw spends no try: the pass settles nothing itself', () => {
  it('an advance that throws: counted as failed, one line in the log, and the run is settled by nobody: nothing is written but the lease', async () => {
    seed(origin('a', { uid: 'player-one' }));
    outcome.a = ENDS.failed;
    clock.ms = T0 + 1_234;
    const [counts, printed] = await quietly(() => pass());
    expect(counts).toEqual({ ...ZERO, open: 1, failed: 1, lease: 'taken' });
    expect([settles, settleDbs]).toEqual([[], []]);
    expect(env.writes).toEqual([['tx.set', LEASE]]);
    expect(env.doc(pathOf('a')).run).toEqual(origin('a').run);
    expect(printed).toEqual([['[direction-plans] job: a run could not be advanced', '{"name":"Error","code":14}']]);
  });

  it('five passes whose advance throws: the run is never given up by them, and is taken again each time', async () => {
    seed(origin('a'));
    outcome.a = ENDS.failed;
    await quietly(async () => {
      for (let k = 0; k < RUN_JOB_TRIES + 1; k += 1) {
        clock.ms = T0 + k * MIN;
        expect(await pass({ t0: clock.ms })).toEqual({ ...ZERO, open: 1, failed: 1, lease: 'taken' });
      }
    });
    expect([calls.length, settles.length, jobGaveUp(env.doc(pathOf('a')).run)]).toEqual([RUN_JOB_TRIES + 1, 0, false]);
  });

  it('an advance that did not throw is settled by the advance alone, however it ended: the pass settles nothing more', async () => {
    seed(origin('a', { moved: 9 * MIN }), origin('b', { moved: 7 * MIN }), origin('c', { moved: 5 * MIN }));
    outcome.a = ENDS.idle;
    outcome.b = ENDS.busy;
    outcome.c = ENDS.waitingDay;
    expect(await pass()).toEqual({ ...ZERO, open: 3, idle: 1, busy: 1, waiting: 1, lease: 'taken' });
    expect(settles).toEqual([]);
  });
});

describe('no run is taken once five seconds of the pass have gone', () => {
  it('a slow question: the run it was asked for at 4,999 ms is taken, the one at 5,000 ms is not, and the next is not even asked about', async () => {
    seed(origin('a', { moved: 9 * MIN }), origin('b', { moved: 7 * MIN }), origin('c', { moved: 5 * MIN }));
    admit = { 'player-a': 'invited', 'player-b': 'invited', 'player-c': 'invited' };
    const arrive = { 'player-a': T0 + JOB_TAKE_BY_MS - 1, 'player-b': T0 + JOB_TAKE_BY_MS };
    const read = [];
    const counts = await pass({ noticeAcceptedOf: async (uid) => { read.push(uid); clock.ms = arrive[uid]; return true; } });
    expect(counts).toEqual({ ...ZERO, open: 3, advanced: 1, later: 2, lease: 'taken' });
    expect(calls.map((c) => c.runId)).toEqual(['a']);
    expect(read).toEqual(['player-a', 'player-b']);
    expect(asked).toEqual(['player-a', 'player-b']);
  });

  it.each([[JOB_TAKE_BY_MS - 1, 1], [JOB_TAKE_BY_MS, 0], [JOB_TAKE_BY_MS + 20_000, 0]])('a pass that reaches its runs %i ms after the function began takes %i', async (late, taken) => {
    seed(origin('a'));
    let n = 0;
    // the clock moves once the runs are read: the pass's first look at it is still in time
    const counts = await pass({ now: () => { n += 1; return n <= 2 ? T0 : T0 + late; } });
    expect(calls).toHaveLength(taken);
    expect([counts.advanced, counts.later]).toEqual([taken, 1 - taken]);
  });

  it('closing is held to the same five seconds', async () => {
    seed(origin('a', { moved: RUN_IDLE_MS }));
    let n = 0;
    const counts = await pass({ now: () => { n += 1; return n <= 2 ? T0 : T0 + JOB_TAKE_BY_MS; } });
    expect([settles.length, counts.closed, counts.later]).toEqual([0, 0, 1]);
  });

  it('a pass whose read of the open runs used up its five seconds takes no lease and writes nothing (review JA-9)', async () => {
    seed(origin('a'), origin('old', { moved: RUN_IDLE_MS }));
    let n = 0;
    // the pass's first look at the clock (the read is back) gives each run its turn; by its second the five seconds are gone
    const counts = await pass({ now: () => { n += 1; return n <= 1 ? T0 : T0 + JOB_TAKE_BY_MS; } });
    expect(counts).toEqual({ ...ZERO, open: 2, later: 2 });
    expect([env.writes, env.doc(LEASE), calls, settles, asked]).toEqual([[], undefined, [], [], []]);
  });
});

describe('the lease: 50 seconds, one pass at a time', () => {
  it('taken when there is work: one document, two times and nothing else', async () => {
    seed(origin('a'));
    await pass();
    expect(env.doc(LEASE)).toEqual({ until: iso(T0 + JOB_LEASE_MS), takenAt: NOW });
    expect(env.writes).toEqual([['tx.set', LEASE]]);
    expect(JSON.stringify(env.doc(LEASE))).not.toMatch(/player|TYPED|"a"/);
  });

  it('a pass that finds the lease held does nothing more: no question, no advance, no write; at 50 seconds it is free again', async () => {
    seed(origin('a'), origin('old', { moved: RUN_IDLE_MS }));
    await pass();
    expect([calls.length, settles.length]).toEqual([1, 1]);
    const wrote = env.writes.length;
    asked.length = 0;
    // the next function, begun 1 ms before the lease runs out
    clock.ms = T0 + JOB_LEASE_MS - 1;
    expect(await pass({ t0: clock.ms })).toEqual({ ...ZERO, open: 2, later: 2, lease: 'held' });
    expect([calls.length, settles.length, asked, env.writes.length]).toEqual([1, 1, [], wrote]);
    clock.ms = T0 + JOB_LEASE_MS;
    expect(await pass({ t0: clock.ms })).toMatchObject({ advanced: 1, closed: 1, lease: 'taken' });
    expect(env.doc(LEASE)).toEqual({ until: iso(T0 + 2 * JOB_LEASE_MS), takenAt: iso(T0 + JOB_LEASE_MS) });
  });

  it('two passes at once: one takes the lease and works, the other does nothing', async () => {
    seed(origin('a'), origin('b'));
    const [one, two] = await Promise.all([pass(), pass()]);
    expect([one.lease, two.lease].sort()).toEqual(['held', 'taken']);
    expect([one.advanced + two.advanced, one.later + two.later]).toEqual([2, 2]);
    expect(calls.map((c) => c.runId).sort()).toEqual(['a', 'b']);
  });

  it('takeJobLease: free with no document, with a time that has passed or with one that cannot be read; held until its time', async () => {
    seed();
    const take = (nowMs) => takeJobLease(env.db, { now: () => nowMs, t0: nowMs });
    expect(await take(T0)).toBe(true);
    expect([await take(T0), await take(T0 + JOB_LEASE_MS - 1)]).toEqual([false, false]);
    expect(env.doc(LEASE).takenAt).toBe(NOW);
    expect(await take(T0 + JOB_LEASE_MS)).toBe(true);
    for (const broken of [{}, { until: null }, { until: 'not a time' }, { until: 12 }]) {
      env.store.set(LEASE, broken);
      expect(await take(T0)).toBe(true);
      expect(env.doc(LEASE)).toEqual({ until: iso(T0 + JOB_LEASE_MS), takenAt: NOW });
    }
  });

  // Review JA-4: a time far ahead (a hand's edit, a machine with a wrong clock) would read as held for ever.
  it('a lease that reads further ahead than a pass could have written it is nobody\'s: held up to 50 seconds and the five minutes allowed for two clocks, taken past that', async () => {
    seed();
    expect(JOB_LEASE_AHEAD_MS).toBe(5 * MIN);
    const take = (nowMs) => takeJobLease(env.db, { now: () => nowMs, t0: nowMs });
    env.store.set(LEASE, { until: iso(T0 + JOB_LEASE_MS + JOB_LEASE_AHEAD_MS) });
    expect(await take(T0)).toBe(false);
    for (const ahead of [iso(T0 + JOB_LEASE_MS + JOB_LEASE_AHEAD_MS + 1), '9999-01-01T00:00:00.000Z', 99999, 275000]) {
      env.store.set(LEASE, { until: ahead });
      expect(await take(T0)).toBe(true);
      expect(env.doc(LEASE)).toEqual({ until: iso(T0 + JOB_LEASE_MS), takenAt: NOW });
    }
    // through a pass: the job is not stopped
    seed(origin('a'));
    env.store.set(LEASE, { until: '9999-01-01T00:00:00.000Z', takenAt: NOW });
    expect(await pass()).toMatchObject({ advanced: 1, lease: 'taken' });
  });

  // Review KB-2. Pass B reads its clock, and its lease transaction waits; pass A, whose clock runs ahead, takes the
  // lease meanwhile. B's transaction is run again (its read changed) and must judge A's lease by the clock as it reads
  // THEN, with minutes of allowance for the two clocks: judged by the time from before the wait, and with seconds of
  // allowance, A's lease read as nobody's and B worked beside A.
  it.each([
    // the reviewer's two cases
    ['7 seconds', 7_000, 3_900, 4_000],
    ['10 seconds', 10_000, 100, 200],
    // held only by the minutes of allowance
    ['four minutes', 4 * MIN, 3_900, 4_000],
    // held only by the clock as it reads after the wait: 2 seconds inside the allowance then, 2 seconds outside before
    ['4 minutes 58 seconds', 4 * MIN + 58_000, 3_900, 4_000],
  ])('the clock is read inside the transaction, each time it runs: a lease another pass wrote meanwhile, its clock %s ahead, is held', async (_title, ahead, aTook, bReads) => {
    seed();
    const theirs = { until: iso(T0 + aTook + ahead + JOB_LEASE_MS), takenAt: iso(T0 + aTook + ahead) };
    const looks = [];
    const now = () => {
      // B's first look at the clock: the lease was read (none), and A's lease lands before B's commit
      if (looks.length === 0) env.store.set(LEASE, theirs);
      looks.push(env.reads.length);
      return looks.length === 1 ? T0 : T0 + bReads;
    };
    expect(await takeJobLease(env.db, { now, t0: T0 })).toBe(false);
    // two runs of the transaction, each with its own look at the clock, each after its own read of the lease
    expect(looks).toHaveLength(2);
    expect(looks[0]).toBeGreaterThan(0);
    expect(looks[1]).toBeGreaterThan(looks[0]);
    expect(env.doc(LEASE)).toEqual(theirs);
  });

  it('through a pass: the pass hands the lease its clock, not a time it read before', async () => {
    seed(origin('a'));
    const ahead = 4 * MIN + 58_000;
    const theirs = { until: iso(T0 + 3_900 + ahead + JOB_LEASE_MS), takenAt: iso(T0 + 3_900 + ahead) };
    let n = 0;
    // the pass looks at the clock twice before the lease (the read is back; the five seconds). The third look is the
    // lease's own, inside its transaction: the other pass's lease lands just after it, the transaction is run again,
    // and its fourth look is four seconds on
    const counts = await pass({ now: () => { n += 1; if (n === 3) env.store.set(LEASE, theirs); return n <= 3 ? T0 : T0 + 4_000; } });
    expect(counts).toEqual({ ...ZERO, open: 1, later: 1, lease: 'held' });
    expect([calls, env.doc(LEASE), n]).toEqual([[], theirs, 4]);
  });

  // Review LA-3. The lease ends 50 seconds after the PASS began, whenever its transaction ran. Counted from the
  // transaction's own moment, a pass whose lease transaction waited more than ten seconds held the lease past the
  // start of the next pass, though it was itself past its five seconds and took no run.
  it.each([
    [4_000, 1],
    [11_000, 0],
    [25_000, 0],
  ])('a pass whose lease transaction waits %i ms takes %i run, and its lease still ends 50 seconds after the pass began: the next pass, 60 seconds on, is not held', async (waited, took) => {
    seed(origin('a'));
    let n = 0;
    // the pass looks at the clock twice before the lease (the read is back; the five seconds). From its third look,
    // the lease's own inside its transaction, the clock has moved on
    const counts = await pass({ now: () => { n += 1; return n <= 2 ? T0 : T0 + waited; } });
    expect(counts).toEqual({ ...ZERO, open: 1, advanced: took, later: 1 - took, lease: 'taken' });
    expect(env.doc(LEASE)).toEqual({ until: iso(T0 + JOB_LEASE_MS), takenAt: iso(T0 + waited) });
    calls.length = 0;
    clock.ms = T0 + MIN;
    expect(await pass({ t0: clock.ms })).toEqual({ ...ZERO, open: 1, advanced: 1, lease: 'taken' });
    expect(calls.map((c) => c.runId)).toEqual(['a']);
  });

  it('takeJobLease: the lease is written to end 50 seconds after the start it is handed, and stamped with the clock inside its transaction', async () => {
    seed();
    expect(await takeJobLease(env.db, { now: () => T0 + 7_000, t0: T0 })).toBe(true);
    expect(env.doc(LEASE)).toEqual({ until: iso(T0 + JOB_LEASE_MS), takenAt: iso(T0 + 7_000) });
    // it is judged by the clock, not by the start: 1 ms before its end it is held, at its end it is free
    expect(await takeJobLease(env.db, { now: () => T0 + JOB_LEASE_MS - 1, t0: T0 + 40_000 })).toBe(false);
    expect(await takeJobLease(env.db, { now: () => T0 + JOB_LEASE_MS, t0: T0 + 40_000 })).toBe(true);
    expect(env.doc(LEASE)).toEqual({ until: iso(T0 + 40_000 + JOB_LEASE_MS), takenAt: iso(T0 + JOB_LEASE_MS) });
  });
});

describe('waiting for paid research is not failing (the go\'s item 3)', () => {
  const paused = (id, moved) => origin(id, { moved, over: { wait: { code: 'paused', at: iso(T0 - 5 * MIN) } } });
  const switchReads = () => env.reads.filter(([, path]) => path === SWITCH);

  it('runs that wait for paid research: the switch is read once a pass; while it is off nothing is advanced, nothing is written and nobody is asked', async () => {
    seed(paused('a', 9 * MIN), paused('b', 7 * MIN), origin('c', { moved: 5 * MIN }));
    env.store.set(SWITCH, { paidCalls: 'stopped' });
    expect(await pass()).toEqual({ ...ZERO, open: 3, waiting: 3 });
    expect(switchReads()).toEqual([['get', SWITCH]]);
    expect(env.writes).toEqual([]);
    expect(env.doc(LEASE)).toBeUndefined();
    expect([calls, settles, asked]).toEqual([[], [], []]);
  });

  it.each([
    ['there is no switch document: paid research is running', null, 3],
    ['the switch says running', { paidCalls: 'running' }, 3],
    ['the switch says stopped', { paidCalls: 'stopped' }, 0],
    ['the switch says something else: not a yes', { paidCalls: 'maybe' }, 0],
    ['the switch document is empty: not a yes', {}, 0],
  ])('%s', async (_title, doc, advanced) => {
    seed(paused('a', 9 * MIN), paused('b', 7 * MIN), origin('c', { moved: 5 * MIN }));
    if (doc) env.store.set(SWITCH, doc);
    const counts = await pass();
    expect([counts.advanced, counts.waiting]).toEqual([advanced, 3 - advanced]);
    expect(calls).toHaveLength(advanced);
    expect(switchReads()).toHaveLength(1);
  });

  it('a switch that cannot be read is not a yes: nothing is advanced', async () => {
    seed(paused('a', 9 * MIN));
    const masked = makeMaskedDb(env.db);
    masked.fails.set('playerSpendConfig', Object.assign(new Error('14 UNAVAILABLE'), { code: 14 }));
    expect(await pass({ db: masked.db })).toEqual({ ...ZERO, open: 1, waiting: 1 });
    expect(calls).toEqual([]);
  });

  it('no run waits for paid research: the switch is not read, even when it is off (the step itself refuses, and writes the wait)', async () => {
    seed(origin('a'), origin('b', { over: { wait: { code: 'month', at: iso(T0 - 5 * MIN) } } }));
    env.store.set(SWITCH, { paidCalls: 'stopped' });
    outcome.a = ENDS.waitingPaused;
    outcome.b = ENDS.waitingPaused;
    expect(await pass()).toEqual({ ...ZERO, open: 2, waiting: 2, lease: 'taken' });
    expect(switchReads()).toEqual([]);
    expect(calls).toHaveLength(2);
    // the switch was not read, so no advance is told it is on
    expect(calls.map((c) => c.paidOn)).toEqual([false, false]);
  });

  // Review JB-1, JA-1. The step answers "paused" for the switch and for every fault of the player's ledger alike. The
  // go's item 3 spends no try "while it is off": with the switch read as ON, the wait is not the switch's.
  it('the switch read as on: every advance of the pass is told so, and a try that ends waiting for paid research all the same is a counted try, not a wait', async () => {
    seed(paused('a', 9 * MIN), origin('b', { moved: 7 * MIN }), origin('c', { moved: 5 * MIN }));
    outcome.a = ENDS.waitingPaused;
    outcome.b = ENDS.waitingPaused;
    // a wait for the day is a wait, whatever the switch says
    outcome.c = ENDS.waitingDay;
    expect(await pass()).toEqual({ ...ZERO, open: 3, idle: 2, waiting: 1, lease: 'taken' });
    expect(calls.map((c) => [c.runId, c.paidOn])).toEqual([['a', true], ['b', true], ['c', true]]);
    expect(switchReads()).toHaveLength(1);
  });

  // Review MA-1. An advance whose opening of the forms threw has to ask the switch (advance.js). It is handed the
  // PASS's reading: asked by nobody, the switch is not read; asked by all three advances, it is read once.
  it.each([
    ['there is no switch document: paid research is running', null, true],
    ['the switch says stopped', { paidCalls: 'stopped' }, false],
    ['the switch says something else: not a yes', { paidCalls: 'maybe' }, false],
  ])('an advance that has to ask is handed the pass\'s one reading of the switch (%s): not read until one asks, and read once for all three', async (_title, doc, on) => {
    seed(origin('a', { moved: 9 * MIN }), origin('b', { moved: 7 * MIN }), origin('c', { moved: 5 * MIN }));
    if (doc) env.store.set(SWITCH, doc);
    expect(await pass()).toEqual({ ...ZERO, open: 3, advanced: 3, lease: 'taken' });
    expect(switchReads()).toEqual([]);
    expect(await Promise.all(calls.map((c) => c.paidIsOn()))).toEqual([on, on, on]);
    expect(await calls[0].paidIsOn()).toBe(on);
    expect(switchReads()).toEqual([['get', SWITCH]]);
  });

  it('the pass read the switch itself (a marked run stood in it): an advance that asks gets that reading, and the switch is not read again', async () => {
    seed(paused('a', 9 * MIN), origin('b', { moved: 7 * MIN }));
    await pass();
    expect(calls.map((c) => [c.runId, c.paidOn])).toEqual([['a', true], ['b', true]]);
    expect(await calls[1].paidIsOn()).toBe(true);
    expect(switchReads()).toHaveLength(1);
  });

  it('a switch that cannot be read is not a yes for an advance that asks either', async () => {
    seed(origin('a'));
    const masked = makeMaskedDb(env.db);
    masked.fails.set('playerSpendConfig', Object.assign(new Error('14 UNAVAILABLE'), { code: 14 }));
    await pass({ db: masked.db });
    expect(await calls[0].paidIsOn()).toBe(false);
  });

  it('a run past its seven days is closed while paid research is off: closing takes no step', async () => {
    seed(paused('a', 9 * MIN), origin('old', { moved: RUN_IDLE_MS }));
    env.store.set(SWITCH, { paidCalls: 'stopped' });
    expect(await pass()).toEqual({ ...ZERO, open: 2, waiting: 1, closed: 1, lease: 'taken' });
    expect([calls.length, settles.map((s) => s.runId)]).toEqual([0, ['old']]);
  });
});

describe('the player must still be allowed in (the go\'s item 4)', () => {
  it('a player who is no longer allowed in gets no step and takes no place: the three others are advanced', async () => {
    seed(origin('gone', { moved: 9 * MIN }), origin('b', { moved: 7 * MIN }), origin('c', { moved: 5 * MIN }), origin('d', { moved: 3 * MIN }));
    admit = { 'player-gone': null };
    expect(await pass()).toEqual({ ...ZERO, open: 4, advanced: 3, notAllowed: 1, lease: 'taken' });
    expect(calls.map((c) => c.runId)).toEqual(['b', 'c', 'd']);
  });

  it.each([
    ['the form\'s switch admits them as the owner: no notice is read', 'owner', undefined, true, false],
    ['on the invited list, the notice accepted', 'invited', true, true, true],
    ['on the invited list, the notice not accepted', 'invited', false, false, true],
    ['on no list', null, true, false, false],
    ['no answer', undefined, true, false, false],
    ['a word the gate does not say', 'yes', true, false, false],
    ['the gate answers true, not a path', true, true, false, false],
  ])('%s', async (_title, path, accepted, advanced, noticeRead) => {
    seed(origin('a'));
    admit = { 'player-a': path };
    const read = [];
    const counts = await pass({ noticeAcceptedOf: async (uid) => { read.push(uid); return accepted; } });
    expect([counts.advanced, counts.notAllowed]).toEqual(advanced ? [1, 0] : [0, 1]);
    expect(calls).toHaveLength(advanced ? 1 : 0);
    expect(read).toEqual(noticeRead ? ['player-a'] : []);
  });

  it.each([
    ['the list cannot be read', { admissionOf: () => { throw new Error('no list'); } }],
    ['the notice cannot be read', { admissionOf: () => 'invited', noticeAcceptedOf: async () => { throw new Error('no notice'); } }],
    ['the notice read answers something that is not true', { admissionOf: () => 'invited', noticeAcceptedOf: async () => 'accepted' }],
  ])('%s: no answer is a no', async (_title, over) => {
    seed(origin('a'));
    expect(await pass(over)).toEqual({ ...ZERO, open: 1, notAllowed: 1, lease: 'taken' });
    expect(calls).toEqual([]);
  });

  it('the question is asked for the run\'s own player, just before that run\'s advance', async () => {
    seed(origin('a', { moved: 9 * MIN, uid: 'player-one' }), origin('b', { moved: 5 * MIN, uid: 'player-two' }));
    const order = [];
    state.advance = async (args) => { order.push(`advance ${args.runId} for ${args.uid}`); return ENDS.advanced(env.doc(pathOf(args.runId))); };
    await pass({ admissionOf: (uid) => { order.push(`ask ${uid}`); return 'owner'; } });
    expect(order).toEqual(['ask player-one', 'advance a for player-one', 'ask player-two', 'advance b for player-two']);
  });
});

describe('a run is closed at seven days', () => {
  it('closed by the run\'s own settling, with the job\'s name; not advanced; its player is not asked, allowed in or not', async () => {
    seed(origin('old', { moved: RUN_IDLE_MS, uid: 'player-gone' }));
    admit = { 'player-gone': null };
    const db = env.db;
    expect(await pass()).toEqual({ ...ZERO, open: 1, closed: 1, lease: 'taken' });
    expect(settles).toEqual([{ uid: 'player-gone', runId: 'old', nowIso: NOW, nowMs: T0, by: 'job' }]);
    expect([calls, asked]).toEqual([[], []]);
    // the settling was handed the pass's own database (the double keeps what it was handed)
    expect(settleDbs).toHaveLength(1);
    expect(settleDbs[0]).toBe(db);
  });

  it('1 ms before its seven days it is advanced, not closed', async () => {
    seed(origin('a', { moved: RUN_IDLE_MS - 1 }));
    expect(await pass()).toMatchObject({ advanced: 1, closed: 0 });
    expect(settles).toEqual([]);
  });

  it('three are closed a pass; the rest wait, and so do the advances over three', async () => {
    seed(...['a', 'b', 'c', 'd', 'e'].map((id) => origin(id, { moved: RUN_IDLE_MS + MIN })), ...['p', 'q', 'r', 's'].map((id) => origin(id)));
    expect(await pass()).toEqual({ ...ZERO, open: 9, closed: 3, advanced: 3, later: 3, lease: 'taken' });
    expect([settles.length, calls.length]).toEqual([3, 3]);
  });

  it('closing goes round as advancing does: three runs that cannot be closed do not keep a fourth from being closed', async () => {
    seed(...['x1', 'x2', 'x3', 'z'].map((id) => origin(id, { moved: RUN_IDLE_MS + MIN })));
    state.settle = async (db, args) => {
      if (args.runId !== 'z') throw Object.assign(new Error('cannot'), { code: 10 });
      const o = env.doc(pathOf(args.runId));
      return { origin: { ...o, run: { ...o.run, open: false } }, siblings: [] };
    };
    const closed = [];
    await quietly(async () => {
      for (let k = 0; k < 5; k += 1) {
        clock.ms = T0 + k * MIN;
        closed.push((await pass({ t0: clock.ms })).closed);
      }
    });
    expect(closed).toEqual([0, 1, 1, 1, 0]);
  });

  it('a settling that leaves the run open, and one that throws: counted as such, and the log has no message', async () => {
    seed(origin('a', { moved: RUN_IDLE_MS }), origin('b', { moved: RUN_IDLE_MS }));
    state.settle = async (db, args) => {
      if (args.runId === 'b') throw Object.assign(new Error('player-b TYPED-WORDS-b'), { code: 10 });
      const o = env.doc(pathOf(args.runId));
      return { origin: o, siblings: [] };
    };
    const [counts, printed] = await quietly(() => pass());
    expect(counts).toEqual({ ...ZERO, open: 2, idle: 1, failed: 1, lease: 'taken' });
    expect(printed).toEqual([['[direction-plans] job: a run could not be closed', '{"name":"Error","code":10}']]);
  });
});

describe('one count line a pass (the go\'s item 5)', () => {
  it.each([
    ['the job moved it', 'advanced', 'advanced'],
    ['a step of it was in flight', 'busy', 'busy'],
    ['nothing was taken, and the run was closed meanwhile by another request (review LA-9)', 'busyClosed', 'closed'],
    ['the advance found it over and closed it', 'closed', 'closed'],
    ['the advance ended waiting for the day, written now', 'waitingDay', 'waiting'],
    ['the advance ended waiting for paid research, written now', 'waitingPaused', 'waiting'],
    ['the advance ended waiting for the month\'s room: a try that moved nothing', 'waitingMonth', 'idle'],
    ['the advance moved nothing', 'idle', 'idle'],
  ])('%s: counted as %s', async (_title, end, count) => {
    seed(origin('a'));
    outcome.a = ENDS[end];
    expect(await pass()).toEqual({ ...ZERO, open: 1, [count === 'advanced' ? 'advanced' : count]: 1, lease: 'taken' });
  });

  it('a move that is not this pass\'s own is not counted as one: a screen\'s, or one from before the function began', async () => {
    seed(origin('a', { moved: 9 * MIN }), origin('b', { moved: 5 * MIN }), origin('c', { moved: 3 * MIN }));
    outcome.a = (o) => settledAs(o, { movedAt: iso(T0 + 1_000), movedBy: 'screen' });
    outcome.b = (o) => settledAs(o, { movedAt: iso(T0 - 1), movedBy: 'job' });
    outcome.c = (o) => settledAs(o, { wait: { code: 'day', at: iso(T0 - 1) } }); // a wait written before this pass
    expect(await pass()).toEqual({ ...ZERO, open: 3, idle: 3, lease: 'taken' });
  });

  it('every open run lands in exactly one count, so the counts add up to the runs open', async () => {
    seed(
      origin('moved', { moved: 9 * MIN }), origin('busy', { moved: 8 * MIN }), origin('threw', { moved: 7 * MIN }),
      origin('over', { moved: 6 * MIN }), origin('gone', { moved: 20 * MIN }),
      origin('fresh', { moved: 1_000 }), origin('gaveup', { over: { jobTries: RUN_JOB_TRIES } }),
      origin('day', { over: { wait: { code: 'day', at: iso(T0 - MIN) } } }), origin('week', { moved: RUN_IDLE_MS }),
    );
    admit = { 'player-gone': null };
    outcome.busy = ENDS.busy;
    outcome.threw = ENDS.failed;
    const [counts] = await quietly(() => pass());
    expect(counts).toEqual({ open: 9, advanced: 1, busy: 1, waiting: 1, closed: 1, gaveUp: 1, fresh: 1, idle: 0, notAllowed: 1, later: 1, failed: 1, lease: 'taken', full: false });
    expect(JOB_COUNTS.reduce((n, k) => n + counts[k], 0)).toBe(counts.open);
  });

  it('the line: the words to search the log for, then the counts; no player id, no run id, nothing a player typed', async () => {
    seed(origin('run-SECRET-1', { uid: 'player-SECRET-1' }), origin('run-SECRET-2', { uid: 'player-SECRET-2', moved: 1_000 }));
    outcome['run-SECRET-1'] = ENDS.failed;
    const [counts, printed] = await quietly(() => pass());
    const line = jobLogLineOf(counts);
    expect(line).toBe(`[direction-plans] job ${JSON.stringify(counts)}`);
    expect(line).toBe('[direction-plans] job {"open":2,"advanced":0,"busy":0,"waiting":0,"closed":0,"gaveUp":0,"fresh":1,"idle":0,"notAllowed":0,"later":0,"failed":1,"lease":"taken","full":false}');
    for (const text of [line, JSON.stringify(counts), JSON.stringify(printed)]) expect(text).not.toMatch(/SECRET|TYPED|player-|run-/);
    // every value is a count, the lease's word or the cap's yes or no: nothing free to hold a word
    for (const [key, value] of Object.entries(counts)) {
      if (key === 'lease') expect(['none', 'taken', 'held']).toContain(value);
      else if (key === 'full') expect(typeof value).toBe('boolean');
      else expect(Number.isInteger(value)).toBe(true);
    }
  });
});

describe('the step the job hands an advance (jobStepOf)', () => {
  it('the route\'s own form step, answering into a held response: its status and its body, as the route\'s advance holds them', async () => {
    const seen = [];
    const formStep = async (body, res, ctx) => { seen.push([body, ctx]); res.setHeader('Retry-After', '5').status(429).json({ error: 'step_limit' }); };
    const step = jobStepOf(formStep);
    const body = { sessionId: 's', stepId: 'x' };
    const ctx = { db: {}, uid: 'u' };
    expect(await step(body, ctx)).toEqual({ status: 429, body: { error: 'step_limit' } });
    expect(seen).toEqual([[body, ctx]]);
    expect(seen[0][0]).toBe(body);
    expect(seen[0][1]).toBe(ctx);
  });

  it('a step that answers without a status is a 200; one that answers nothing has no body; one that throws, throws', async () => {
    expect(await jobStepOf(async (b, res) => { res.json({ ok: true }); })({}, {})).toEqual({ status: 200, body: { ok: true } });
    expect(await jobStepOf(async () => {})({}, {})).toEqual({ status: 200, body: null });
    await expect(jobStepOf(async () => { throw new Error('the step threw'); })({}, {})).rejects.toThrow('the step threw');
  });

  // Review JD-2. Three runs' steps are in flight together in one pass: one run's refusal must never be read as another's.
  it('two steps side by side keep their own answers, whichever ends first', async () => {
    const end = {};
    const formStep = (body, res) => new Promise((resolve) => {
      end[body.sessionId] = (status, error) => { res.status(status).json({ error }); resolve(); };
    });
    const step = jobStepOf(formStep);
    const one = step({ sessionId: 'one' }, {});
    const two = step({ sessionId: 'two' }, {});
    end.two(503, 'research_paused');
    end.one(429, 'month_limit');
    expect(await Promise.all([one, two])).toEqual([{ status: 429, body: { error: 'month_limit' } }, { status: 503, body: { error: 'research_paused' } }]);
  });
});
