// api/_utils/setupScan/store.test.js
//
// Beta task 5.2, session 3 — THE STORE AND THE READ DOOR, on the in-memory database. A second write is refused and changes
// nothing; a series moves only from where the run read it; each query needs no composite index; and the read door answers
// only finished nights. test/rules/setupScanStore.rules.mjs runs the same on the emulator.

import { describe, it, expect, vi } from 'vitest';
import { FAMILIES } from './families.js';
import { idOf } from './row.js';
import { readCases, readLatestNight, readNight, readRow, readRowOfNight, readSeries } from './reader.js';
import { rowIdOf } from './series.js';
import { storeOf } from './store.js';
import { makeScanDb } from './__fixtures__/scanDb.js';
import { reveal, run, worldTo } from './__fixtures__/scanRun.js';
import { BARS, morningAfter, NIGHTS, S, STOCKS, yearlyDocs } from './__fixtures__/scanWorld.js';

vi.setConfig({ testTimeout: 30_000 });

const kase = (over = {}) => ({ id: `${S}_AAPL_tf1`, symbol: 'AAPL', signalSession: S, followed: null, notFollowedWhy: null, fillCheck: null, ending: null, ...over });
const CHECK = { id: `${S}_AAPL_tf1`, followed: true, notFollowedWhy: null, fillCheck: { result: 'passed', price: 100 } };
const END = { id: `${S}_AAPL_tf1`, ending: { kind: 'stop', session: '2026-12-24' } };

describe('the writes', () => {
  it('a row or a case is created once: the second is refused by name and changes nothing, and the others of its batch are made', async () => {
    const db = makeScanDb();
    const store = storeOf(db);
    for (const [make, col] of [[store.createRows, 'setupScanRows'], [store.createCases, 'setupScanCases']]) {
      expect(await make([{ id: 'a_tf1', v: 1 }])).toEqual({ refused: [] });
      expect(await make([{ id: 'a_tf1', v: 2 }, { id: 'b_tf1', v: 2 }])).toEqual({ refused: ['a_tf1'] });
      expect(db.all(col)).toEqual({ a_tf1: { id: 'a_tf1', v: 1 }, b_tf1: { id: 'b_tf1', v: 2 } });
    }
  });
  it('a fill check and an ending are each added once, in that order, and change no other field', async () => {
    const db = makeScanDb({ [`setupScanCases/${CHECK.id}`]: kase() });
    const store = storeOf(db);
    const now = () => db.peek(`setupScanCases/${CHECK.id}`);
    expect(await store.addEndings([END])).toEqual({ refused: [END.id] }); // it is not open yet
    expect(now()).toEqual(kase());
    expect(await store.addFillChecks([CHECK])).toEqual({ refused: [] });
    const { id: _id, ...check } = CHECK;
    expect(now()).toEqual(kase(check));
    expect(await store.addFillChecks([{ ...CHECK, followed: false }])).toEqual({ refused: [CHECK.id] });
    expect(await store.addEndings([END])).toEqual({ refused: [] });
    expect(await store.addEndings([{ ...END, ending: { kind: 'broken' } }])).toEqual({ refused: [END.id] });
    expect(now()).toEqual(kase({ ...check, ending: END.ending }));
    expect(await store.addFillChecks([{ ...CHECK, id: 'nobody_tf1' }])).toEqual({ refused: ['nobody_tf1'] }); // never made by an addition
    expect(Object.keys(db.all('setupScanCases'))).toEqual([CHECK.id]);
  });
  it('a failed entry is kept with its reason', async () => {
    const db = makeScanDb({ [`setupScanCases/${CHECK.id}`]: kase() });
    const failed = { id: CHECK.id, followed: false, notFollowedWhy: 'fill_check', fillCheck: { result: 'failed', price: 90 } };
    expect(await storeOf(db).addFillChecks([failed])).toEqual({ refused: [] });
    expect(db.peek(`setupScanCases/${CHECK.id}`)).toEqual(kase(failed));
  });
  it('a case not followed takes neither', async () => {
    const db = makeScanDb({ [`setupScanCases/${CHECK.id}`]: kase({ followed: false, notFollowedWhy: 'close_check' }) });
    expect([await storeOf(db).addFillChecks([CHECK]), await storeOf(db).addEndings([END])]).toEqual([{ refused: [CHECK.id] }, { refused: [CHECK.id] }]);
  });
  it('a failure inside a batch is thrown once every write of it has settled: nothing is still being written after it', async () => {
    const db = makeScanDb();
    let settled = 0;
    const slow = { ...db, collection: (c) => ({ ...db.collection(c), doc: (id) => ({ ...db.collection(c).doc(id), create: async (d) => { if (id === 'bad_tf1') throw Object.assign(new Error('x'), { code: 14 }); await new Promise((r) => { setTimeout(r, 20); }); settled += 1; return db.collection(c).doc(id).create(d); } }) }) };
    await expect(storeOf(slow).createRows([{ id: 'bad_tf1' }, { id: 'a_tf1' }, { id: 'b_tf1' }])).rejects.toMatchObject({ code: 14 });
    expect([settled, Object.keys(db.all('setupScanRows'))]).toEqual([2, ['a_tf1', 'b_tf1']]);
  });
  it('a night is finished only from the last finished night the run read, both documents or neither; a waiting one never replaces it', async () => {
    const db = makeScanDb();
    const store = storeOf(db);
    const args = (night, previous, status = 'finished') => ({ family: 'tf1', night, previous, state: { lastFinished: status === 'finished' ? night : previous }, summary: { night, status } });
    expect(await store.noteWaiting(args(S, null, 'waiting'))).toBe(true);
    expect(await store.finishNight(args(S, NIGHTS[1]))).toBe(false);
    expect(await store.finishNight(args(S, null))).toBe(true);
    expect([db.peek('setupScanState/tf1'), db.peek(`setupScanNights/${S}_tf1`)]).toEqual([{ lastFinished: S }, { night: S, status: 'finished' }]);
    for (const again of [store.finishNight(args(S, null)), store.noteWaiting(args(S, null, 'waiting')), store.noteWaiting(args(S, S, 'waiting')), store.finishNight(args(S, S))]) expect(await again).toBe(false);
    expect(db.peek(`setupScanNights/${S}_tf1`)).toEqual({ night: S, status: 'finished' });
    // the second document of the two cannot be written: neither is
    db.hooks.beforeWrite = (path) => { if (path === 'setupScanState/tf1') throw new Error('lost'); };
    await expect(store.finishNight(args(NIGHTS[1], S))).rejects.toThrow('lost');
    expect([db.peek('setupScanState/tf1'), db.peek(`setupScanNights/${NIGHTS[1]}_tf1`)]).toEqual([{ lastFinished: S }, undefined]);
  });
});

describe('the reads', () => {
  it('every query is a range on one field, or equalities only: the automatic indexes answer it', async () => {
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[2]));
    await readCases(db, 'tf1', 'AAPL');
    const shapes = new Set(db.log.queries.map((q) => `${q.collection}: ${q.where.map(([f, op]) => `${f} ${op}`).join(', ')}`));
    expect([...shapes].sort()).toEqual([
      'setupScanCases: followed ==', 'setupScanCases: followed ==, ending ==', 'setupScanCases: signalSession >=', 'setupScanCases: symbol ==', 'setupScanRows: session ==',
    ]);
    for (const { where } of db.log.queries) expect(where.length === 1 || where.every(([, op]) => op === '==')).toBe(true);
  });
  it('the held rows and cases are this family\'s only, the old ones only while they are unfinished', async () => {
    const c = (id, over) => [`setupScanCases/${id}`, kase({ id, signalSession: id.slice(0, 10), ...over })];
    const db = makeScanDb(Object.fromEntries([
      c('2026-12-21_A_tf1', { followed: false }), c('2026-12-21_A_zz', {}), c('2026-10-05_B_tf1', { followed: null }), c('2026-10-05_C_tf1', { followed: true }),
      c('2026-12-03_F_tf1', { followed: true, ending: {} }), c('2026-12-02_G_tf1', { followed: true, ending: {} }), // the first session asked for, and the one before
      c('2026-10-05_D_tf1', { followed: true, ending: {} }), c('2026-10-05_E_tf1', { followed: false }), c('2026-10-05_C_zz', { followed: true }),
      ['setupScanRows/2026-12-21_A_tf1', { session: S }], ['setupScanRows/2026-12-21_A_zz', { session: S }], ['setupScanRows/2026-12-22_A_tf1', { session: '2026-12-22' }],
    ]));
    expect([...(await storeOf(db).readHeldCases('tf1', '2026-12-03')).keys()].sort()).toEqual(['2026-10-05_B_tf1', '2026-10-05_C_tf1', '2026-12-03_F_tf1', '2026-12-21_A_tf1']);
    expect([...(await storeOf(db).readHeldRows('tf1', S)).keys()]).toEqual(['2026-12-21_A_tf1']);
  });
  it('the histories are the nightly prices\' own over two years, cut to the bars asked for, every split kept and an earlier bar said', async () => {
    const db = makeScanDb({ ...yearlyDocs('NVDA', BARS.NVDA, [{ date: '2026-09-01', ratio: 3 }], NIGHTS.at(-1)) });
    const h = (await storeOf(db).readHistories(['NVDA', 'ZZNONE'], [S, '2027-01-04'], '2026-12-01')).get('NVDA');
    expect([[...h.byDate.keys()].sort()[0], h.byDate.size, h.heldBefore, [...h.exact.keys()]]).toEqual(['2026-12-01', 15 + 13, true, ['2026-09-01']]);
    expect(h.byDate.get('2027-01-04')).toEqual(BARS.NVDA.find((b) => b.date === '2027-01-04'));
    const none = (await storeOf(db).readHistories(['ZZNONE'], [S], '2026-12-01')).get('ZZNONE');
    expect([none.symbol, none.byDate.size, none.heldBefore]).toEqual(['ZZNONE', 0, false]);
  });
  it('the stored facts are read by name, only those asked for; one never stored is null', async () => {
    const db = makeScanDb({ [`dailyRiskFacts/${S}_A`]: { symbol: 'A', facts: { swingRank: 1, swing: 2, liquidityTier: 3 } }, [`dailyRiskFacts/${S}_B`]: { symbol: 'B' } });
    expect([...await storeOf(db).readFacts(S, ['A', 'B', 'C'], FAMILIES[0].facts)]).toEqual([['A', { swingRank: 1, liquidityTier: 3 }], ['B', null], ['C', null]]);
  });
  it('a whole list is asked for in parts of 200', async () => {
    const db = makeScanDb();
    const sizes = [];
    const counted = { ...db, getAll: (...args) => { sizes.push(args.length - 1); return db.getAll(...args); } };
    const many = Array.from({ length: 450 }, (_, i) => `S${i}`);
    await storeOf(counted).readFacts(S, many, ['swingRank']);
    expect(sizes).toEqual([200, 200, 50]);
    // the bars the same way, and every one of the 450 is answered
    const asked = [];
    const bars = { ...db, getAll: (...args) => { asked.push(...args.filter((x) => x.path?.startsWith('dailyBars/')).map((x) => x.id)); return db.getAll(...args); } };
    const histories = await storeOf(bars).readHistories(many, [S], '2026-12-01');
    expect([[...histories.keys()], many.filter((s) => !asked.includes(`${s}_2026`))]).toEqual([many, []]);
    expect(storeOf(db).stocks).toHaveLength(2469);
  });
});

describe('the read door', () => {
  it('nothing computed yet: said so, and no row, case or night is invented', async () => {
    const db = makeScanDb();
    expect([await readSeries(db, 'tf1'), await readLatestNight(db, 'tf1'), await readNight(db, 'tf1', S), await readRow(db, 'tf1', 'AAPL'), await readCases(db, 'tf1', 'AAPL')]).toEqual([
      null, null, null, { state: 'not_computed_yet', night: null, row: null }, { night: null, open: [], notFollowed: [], finished: [] },
    ]);
    const waiting = worldTo('2026-12-18');
    await run(waiting, morningAfter(S));
    expect([await readLatestNight(waiting, 'tf1'), (await readNight(waiting, 'tf1', S)).status, (await readRow(waiting, 'tf1', 'AAPL')).state]).toEqual([null, 'waiting', 'not_computed_yet']);
  });
  it('the latest finished night, its row for a stock, and the stock\'s cases by where they stand', async () => {
    const db = worldTo(NIGHTS[4]);
    await run(db, morningAfter(NIGHTS[4]));
    const [night, finishedAt] = [NIGHTS[4], morningAfter(NIGHTS[4]).toISOString()];
    expect(await readLatestNight(db, 'tf1')).toEqual({ night, finishedAt });
    expect(await readRow(db, 'tf1', 'MSFT')).toEqual({ state: 'computed', night, row: db.peek(`setupScanRows/${night}_MSFT_tf1`) });
    expect((await readRow(db, 'tf1', 'KO')).row.answer).toBe('not_judged'); // computed, and it could not be judged: not "not computed yet"
    expect(await readRow(db, 'tf1', 'ZZNONE')).toEqual({ state: 'not_computed_yet', night, row: null });
    const ids = (r) => [r.open, r.notFollowed, r.finished].map((l) => l.map((c) => c.id));
    expect(ids(await readCases(db, 'tf1', 'MSFT'))).toEqual([[`${S}_MSFT_tf1`, `${NIGHTS[2]}_MSFT_tf1`, `${NIGHTS[3]}_MSFT_tf1`, `${NIGHTS[4]}_MSFT_tf1`], [], []]);
    expect(ids(await readCases(db, 'tf1', 'AAPL'))).toEqual([[], [], [`${S}_AAPL_tf1`]]);
    expect(ids(await readCases(db, 'tf1', 'JPM'))).toEqual([[], [`${S}_JPM_tf1`], []]);
    expect(await readRow(db, 'zz', 'MSFT')).toEqual({ state: 'not_computed_yet', night: null, row: null }); // another family's series
  });
  it('a night still being written is not shown: the row is the finished night\'s, and its cases are left out', async () => {
    const db = worldTo(NIGHTS[2]);
    db.hooks.beforeWrite = (path) => { if (path === `setupScanNights/${NIGHTS[2]}_tf1`) throw new Error('killed'); };
    await run(db, morningAfter(NIGHTS[2]));
    expect(db.peek(`setupScanCases/${NIGHTS[2]}_MSFT_tf1`)).toBeDefined();
    expect([(await readRow(db, 'tf1', 'MSFT')).night, (await readCases(db, 'tf1', 'MSFT')).open.map((c) => c.signalSession)]).toEqual([NIGHTS[1], [S]]);
  });
  it('a stock\'s row on a named night is that night\'s own, however many have finished since; a night with no row for it, one before the first and one not finished yet hold none', async () => {
    const db = worldTo(NIGHTS[3]);
    db.hooks.beforeWrite = (path) => { if (path === `setupScanNights/${NIGHTS[3]}_tf1`) throw new Error('killed'); };
    await run(db, morningAfter(NIGHTS[3]));
    for (const night of NIGHTS.slice(0, 3)) {
      expect(await readRowOfNight(db, 'tf1', 'MSFT', night), night).toEqual({ state: 'computed', night, row: db.peek(`setupScanRows/${night}_MSFT_tf1`) });
      expect((await readRowOfNight(db, 'tf1', 'MSFT', night)).row.session).toBe(night);
    }
    // the same as the door's own answer on the latest night
    expect(await readRowOfNight(db, 'tf1', 'MSFT', NIGHTS[2])).toEqual(await readRow(db, 'tf1', 'MSFT'));
    // written, and its night not finished: not shown
    expect(db.peek(`setupScanRows/${NIGHTS[3]}_MSFT_tf1`)).toBeDefined();
    const none = (night) => ({ state: 'not_computed_yet', night, row: null });
    expect(await readRowOfNight(db, 'tf1', 'MSFT', NIGHTS[3])).toEqual(none(NIGHTS[3]));
    expect(await readRowOfNight(db, 'tf1', 'ZZNONE', S)).toEqual(none(S));
    expect(await readRowOfNight(db, 'tf1', 'MSFT', '2026-12-18')).toEqual(none('2026-12-18'));
    expect(await readRowOfNight(db, 'zz', 'MSFT', S)).toEqual(none(S)); // another family's series
    expect(await readRowOfNight(makeScanDb(), 'tf1', 'MSFT', S)).toEqual(none(S));
  });
  it('what an unfinished night has added to an older case is not shown: every case stands as it did on the finished night', async () => {
    const DOOR = ['AAPL', 'JPM', 'MSFT', 'NVDA', 'ORCL'];
    const doorOf = async (db) => Object.fromEntries(await Promise.all(DOOR.map(async (s) => [s, await readCases(db, 'tf1', s)])));
    const db = worldTo(S);
    await run(db, morningAfter(S));
    const seen = [];
    for (const night of NIGHTS.slice(1, 6)) {
      const [was, before] = [await doorOf(db), db.all('setupScanCases')];
      reveal(db, night);
      db.hooks.beforeWrite = (path) => { if (path === `setupScanNights/${night}_tf1`) throw new Error('killed'); };
      await run(db, morningAfter(night)); // every write of the night held but its finish
      const now = db.all('setupScanCases');
      const added = Object.keys(before).filter((id) => JSON.stringify(now[id]) !== JSON.stringify(before[id]));
      seen.push(added.map((id) => (now[id].ending ? 'ending' : 'fill check')));
      expect(await doorOf(db)).toEqual(was);
      db.hooks.beforeWrite = null;
      await run(db, morningAfter(night));
      for (const id of added) expect(Object.values(await readCases(db, 'tf1', now[id].symbol)).flat()).toContainEqual(now[id]);
    }
    expect([...new Set(seen.flat())].sort()).toEqual(['ending', 'fill check']); // both kinds were there to be shown
  });
  it('a wait after it changes nothing about the latest finished night', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    await run(db, morningAfter(NIGHTS[1]));
    expect([(await readSeries(db, 'tf1')).waiting.night, await readLatestNight(db, 'tf1')]).toEqual([NIGHTS[1], { night: S, finishedAt: morningAfter(S).toISOString() }]);
  });
  it('a case whose entry failed on a night not finished yet is still one that waits for its check, whole', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    const path = `setupScanCases/${S}_MSFT_tf1`;
    const was = db.peek(path);
    const [failed, passed] = ['failed', 'passed'].map((result) => ({ fillCheck: { session: NIGHTS[1], result } }));
    for (const later of [
      { ...failed, followed: false, notFollowedWhy: 'fill_check' },
      { ...passed, followed: true, ending: { kind: 'broken', session: NIGHTS[1], sale: null } }, // it broke on its entry day
    ]) {
      db.put(path, { ...was, ...later });
      expect(await readCases(db, 'tf1', 'MSFT')).toEqual({ night: S, open: [was], notFollowed: [], finished: [] });
    }
  });
  it('another family\'s cases of the stock are not shown', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    db.put(`setupScanCases/${S}_MSFT_zz`, { ...db.peek(`setupScanCases/${S}_MSFT_tf1`), id: `${S}_MSFT_zz` });
    expect((await readCases(db, 'tf1', 'MSFT')).open.map((c) => c.id)).toEqual([`${S}_MSFT_tf1`]);
  });
  it('the ids are the ones session 1 fixed', () => {
    for (const s of STOCKS) expect(rowIdOf(S, s, 'tf1')).toBe(idOf(S, s));
  });
});
