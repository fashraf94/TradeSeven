// api/_utils/planWakes/store.moves.test.js
//
// THE STORE, FOR THE PRICE-MOVE WAKE (rule version plan-wake/2; the founder's rulings of 22 Dec 2026 and the go of 23 Dec).
// Two things, on the store's in-memory double (__fixtures__/wakeDb.js):
//   1. THE READ, COUNTED (the go, decision A): readMoveFacts makes ONE batched read by id, of the followed stocks plus the
//      market's fund, through the field mask of what the wake uses, and names nothing dated after the night.
//   2. RULING 10'S REPAIR in applyPlanWrites: two runs of one night that disagree about the dates read on a wake that only
//      has its dates added, when the plan's writes also hold a wake the other run already made (case 1) or opened (case
//      2). Both runs' dates are kept; neither run is refused; a stored date is never removed or changed; and it holds
//      whichever run writes first. When the two runs also list DIFFERENT wakes, a plan's list is still written whole or
//      not at all, as task 3.1 built it: the known limit, pinned here (the review of this build, MV-1).

import { describe, it, expect } from 'vitest';
import { readMoveFacts, applyPlanWrites, recordNight, READ_BY_ID_MAX } from './store.js';
import { MOVE_FACT_FIELDS_READ } from './moves.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';
import { stockDoc, quietDoc, marketDoc } from './__fixtures__/moveFacts.js';

const NIGHT = '2026-12-15';
const id = (c) => c.repeat(64);

describe('the price-move wake\'s one read, counted', () => {
  /** A stored document as the nightly prices keep it: more facts than the wake reads. */
  const whole = (doc) => ({
    ...doc, kind: 'stock', list: { version: 'x' }, windows: { unusualMove: 122 }, complete: true, short: [],
    facts: { ...doc.facts, unusualMove: { ...doc.facts.unusualMove, priorMoves: Array.from({ length: 120 }, (_, i) => (i % 2 ? 0.004 : -0.003)) }, swing: { ok: true, value: 0.02 }, dollarVolume: { ok: true, value: 5e8 } },
  });
  const seedOf = (...docs) => Object.fromEntries(docs.map((d) => [`dailyRiskFacts/${d.session}_${d.symbol}`, whole(d)]));
  const world = () => makeWakeDb({
    ...seedOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })),
    // other nights, and a later one: never named
    ...seedOf(stockDoc({ night: '2026-12-14', symbol: 'AAA' }), stockDoc({ night: '2026-12-16', symbol: 'AAA' }), stockDoc({ night: '2026-12-16', symbol: 'CCC' })),
  });

  it('followed stocks plus one, in one batched read by id, through the mask, and nothing dated after the night', async () => {
    const db = world();
    const got = await readMoveFacts(db, NIGHT, ['AAA', 'BBB', 'CCC']);
    // ONE read, of 3 + 1 documents: the stocks and the market's fund
    expect(db.log.getAlls).toHaveLength(1);
    expect(db.log.getAlls[0].paths).toEqual([`dailyRiskFacts/${NIGHT}_AAA`, `dailyRiskFacts/${NIGHT}_BBB`, `dailyRiskFacts/${NIGHT}_CCC`, `dailyRiskFacts/${NIGHT}_SPY`]);
    expect(db.log.getAlls[0].paths).toHaveLength(3 + 1);
    expect(db.log.getAlls[0].fieldMask).toEqual([...MOVE_FACT_FIELDS_READ]);
    // no query, no other collection, no write
    expect(db.log.queries).toEqual([]);
    expect(db.log.commits).toEqual([]);
    for (const p of db.log.getAlls[0].paths) expect(p.startsWith(`dailyRiskFacts/${NIGHT}_`), p).toBe(true);
    // what it hands the rules: each stock's document or null, and the market's
    expect(Object.keys(got)).toEqual(['facts', 'market']);
    expect(Object.keys(got.facts)).toEqual(['AAA', 'BBB', 'CCC']);
    expect(got.facts.AAA).toEqual(stockDoc({ night: NIGHT, symbol: 'AAA' }));
    expect(got.facts.BBB).toEqual(quietDoc({ night: NIGHT, symbol: 'BBB' }));
    expect(got.facts.CCC).toBeNull(); // CCC has a document for the 16th only: the night's own is not there
    expect(got.market).toEqual(marketDoc({ night: NIGHT }));
  });
  it('the mask leaves out what the wake does not use: the 120 earlier moves and every other fact', async () => {
    const got = await readMoveFacts(world(), NIGHT, ['AAA']);
    expect(got.facts.AAA.facts.unusualMove.priorMoves).toBeUndefined();
    expect(Object.keys(got.facts.AAA.facts).sort()).toEqual(['move', 'sectorFund', 'unusualMove']);
    expect(Object.keys(got.facts.AAA).sort()).toEqual(['computedAt', 'facts', 'reconstruction', 'schemaVersion', 'session', 'symbol']);
  });
  it('no followed stock: the market\'s document alone; a stock named twice is asked once; the market\'s fund is not asked twice', async () => {
    const none = world();
    expect(await readMoveFacts(none, NIGHT, [])).toEqual({ facts: {}, market: marketDoc({ night: NIGHT }) });
    expect(none.log.getAlls.map((g) => g.paths)).toEqual([[`dailyRiskFacts/${NIGHT}_SPY`]]);
    const twice = world();
    await readMoveFacts(twice, NIGHT, ['AAA', 'AAA', 'SPY']);
    expect(twice.log.getAlls.map((g) => g.paths)).toEqual([[`dailyRiskFacts/${NIGHT}_AAA`, `dailyRiskFacts/${NIGHT}_SPY`]]);
  });
  it('the market with no stored document is null, and so is a stock whose name cannot be part of a document\'s id', async () => {
    const db = makeWakeDb(seedOf(stockDoc({ night: NIGHT, symbol: 'AAA' })));
    const got = await readMoveFacts(db, NIGHT, ['AAA', 'A/B', '']);
    expect(got.market).toBeNull();
    expect(got.facts).toEqual({ AAA: stockDoc({ night: NIGHT, symbol: 'AAA' }), 'A/B': null, '': null });
    expect(db.log.getAlls.map((g) => g.paths)).toEqual([[`dailyRiskFacts/${NIGHT}_AAA`, `dailyRiskFacts/${NIGHT}_`, `dailyRiskFacts/${NIGHT}_SPY`]]);
  });
  it('more than a request holds: the next request takes the rest, the market\'s fund last', async () => {
    const db = world();
    const many = Array.from({ length: READ_BY_ID_MAX + 4 }, (_, k) => `S${String(k).padStart(3, '0')}`);
    const got = await readMoveFacts(db, NIGHT, many);
    expect(db.log.getAlls.map((g) => g.paths.length)).toEqual([READ_BY_ID_MAX, 5]);
    expect(db.log.getAlls[1].paths.at(-1)).toBe(`dailyRiskFacts/${NIGHT}_SPY`);
    expect(got.market).toEqual(marketDoc({ night: NIGHT }));
    expect(Object.values(got.facts).every((d) => d === null)).toBe(true);
  });
  it('it writes nothing: the store is as it was', async () => {
    const db = world();
    const before = db.everything();
    await readMoveFacts(db, NIGHT, ['AAA', 'BBB']);
    expect(db.everything()).toEqual(before);
  });
});

describe('ruling 10: two runs of one night that disagree about a dates-only wake, beside a wake the other run made or opened', () => {
  const plan = { planId: 'plan-1', userId: 'u-1', rev: 3, status: 'following' };
  const w = { planId: 'plan-1', planRev: 3 };
  const on = (night, ...dates) => ({ night, dates });
  const HELD = [on('2026-12-14', '2026-12-17')];
  const wake = (wakeId, patch = {}) => ({
    wakeId, planId: 'plan-1', userId: 'u-1', planRev: 3, reason: 'earnings_peer', key: { symbol: 'BBB', date: '2026-12-17' }, state: 'scheduled', dueSession: '2026-12-17',
    opened: null, withdrawn: null, closed: null, datesRead: HELD, facts: { night: '2026-12-14' }, ...patch,
  });
  const seed = (...wakes) => ({ 'ideaPlans/plan-1': plan, ...Object.fromEntries(wakes.map((x) => [`ideaWakes/${x.wakeId}`, x])) });
  /** One run's entry for the night, and its time: run A read 17 Dec for the symbol, run B read 17 and 30 Dec. */
  const RUNS = { A: { iso: '2026-12-16T11:45:00.100Z', entry: on(NIGHT, '2026-12-17') }, B: { iso: '2026-12-16T11:45:00.900Z', entry: on(NIGHT, '2026-12-17', '2026-12-30') } };
  /** The wake that only has the night's dates added: `c`, a heads-up left as it was. */
  const note = (run) => ({ op: 'update', ...w, wakeId: id('c'), from: 'scheduled', patch: { datesRead: [...HELD, RUNS[run].entry] } });

  /** Case 1: the plan's writes also hold a NEW wake (`b`). */
  const made = (run) => ({
    op: 'create', ...w, wakeId: id('b'),
    doc: wake(id('b'), { key: { symbol: 'BBB', date: '2026-12-18' }, dueSession: '2026-12-18', datesRead: [RUNS[run].entry], facts: { night: NIGHT, by: run }, createdNight: NIGHT, createdAt: RUNS[run].iso }),
  });
  /** Case 2: the plan's writes also hold a wake OPENED tonight (`a`, a heads-up whose night came). */
  const opened = (run) => ({
    op: 'update', ...w, wakeId: id('a'), from: 'scheduled',
    patch: { state: 'open', rewakeOf: null, rewakeOfNight: null, opened: { night: NIGHT, late: false, by: run }, datesRead: [...HELD, RUNS[run].entry] },
  });
  const CASES = {
    'a new wake': { seed: () => seed(wake(id('c'))), writes: (run) => [made(run), note(run)], other: id('b'), otherHeld: [] },
    'an opened wake': { seed: () => seed(wake(id('a'), { key: { symbol: 'BBB', date: NIGHT }, dueSession: NIGHT }), wake(id('c'))), writes: (run) => [opened(run), note(run)], other: id('a'), otherHeld: HELD },
  };
  const both = (list) => [RUNS.A.entry, RUNS.B.entry].every((e) => list.some((x) => JSON.stringify(x) === JSON.stringify(e)));

  describe.each(Object.keys(CASES))('the mixed case: the plan\'s writes also hold %s', (name) => {
    const c = CASES[name];
    it('the second run is not refused: both runs\' dates are kept on the dates-only wake and on the other, and nothing else of them changes', async () => {
      const db = makeWakeDb(c.seed());
      expect(await applyPlanWrites(db, c.writes('A'))).toBe('applied');
      const afterA = db.everything();
      expect(afterA[`ideaWakes/${id('c')}`].datesRead).toEqual([...HELD, RUNS.A.entry]);
      // run B decided on the same store as A, read other dates, and writes second
      expect(await applyPlanWrites(db, c.writes('B'))).toBe('already');
      const after = db.everything();
      expect(after[`ideaWakes/${id('c')}`]).toEqual({ ...afterA[`ideaWakes/${id('c')}`], datesRead: [...HELD, RUNS.A.entry, RUNS.B.entry] });
      // the wake run A made or opened stands as A left it; only run B's dates are added to it
      expect(after[`ideaWakes/${c.other}`]).toEqual({ ...afterA[`ideaWakes/${c.other}`], datesRead: [...c.otherHeld, RUNS.A.entry, RUNS.B.entry] });
      expect(after['ideaPlans/plan-1']).toEqual(plan);
      // the second commit holds the dates and nothing else
      expect(db.log.commits).toHaveLength(2);
      expect(db.log.commits[1].map((x) => [x.op, x.path, Object.keys(x.data)])).toEqual([['update', `ideaWakes/${c.other}`, ['datesRead']], ['update', `ideaWakes/${id('c')}`, ['datesRead']]]);
    });
    it('the order: whichever run writes first, the first is applied, the second is not refused, and every wake holds both runs\' dates, the later writer\'s last', async () => {
      const ends = {};
      for (const [first, second] of [['A', 'B'], ['B', 'A']]) {
        const db = makeWakeDb(c.seed());
        expect(await applyPlanWrites(db, c.writes(first)), `${first} first`).toBe('applied');
        expect(await applyPlanWrites(db, c.writes(second)), `${second} second`).toBe('already');
        ends[first] = db.everything();
        for (const wakeId of [id('c'), c.other]) {
          const stored = ends[first][`ideaWakes/${wakeId}`];
          expect(both(stored.datesRead), `${first} first, ${wakeId.slice(0, 1)}`).toBe(true);
          expect(stored.datesRead.at(-1)).toEqual(RUNS[second].entry);
          expect(stored.datesRead.at(-2)).toEqual(RUNS[first].entry);
        }
      }
      // the dates-only wake is the same in either order, but for the order the two entries were written in
      const sortDates = (doc) => ({ ...doc, datesRead: [...doc.datesRead].sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))) });
      expect(sortDates(ends.A[`ideaWakes/${id('c')}`])).toEqual(sortDates(ends.B[`ideaWakes/${id('c')}`]));
      // the other wake too, but for what belongs to the run that made or opened it (its time and the facts it read)
      const shared = (doc) => {
        const { createdAt: _createdAt, facts: _facts, opened: _opened, datesRead, ...rest } = doc;
        return { ...rest, datesRead: [...datesRead].sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))) };
      };
      expect(shared(ends.A[`ideaWakes/${c.other}`])).toEqual(shared(ends.B[`ideaWakes/${c.other}`]));
      expect(ends.A[`ideaWakes/${c.other}`].state).toBe(ends.B[`ideaWakes/${c.other}`].state);
    });
    it('a stored date is never removed or changed: after each run, every entry held before is still there, in its place', async () => {
      const db = makeWakeDb(c.seed());
      for (const run of ['A', 'B', 'A', 'B']) {
        const before = db.everything();
        await applyPlanWrites(db, c.writes(run));
        for (const [path, doc] of Object.entries(db.everything())) {
          const was = before[path]?.datesRead ?? [];
          expect((doc.datesRead ?? []).slice(0, was.length), `${run} ${path}`).toEqual(was);
        }
      }
      // delivered again, each finds its dates there and writes nothing
      expect(db.log.commits).toHaveLength(2);
      expect(db.peek(`ideaWakes/${id('c')}`).datesRead).toEqual([...HELD, RUNS.A.entry, RUNS.B.entry]);
    });
    it('the same run delivered twice still says so and writes nothing more', async () => {
      const db = makeWakeDb(c.seed());
      expect(await applyPlanWrites(db, c.writes('A'))).toBe('applied');
      const before = db.everything();
      const outcome = await applyPlanWrites(db, c.writes('A'));
      // a wake made at this run's own time is its own ("applied"); an opened one carries no time to know it by ("already")
      expect(outcome).toBe(name === 'a new wake' ? 'applied' : 'already');
      expect(db.everything()).toEqual(before);
      expect(db.log.commits).toHaveLength(1);
    });
    it('what must still be refused is: the dates-only wake was closed since, or the other wake is not this night\'s; nothing is written', async () => {
      for (const [spoil, code] of [
        [(d) => { d[`ideaWakes/${id('c')}`].state = 'closed'; }, name === 'a new wake' ? 'wake_exists' : 'wake_moved'],
        [(d) => { delete d[`ideaWakes/${id('c')}`]; }, name === 'a new wake' ? 'wake_exists' : 'wake_moved'],
        [(d) => { if (name === 'a new wake') d[`ideaWakes/${c.other}`].createdNight = '2026-12-14'; else d[`ideaWakes/${c.other}`].opened.night = '2026-12-14'; }, name === 'a new wake' ? 'wake_exists' : 'wake_moved'],
        [(d) => { d['ideaPlans/plan-1'].rev = 4; }, 'rev_moved'],
      ]) {
        const first = makeWakeDb(c.seed());
        await applyPlanWrites(first, c.writes('A'));
        const docs = first.everything();
        spoil(docs);
        const db = makeWakeDb(docs);
        expect(await applyPlanWrites(db, c.writes('B'))).toBe(code);
        expect(db.everything()).toEqual(docs);
        expect(db.log.commits).toEqual([]);
      }
    });
  });

  describe('the known limit, pinned: the runs also list DIFFERENT wakes, and a plan\'s list is still all or none (the review, MV-1)', () => {
    // Ruling 10's repair is for two runs that list the same wakes and read different dates. When the later read also holds
    // a date the other did not, that run lists one wake more. Task 3.1 decided a plan's list is written whole or not at all
    // (its review, B-2; store.test.js, "one wake of the list is not there: ... refused as before"), and that stands: the
    // longer list, written second, is refused whole, its dates and its new wake with it. So here the order still shows,
    // and the dates that run read are not stored. The night's record does not keep the refusal either, once the other
    // run's record has completed the night (the last row below; the review, MV-11). Writing only the missing part waits
    // for the founder's ruling.
    /** The wake only run B lists: a heads-up for the date only it read. */
    const extra = () => ({
      op: 'create', ...w, wakeId: id('d'),
      doc: wake(id('d'), { key: { symbol: 'BBB', date: '2026-12-30' }, dueSession: '2026-12-30', datesRead: [RUNS.B.entry], facts: { night: NIGHT, by: 'B' }, createdNight: NIGHT, createdAt: RUNS.B.iso }),
    });
    const lists = (c) => ({ A: c.writes('A'), B: [...c.writes('B'), extra()] });

    describe.each(Object.keys(CASES))('beside %s', (name) => {
      const c = CASES[name];
      it('run B writes second: its whole list is refused with a code, and nothing of it is written, its dates and its new wake included', async () => {
        const db = makeWakeDb(c.seed());
        expect(await applyPlanWrites(db, lists(c).A)).toBe('applied');
        const afterA = db.everything();
        expect(await applyPlanWrites(db, lists(c).B)).toBe(name === 'a new wake' ? 'wake_exists' : 'wake_moved');
        expect(db.everything()).toEqual(afterA);
        expect(db.log.commits).toHaveLength(1);
        expect(db.peek(`ideaWakes/${id('d')}`)).toBeUndefined();
        expect(afterA[`ideaWakes/${id('c')}`].datesRead).toEqual([...HELD, RUNS.A.entry]);
      });
      it('run B writes first: run A finds all of its own list there, and both runs\' dates and B\'s wake are kept', async () => {
        const db = makeWakeDb(c.seed());
        expect(await applyPlanWrites(db, lists(c).B)).toBe('applied');
        expect(await applyPlanWrites(db, lists(c).A)).toBe('already');
        const end = db.everything();
        expect(end[`ideaWakes/${id('d')}`]).toEqual(extra().doc);
        for (const wakeId of [id('c'), c.other]) expect(end[`ideaWakes/${wakeId}`].datesRead.slice(-2), wakeId.slice(0, 1)).toEqual([RUNS.B.entry, RUNS.A.entry]);
        expect(db.log.commits).toHaveLength(2);
        expect(db.log.commits[1].map((x) => [x.op, x.path, Object.keys(x.data)])).toEqual([['update', `ideaWakes/${c.other}`, ['datesRead']], ['update', `ideaWakes/${id('c')}`, ['datesRead']]]);
      });
      it('either way a stored date is never removed or changed, and the refused list is refused again when it is delivered again', async () => {
        const db = makeWakeDb(c.seed());
        for (const run of ['A', 'B', 'B', 'A']) {
          const before = db.everything();
          await applyPlanWrites(db, lists(c)[run]);
          for (const [path, doc] of Object.entries(db.everything())) {
            const was = before[path]?.datesRead ?? [];
            expect((doc.datesRead ?? []).slice(0, was.length), `${run} ${path}`).toEqual(was);
          }
        }
        expect(db.log.commits).toHaveLength(1);
      });
    });
    it('the night\'s record does not keep the refusal once the other run\'s record has completed the night, whichever record is written first (the review, MV-11)', async () => {
      const summary = { night: NIGHT, ruleVersion: 'plan-wake/2', plans: { woken: 1 }, wokenBy: { check_date: 1 }, changes: { writes: 0 }, window: { from: 'x' } };
      const record = (run, patch = {}) => ({ night: NIGHT, nowIso: RUNS[run].iso, summary, changes: { writes: 0 }, vendorRequests: 0, notApplied: {}, wakesUnreadable: {}, requestsUnused: {}, partialWhy: [], pending: null, ...patch });
      // run B's record: its list was refused, so it counts the refusal and calls the night partial
      const refused = { notApplied: { wake_exists: 1 }, partialWhy: ['writes_not_applied'], pending: { answers: '{}' } };
      // run A's record first: run B's, with its count, is not written
      const first = makeWakeDb();
      await recordNight(first, record('A'));
      expect(await recordNight(first, record('B', refused))).toEqual({ written: false, why: 'already_complete' });
      expect(first.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ state: 'complete', runs: 1 });
      expect(first.peek(`ideaWakeNights/${NIGHT}`).notApplied).toEqual({});
      // run B's record first: run A's replaces what the night decided, the count with it
      const second = makeWakeDb();
      await recordNight(second, record('B', refused));
      expect(second.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ state: 'partial', notApplied: { wake_exists: 1 } });
      await recordNight(second, record('A'));
      expect(second.peek(`ideaWakeNights/${NIGHT}`)).toMatchObject({ state: 'complete', runs: 2 });
      expect(second.peek(`ideaWakeNights/${NIGHT}`).notApplied).toEqual({});
    });
  });

  it('beside a request another run already answered: the dates are added, the request is not written again, and the answer is "already"', async () => {
    const record = (by) => ({ planId: 'plan-1', userId: 'u-1', open: null, recent: [{ requestId: 'req-1', night: NIGHT, outcome: 'woken', by }] });
    const answered = (run) => ({ op: 'request', ...w, from: 'req-1', record: record(run) });
    const db = makeWakeDb({ ...seed(wake(id('c'), { datesRead: [...HELD, RUNS.A.entry] })), 'ideaCheckRequests/plan-1': record('A') });
    expect(await applyPlanWrites(db, [note('B'), answered('B')])).toBe('already');
    expect(db.peek(`ideaWakes/${id('c')}`).datesRead).toEqual([...HELD, RUNS.A.entry, RUNS.B.entry]);
    expect(db.peek('ideaCheckRequests/plan-1')).toEqual(record('A'));
    expect(db.log.commits).toHaveLength(1);
    expect(db.log.commits[0].map((x) => [x.op, x.path, Object.keys(x.data)])).toEqual([['update', `ideaWakes/${id('c')}`, ['datesRead']]]);
  });

  it('three runs, three answers: all three are kept, in the order they were written', async () => {
    const third = { op: 'update', ...w, wakeId: id('c'), from: 'scheduled', patch: { datesRead: [...HELD, on(NIGHT)] } };
    const db = makeWakeDb(seed(wake(id('c'))));
    expect(await applyPlanWrites(db, [made('A'), note('A')])).toBe('applied');
    expect(await applyPlanWrites(db, [made('B'), note('B')])).toBe('already');
    expect(await applyPlanWrites(db, [made('A'), third])).toBe('applied'); // A's own wake, found at its own time
    expect(db.peek(`ideaWakes/${id('c')}`).datesRead).toEqual([...HELD, RUNS.A.entry, RUNS.B.entry, on(NIGHT)]);
  });
  it('the control, unchanged by the repair: a dates-only write ALONE that finds other dates there is this run\'s own write, "applied"', async () => {
    const db = makeWakeDb(seed(wake(id('c'), { datesRead: [...HELD, RUNS.B.entry] })));
    expect(await applyPlanWrites(db, [note('A')])).toBe('applied');
    expect(db.peek(`ideaWakes/${id('c')}`).datesRead).toEqual([...HELD, RUNS.B.entry, RUNS.A.entry]);
    expect(await applyPlanWrites(db, [note('A')])).toBe('already');
  });
  it('the control: the first run of a mixed list, on a store no run has touched, is applied whole in one commit', async () => {
    const db = makeWakeDb(CASES['a new wake'].seed());
    expect(await applyPlanWrites(db, [made('B'), note('B')])).toBe('applied');
    expect(db.log.commits).toHaveLength(1);
    expect(db.log.commits[0].map((x) => [x.op, x.path])).toEqual([['create', `ideaWakes/${id('b')}`], ['update', `ideaWakes/${id('c')}`]]);
    expect(db.peek(`ideaWakes/${id('b')}`)).toEqual(made('B').doc);
  });
});
