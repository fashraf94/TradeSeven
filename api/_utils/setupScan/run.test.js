// api/_utils/setupScan/run.test.js
//
// Beta task 5.2, session 3 — THE NIGHTLY RUN, on the real store, the real plan and the nightly prices' real readers, over
// an in-memory database (__fixtures__/scanDb.js) holding a small made-up world (__fixtures__/scanWorld.js). Here: twice is
// once; a run killed at any write is completed by the next, byte for byte; a night is never begun before the one before it
// is finished; the time; a night in parts; the families. What the plan is handed, the waiting and the refusals: run.held.test.js.

import { describe, it, expect, vi } from 'vitest';
import { FAMILIES } from './families.js';
import { planNight } from './night.js';
import { NIGHT_RESERVE_MS, RUN_BUDGET_MS, STOCKS_AT_ONCE, WRITE_BATCH, runSetupScan } from './run.js';
import { storeOf } from './store.js';
import { makeScanDb } from './__fixtures__/scanDb.js';
import { finishedWrites, killAt, MINE, reveal, run, stored, worldTo } from './__fixtures__/scanRun.js';
import { keptThrough, morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

// Its longest rows replay dozens of nights (the calendar is slow to ask).
vi.setConfig({ testTimeout: 60_000 });

describe('twice is once', () => {
  it('a second run right after reads the series and nothing else, and writes nothing', async () => {
    const db = worldTo(NIGHTS[2]);
    const first = await run(db, morningAfter(NIGHTS[2]));
    expect(first.tf1).toEqual({ family: 'tf1', status: 'up_to_date', finished: NIGHTS.slice(0, 3), next: null });
    const [before, writes, reads] = [stored(db), db.log.writes, db.log.reads];
    const second = await run(db, new Date(morningAfter(NIGHTS[2]).getTime() + 3_600_000));
    expect(second).toEqual({ answer: { ok: true, target: NIGHTS[2], families: [{ family: 'tf1', status: 'up_to_date', finished: [], next: null }], tookMs: 0 }, reports: [], tf1: { family: 'tf1', status: 'up_to_date', finished: [], next: null } });
    expect([stored(db), db.log.writes - writes, db.log.reads - reads]).toEqual([before, 0, 1]);
  });
  it('a night computed again from what is held (its finish lost, all its writes held) makes no row, case, fill check or ending again', async () => {
    const clean = worldTo(NIGHTS[2]);
    await run(clean, morningAfter(NIGHTS[2]));
    const db = worldTo(NIGHTS[2]);
    db.hooks.beforeWrite = (path) => { if (path === `setupScanNights/${NIGHTS[2]}_tf1`) throw new Error('lost'); };
    expect((await run(db, morningAfter(NIGHTS[2]))).tf1).toMatchObject({ status: 'failed', night: NIGHTS[2], step: 'finish' });
    db.hooks.beforeWrite = null;
    db.log.order.length = 0;
    expect((await run(db, morningAfter(NIGHTS[2]))).tf1.finished).toEqual([NIGHTS[2]]);
    expect(db.log.order.filter((l) => !/^(read|query)/.test(l))).toEqual([`set setupScanNights/${NIGHTS[2]}_tf1`, 'set setupScanState/tf1']);
    expect(stored(db)).toBe(stored(clean));
  });
});

describe('a run that is killed', () => {
  const LAST = NIGHTS[3]; // four nights: rows, cases, fill checks, a stop and a broken case
  const FEW = ['AAPL', 'JPM', 'NVDA', 'ORCL'];
  it('killed at every write in turn: the next run completes it, byte for byte what one clean run writes, writing only what is missing', async () => {
    const at = morningAfter(LAST);
    let before = {}; // what the job had stored when the night before was finished
    const kinds = {};
    const steps = new Set();
    for (const night of NIGHTS.slice(0, 4)) {
      const world = { ...keptThrough(night), ...before };
      const clean = makeScanDb(world);
      expect((await run(clean, at, { stocks: FEW })).tf1.finished).toEqual([night]);
      const [want, writes] = [stored(clean), finishedWrites(clean, night)];
      for (const l of clean.log.order.filter((x) => !/^(read|query)/.test(x)).slice(0, writes)) kinds[l.replace(/\/.*/, '')] = (kinds[l.replace(/\/.*/, '')] ?? 0) + 1;
      for (let k = 0; k < writes; k += 1) {
        const db = makeScanDb(world);
        killAt(db, k);
        const died = await run(db, at, { stocks: FEW });
        expect([died.answer.ok, died.tf1.status, died.tf1.night, died.tf1.code]).toEqual([false, 'failed', night, 14]);
        steps.add(died.tf1.step);
        db.hooks.beforeWrite = null;
        const next = await run(db, at, { stocks: FEW });
        expect([k, next.tf1.finished, next.reports]).toEqual([k, [night], []]);
        expect(stored(db)).toBe(want);
        expect(finishedWrites(db, night)).toBe(writes); // both runs together: nothing twice
      }
      before = Object.fromEntries(MINE.flatMap((c) => Object.entries(clean.all(c)).map(([id, d]) => [`${c}/${id}`, d])));
    }
    // every kind of write there is, each killed at each of its places
    expect(kinds).toEqual({ 'create setupScanRows': 16, 'create setupScanCases': 4, 'update setupScanCases': 5, 'set setupScanNights': 4, 'set setupScanState': 4 });
    expect([...steps].sort()).toEqual(['finish', 'write']);
  });
  it('one write of a batch lost and the rest held (they are made at once): the next run writes that one', async () => {
    const clean = worldTo(LAST);
    await run(clean, morningAfter(LAST), { stocks: FEW });
    for (const lost of [`setupScanRows/${S}_AAPL_tf1`, `setupScanCases/${S}_NVDA_tf1`, `setupScanCases/${S}_ORCL_tf1`]) {
      for (const times of [1, 2]) { // a case's second write is its fill check
        const db = worldTo(LAST);
        let seen = 0;
        db.hooks.beforeWrite = (path) => { if (path === lost) { seen += 1; if (seen === times) throw new Error('lost'); } };
        await run(db, morningAfter(LAST), { stocks: FEW });
        db.hooks.beforeWrite = null;
        await run(db, morningAfter(LAST), { stocks: FEW });
        expect([lost, times, stored(db) === stored(clean)]).toEqual([lost, times, true]);
      }
    }
  });
  it('finished on a later morning: what was kept stands, and what is added says when it was made; nothing else differs', async () => {
    const [mon, tue] = [worldTo(S), worldTo(S)];
    await run(mon, morningAfter(S));
    killAt(tue, 3); // the first part's two rows and its one case, of six rows
    await run(tue, morningAfter(S));
    const kept = Object.keys(tue.all('setupScanRows'));
    expect([kept, Object.keys(tue.all('setupScanCases'))]).toEqual([[`${S}_AAPL_tf1`, `${S}_JPM_tf1`], [`${S}_AAPL_tf1`]]);
    tue.hooks.beforeWrite = null;
    await run(tue, morningAfter(S, 2));
    const [a, b] = [mon.all('setupScanRows'), tue.all('setupScanRows')];
    const ids = Object.keys(a);
    expect(Object.keys(b)).toEqual(ids);
    expect(kept.map((id) => b[id])).toEqual(kept.map((id) => a[id]));
    const late = (r) => ({ ...r, computedAt: morningAfter(S, 2).toISOString(), reconstruction: true, reserved: { ...r.reserved, reportInHoldWhy: 'unknown_for_past_nights' } });
    const added = ids.filter((id) => !kept.includes(id));
    expect(added.map((id) => b[id])).toEqual(added.map((id) => late(a[id])));
    // a case takes its row's time and mark, so a case made late from a row kept on time is on time
    const [c, d] = [mon.all('setupScanCases'), tue.all('setupScanCases')];
    for (const s of ['AAPL', 'JPM']) expect(d[`${S}_${s}_tf1`]).toEqual(c[`${S}_${s}_tf1`]);
    expect(d[`${S}_ORCL_tf1`]).toEqual({ ...c[`${S}_ORCL_tf1`], createdAt: morningAfter(S, 2).toISOString(), reconstruction: true, earnings: { ...c[`${S}_ORCL_tf1`].earnings, scheduled_why: 'unknown_for_past_nights' } });
    expect([mon.peek(`setupScanNights/${S}_tf1`).reconstruction, tue.peek(`setupScanNights/${S}_tf1`).reconstruction]).toEqual([false, true]);
  });
});

describe('the nights in order', () => {
  /** The nights of what was written, each with the order's place of its first write and of its finish. */
  const spans = (db) => {
    const out = {};
    db.log.order.forEach((line, i) => {
      const made = /^create setupScan(?:Rows|Cases)\/(\d{4}-\d{2}-\d{2})_/.exec(line)?.[1];
      const done = /^set setupScanNights\/(\d{4}-\d{2}-\d{2})_/.exec(line)?.[1];
      if (made) out[made] = { first: i, ...out[made], last: i };
      if (done) out[done] = { ...out[done], finish: i };
    });
    return Object.entries(out);
  };
  it('in one catch-up run and across two, a night\'s first write comes after the finish of the night before it', async () => {
    const db = worldTo(NIGHTS[4]);
    killAt(db, 20);
    await run(db, morningAfter(NIGHTS[4]));
    db.hooks.beforeWrite = null;
    await run(db, morningAfter(NIGHTS[4]));
    const seen = spans(db);
    expect(seen.map(([night]) => night)).toEqual(NIGHTS.slice(0, 5));
    seen.forEach(([, s], i) => { expect(s.last).toBeLessThan(s.finish); if (i > 0) expect(s.first).toBeGreaterThan(seen[i - 1][1].finish); });
  });
  it('fourteen nights caught up in one run are what fourteen runs write, each seeing only what was kept by its morning (a split that comes later included)', async () => {
    const at = morningAfter(NIGHTS.at(-1)); // one clock for both, so only what each run could see differs
    const once = worldTo(NIGHTS.at(-1));
    await run(once, at);
    const nightly = worldTo(NIGHTS[0]);
    for (const night of NIGHTS) {
      reveal(nightly, night);
      const r = await run(nightly, at);
      expect(r.tf1).toMatchObject({ finished: [night], status: night === NIGHTS.at(-1) ? 'up_to_date' : 'waiting' });
    }
    expect(stored(nightly)).toBe(stored(once));
    const cases = Object.values(once.all('setupScanCases'));
    expect(new Set(cases.filter((c) => c.ending).map((c) => c.ending.kind))).toEqual(new Set(['stop', 'time_limit', 'broken']));
    expect(Object.keys(once.all('setupScanRows'))).toHaveLength(14 * STOCKS.length);
  });
  it('the floor: nothing is written before 21 Dec 2026, however much is kept, and an evening run does not count the day it is on', async () => {
    const db = worldTo(NIGHTS[1]);
    const { answer, tf1 } = await run(db, morningAfter(NIGHTS[1]));
    expect([FAMILIES[0].firstNight, tf1.finished, db.peek('setupScanState/tf1').floor]).toEqual([S, [S, NIGHTS[1]], S]);
    expect(answer.target).toBe(NIGHTS[1]);
    const before = worldTo('2026-12-18');
    expect((await run(before, morningAfter('2026-12-18'))).tf1).toEqual({ family: 'tf1', status: 'up_to_date', finished: [], next: null });
    expect((await run(before, new Date('2026-12-21T22:00:00.000Z'))).answer.target).toBe('2026-12-18');
    expect([before.log.writes, before.log.reads]).toEqual([0, 2]);
  });
  it('a night computed on its first scheduled morning is live; any later day it is a later reconstruction, before a holiday too', async () => {
    const marks = async (last, at) => { const db = worldTo(last); await run(db, at); return Object.values(db.all('setupScanNights')).map((n) => n.reconstruction); };
    expect(await marks(S, morningAfter(S))).toEqual([false]);
    expect(await marks(NIGHTS[1], morningAfter(NIGHTS[1]))).toEqual([true, false]);
    expect(await marks(NIGHTS[3], morningAfter(NIGHTS[3]))).toEqual([true, true, true, false]); // Christmas Eve, computed on Christmas Day
    expect(await marks(NIGHTS[3], morningAfter(NIGHTS[3], 2))).toEqual([true, true, true, true]);
  });
});

describe('the time', () => {
  /** A clock the plan moves: each night's plan takes `ms`, all its stocks in one part. */
  const timed = (ms) => { let t = 0; return { stocksAtOnce: STOCKS.length, clockMs: () => t, families: [{ ...FAMILIES[0], plan: (a) => { if (a.stocks.length > 0) t += ms; return planNight(a); } }] }; };
  it('it stops cleanly before a night it has no time for, and the next run goes on from there', async () => {
    const db = worldTo(NIGHTS[5]);
    const { tf1, answer } = await run(db, morningAfter(NIGHTS[5]), timed(40_000));
    // 250 s in all: nights end at 40, 80, 120 and 160; at 160, 90 are left, just enough; at 200, 50 are not
    expect([answer.ok, tf1]).toEqual([true, { family: 'tf1', status: 'out_of_time', finished: NIGHTS.slice(0, 5), next: NIGHTS[5] }]);
    expect(Object.keys(db.all('setupScanRows')).some((id) => id.startsWith(NIGHTS[5]))).toBe(false);
    expect((await run(db, morningAfter(NIGHTS[5]))).tf1.finished).toEqual([NIGHTS[5]]);
    expect([RUN_BUDGET_MS, NIGHT_RESERVE_MS]).toEqual([250_000, 90_000]);
  });
  it('a slow machine: a night that took long leaves more room for the next', async () => {
    const db = worldTo(NIGHTS[5]);
    const { tf1, reports } = await run(db, morningAfter(NIGHTS[5]), timed(100_000));
    // after two nights 50 s are left; after one, 150 s, more than 1.25 × 100
    expect([tf1.finished, tf1.next, reports]).toEqual([NIGHTS.slice(0, 2), NIGHTS[2], []]); // it did what it had time for: no error
    const slower = await run(worldTo(NIGHTS[5]), morningAfter(NIGHTS[5]), timed(120_000));
    expect(slower.tf1.finished).toEqual([S]); // 130 left, under 1.25 × 120
  });
  it('out of time between two batches: what is written stands, and the next run writes the rest', async () => {
    const symbols = Array.from({ length: 2 * WRITE_BATCH + 50 }, (_, i) => `S${String(i).padStart(4, '0')}`);
    const rows = symbols.map((symbol) => ({ id: `2026-12-21_${symbol}_zz`, session: S, symbol, answer: 'nothing_yet', reconstruction: false }));
    // a family that is nothing but a list of rows: the job writes what is planned, whatever it is
    const family = { ...FAMILIES[0], family: 'zz', plan: ({ stocks, held }) => ({ waitingFor: [], waitingForFacts: false, rows: rows.filter((r) => stocks.some((s) => s.symbol === r.symbol) && !held.rows.has(r.id)), cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] }) };
    const db = worldTo(S);
    let t = 0;
    const store = storeOf(db, { stocks: symbols });
    const batches = [];
    const slow = { ...store, createRows: async (part) => { batches.push(part.length); t += 130_000; return store.createRows(part); } };
    const reports = [];
    const args = { store: slow, now: () => morningAfter(S), clockMs: () => t, handlerStartMs: 0, report: (...a) => reports.push(a), families: [family], stocksAtOnce: symbols.length };
    const first = await runSetupScan(args);
    expect([first.families[0].status, batches, Object.keys(db.all('setupScanRows')).length, db.peek('setupScanState/zz')]).toEqual(['out_of_time', [WRITE_BATCH, WRITE_BATCH], 2 * WRITE_BATCH, undefined]);
    batches.length = 0;
    t = 0;
    const second = await runSetupScan(args);
    expect([second.families[0].finished, batches, db.peek(`setupScanNights/${S}_zz`).rows.total, reports]).toEqual([[S], [50], rows.length, [['night left unfinished', { family: 'zz', night: S, why: 'out_of_time' }]]]);
  });
});

describe('a night in parts', () => {
  it('planned a few stocks at a time, a night is the same night, whatever the size of a part: every row, case, fill check, ending and count', async () => {
    const whole = worldTo(NIGHTS[4]);
    await run(whole, morningAfter(NIGHTS[4]), { stocksAtOnce: STOCKS_AT_ONCE });
    for (const stocksAtOnce of [1, 4]) {
      const calls = [];
      const db = worldTo(NIGHTS[4]);
      await run(db, morningAfter(NIGHTS[4]), { stocksAtOnce, families: [{ ...FAMILIES[0], plan: (a) => { calls.push(a.stocks.length); return planNight(a); } }] });
      expect(stored(db) === stored(whole)).toBe(true);
      // each night: is it waiting, its parts, and what is held for a stock not handed in
      expect(calls.slice(0, stocksAtOnce === 1 ? 8 : 4)).toEqual(stocksAtOnce === 1 ? [0, 1, 1, 1, 1, 1, 1, 0] : [0, 4, 2, 0]);
    }
    expect(STOCKS_AT_ONCE).toBe(200);
  });
  it('a night too long for one run: each run keeps the parts it had time for, and the runs after it finish the night; no row that is held is planned again', async () => {
    const db = worldTo(S);
    const rowsMade = [];
    const morning = async () => {
      let t = 0;
      const planned = [];
      const { tf1 } = await run(db, morningAfter(S), { stocksAtOnce: 1, clockMs: () => t, families: [{ ...FAMILIES[0], plan: (a) => { const p = planNight(a); t += 110_000 * p.rows.length; planned.push(...p.rows.map((r) => r.symbol)); return p; } }] });
      rowsMade.push(planned);
      return [tf1.status, tf1.finished];
    };
    expect([await morning(), await morning(), db.peek('setupScanState/tf1')]).toEqual([['out_of_time', []], ['out_of_time', []], undefined]);
    // 110 s a stock: two are planned and kept, the third is planned past the 250 s and left; the next run begins with it
    expect(await morning()).toEqual(['up_to_date', [S]]);
    const once = worldTo(S);
    await run(once, morningAfter(S));
    const but = (d) => stored(d).replace(/"took":\{[^}]*\}/, '');
    expect(but(db) === but(once)).toBe(true);
    expect([rowsMade.flat().filter((s, i, a) => a.indexOf(s) === i), rowsMade.map((l) => l.length)]).toEqual([[...STOCKS], [3, 3, 2]]);
  });
});

describe('the time taken', () => {
  it('reading, planning and writing apart; the bars, read once a run, are the first night\'s', async () => {
    const db = worldTo(NIGHTS[1]);
    let t = 0;
    const store = storeOf(db, { stocks: STOCKS });
    const slow = Object.fromEntries(Object.entries({ readHistories: 1000, readFacts: 200, createRows: 30, addFillChecks: 5 }).map(([name, ms]) => [name, (...args) => { t += ms; return store[name](...args); }]));
    await run(db, morningAfter(NIGHTS[1]), { store: { ...store, ...slow }, clockMs: () => t, families: [{ ...FAMILIES[0], plan: (a) => { if (a.stocks.length > 0) t += 7; return planNight(a); } }] });
    const [first, second] = [S, NIGHTS[1]].map((n) => db.peek(`setupScanNights/${n}_tf1`).took);
    expect(first).toEqual({ readMs: 1200, planMs: 21, writeMs: 90 }); // three parts
    expect([second.readMs, second.planMs, second.writeMs > 90]).toEqual([200, 21, true]);
  });
});

describe('the clock between the parts', () => {
  it('no part is planned once the time is up, however the time went', async () => {
    const db = worldTo(S);
    let t = 0;
    const parts = [];
    const store = storeOf(db, { stocks: STOCKS });
    // the cases are a part's last writes that night, so nothing but the look between the parts sees that the time is up
    const slow = { ...store, createCases: async (cases) => { t += 130_000; return store.createCases(cases); } };
    const { tf1 } = await run(db, morningAfter(S), { store: slow, clockMs: () => t, families: [{ ...FAMILIES[0], plan: (a) => { if (a.stocks.length > 0) parts.push(a.stocks.map((s) => s.symbol)); return planNight(a); } }] });
    expect([tf1.status, parts]).toEqual(['out_of_time', [STOCKS.slice(0, 2), STOCKS.slice(2, 4)]]);
  });
});

describe('families', () => {
  it('a second family is one more entry: its own series and floor beside the first, its rows and cases never mixed', async () => {
    const alone = worldTo(NIGHTS[2]);
    await run(alone, morningAfter(NIGHTS[2]));
    const db = worldTo(NIGHTS[2]);
    const as = (x) => ({ ...x, id: x.id.replace(/_tf1$/, '_zz') });
    /** tf1's own plan under another name, from a later floor: what a family of another rule would store. */
    const mine = (held) => ({ rows: new Map([...held.rows].map(([id, r]) => [id.replace(/_zz$/, '_tf1'), { ...r, id: r.id.replace(/_zz$/, '_tf1') }])), cases: new Map([...held.cases].map(([id, c]) => [id.replace(/_zz$/, '_tf1'), { ...c, id: c.id.replace(/_zz$/, '_tf1') }])) });
    const zz = { ...FAMILIES[0], family: 'zz', firstNight: NIGHTS[1], plan: (a) => { const p = planNight({ ...a, held: mine(a.held) }); return { ...p, rows: p.rows.map(as), cases: p.cases.map(as), fillChecks: p.fillChecks.map(as), endings: p.endings.map(as) }; } };
    const { answer } = await run(db, morningAfter(NIGHTS[2]), { families: [FAMILIES[0], zz] });
    expect(answer.families).toEqual([{ family: 'tf1', status: 'up_to_date', finished: NIGHTS.slice(0, 3), next: null }, { family: 'zz', status: 'up_to_date', finished: NIGHTS.slice(1, 3), next: null }]);
    const only = (all, suffix) => Object.fromEntries(Object.entries(all).filter(([id]) => id.endsWith(suffix)));
    for (const c of ['setupScanRows', 'setupScanCases', 'setupScanNights']) expect(only(db.all(c), '_tf1')).toEqual(alone.all(c));
    expect([Object.keys(only(db.all('setupScanRows'), '_zz')).length, db.peek('setupScanState/zz').floor, db.peek('setupScanState/tf1').floor]).toEqual([12, NIGHTS[1], S]);
  });
  it('a family the run had no time to begin is said, however many nights another finished: it may be so every morning', async () => {
    const db = worldTo(NIGHTS[1]);
    let t = 0;
    const slow = { ...FAMILIES[0], plan: (a) => { t += a.stocks.length > 0 ? 30_000 : 0; return planNight(a); } }; // three parts a night
    const { answer, reports } = await run(db, morningAfter(NIGHTS[1]), { clockMs: () => t, families: [slow, { ...FAMILIES[0], family: 'zz' }] });
    expect(answer.families).toEqual([{ family: 'tf1', status: 'up_to_date', finished: NIGHTS.slice(0, 2), next: null }, { family: 'zz', status: 'out_of_time', finished: [], next: S }]);
    expect(reports).toEqual([['night left unfinished', { family: 'zz', night: S, why: 'out_of_time' }]]);
  });
  it('one family failing stops only itself, and the run says so', async () => {
    const db = worldTo(S);
    const broken = { ...FAMILIES[0], family: 'zz', plan: () => { throw Object.assign(new RangeError('a secret'), { code: 'a secret' }); } };
    const { answer, reports } = await run(db, morningAfter(S), { families: [broken, FAMILIES[0]] });
    expect(answer).toMatchObject({ ok: false, families: [{ family: 'zz', status: 'failed', night: S, step: 'wait', name: 'RangeError', code: null }, { family: 'tf1', status: 'up_to_date', finished: [S] }] });
    expect(reports).toEqual([['night failed', { family: 'zz', night: S, step: 'wait', name: 'RangeError', code: null }]]);
    expect(JSON.stringify([answer, reports])).not.toContain('secret');
  });
});
