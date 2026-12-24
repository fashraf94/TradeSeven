// api/_utils/planWakes/reader.openWakes.test.js
//
// One plan's open wakes, whole, in one query (reader.js readOpenWakesOfPlan; beta task 3.2's job session). The check
// goes wake by wake, so it needs each wake's own night and, on a wake the price-move rule made, its move of record.
// These rows hold: only that plan's open wakes come back, as the whole stored documents; the read is ONE query that
// names the plan, however many other plans have wakes; a damaged wake of the plan is named, never dropped; and a
// missing plan id is a caller's bug, never a read of every wake. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { readOpenWakesOfPlan } from './reader.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';

const NIGHT = '2026-12-15';
const id = (c) => c.repeat(64);
/** A stored wake, in the shape the wake store writes. */
const wake = (c, patch = {}) => ({
  schema: 'fantasytrades.planWake/1', wakeId: id(c), planId: 'plan-1', planRev: 2, userId: 'u-1', reason: 'check_date', key: { date: NIGHT }, state: 'open',
  dueSession: NIGHT, facts: { date: NIGHT }, opened: { night: NIGHT, nightCloseIso: '2026-12-15T21:00:00.000Z', late: false, ruleVersion: 'plan-wake/2' },
  withdrawn: null, reinstated: null, closed: null, ...patch,
});
/** A wake the price-move rule made: it carries the move of record. */
const moveWake = (c, patch = {}) => wake(c, {
  reason: 'unusual_move', key: { night: NIGHT },
  facts: {
    move: {
      night: NIGHT, symbol: 'DE', closes: { from: '2026-12-14', to: NIGHT },
      stock: { symbol: 'DE', move: -0.0612, close: 477.94, priorClose: 509.1 },
      sectorFund: { known: true, symbol: 'XLI', move: 0.0033, close: 141.77, priorClose: 141.3 },
      market: { known: false, symbol: 'SPY', move: null, reason: 'fact_missing' },
    },
  },
  ...patch,
});
const dbOf = (...ws) => makeWakeDb(Object.fromEntries(ws.map((w) => [`ideaWakes/${w.wakeId}`, w])));
/** Thirty other plans, two open wakes each. */
const others = () => Array.from({ length: 30 }, (_, k) => {
  const hex = k.toString(16).padStart(2, '0');
  return [
    wake('0', { wakeId: `${hex}${'0'.repeat(62)}`, planId: `other-${k}`, userId: `u-other-${k}` }),
    moveWake('0', { wakeId: `${hex}${'1'.repeat(62)}`, planId: `other-${k}`, userId: `u-other-${k}` }),
  ];
}).flat();
const THE_QUERY = { collection: 'ideaWakes', where: [['state', '==', 'open'], ['planId', '==', 'plan-1']], orderBy: null, limit: null, select: null };

describe('readOpenWakesOfPlan: one plan\'s open wakes, whole', () => {
  it('only that plan\'s open wakes, as the whole stored documents, in id order', async () => {
    const db = dbOf(wake('b'), moveWake('a'), wake('c', { planId: 'plan-2', userId: 'u-2' }));
    const got = await readOpenWakesOfPlan(db, { planId: 'plan-1' });
    expect(got).toEqual({ wakes: [moveWake('a'), wake('b')], unreadable: [] });
    // whole: the wake's own night, and the move of record with the part it says is not known
    expect(got.wakes[0].opened.night).toBe(NIGHT);
    expect(got.wakes[0].facts.move.stock.move).toBe(-0.0612);
    expect(got.wakes[0].facts.move.market).toEqual({ known: false, symbol: 'SPY', move: null, reason: 'fact_missing' });
    // the other plan's own answer holds its own wake alone
    expect((await readOpenWakesOfPlan(db, { planId: 'plan-2' })).wakes.map((w) => w.wakeId)).toEqual([id('c')]);
  });

  it('a wake that is closed, withdrawn, scheduled or not judged is not returned', async () => {
    const closed = { at: '2026-12-16T12:00:00.000Z', by: 'check', checkId: 'check-1' };
    const db = dbOf(
      wake('a'),
      wake('1', { state: 'closed', closed }), wake('2', { state: 'withdrawn', withdrawn: { at: '2026-12-16T12:00:00.000Z', why: 'plan_ended' } }),
      wake('3', { state: 'scheduled', opened: null }), wake('4', { state: 'not_judged', opened: null }),
    );
    const got = await readOpenWakesOfPlan(db, { planId: 'plan-1' });
    expect(got).toEqual({ wakes: [wake('a')], unreadable: [] });
    // planted: the same closed wake, open, is returned
    db.put(`ideaWakes/${id('1')}`, wake('1'));
    expect((await readOpenWakesOfPlan(db, { planId: 'plan-1' })).wakes.map((w) => w.wakeId)).toEqual([id('1'), id('a')]);
  });

  it('a plan with no open wake: nothing, and nothing unreadable', async () => {
    const db = dbOf(wake('c', { planId: 'plan-2', userId: 'u-2' }), wake('1', { state: 'closed' }));
    expect(await readOpenWakesOfPlan(db, { planId: 'plan-1' })).toEqual({ wakes: [], unreadable: [] });
  });

  it('the answer is a copy: changing it changes nothing stored', async () => {
    const db = dbOf(moveWake('a'));
    const got = await readOpenWakesOfPlan(db, { planId: 'plan-1' });
    got.wakes[0].facts.move.stock.move = 9;
    got.wakes[0].state = 'closed';
    expect(db.peek(`ideaWakes/${id('a')}`)).toEqual(moveWake('a'));
  });
});

describe('readOpenWakesOfPlan: ONE query, and it names the plan', () => {
  it('exactly one query: two equalities (open, and this plan), no order, no limit, no field mask; nothing read by id', async () => {
    const db = dbOf(wake('b'), moveWake('a'), wake('c', { planId: 'plan-2', userId: 'u-2' }));
    await readOpenWakesOfPlan(db, { planId: 'plan-1' });
    expect(db.log.queries).toEqual([THE_QUERY]);
    expect(db.log.getAlls).toEqual([]);
    expect(db.log.attempts).toBe(0); // no transaction either: a read
    // every condition is an equality, so the single-field indexes answer it
    expect(db.log.queries[0].where.map((w) => w[1])).toEqual(['==', '==']);
  });

  it('a database with thirty other plans\' wakes gives the same single query and the same answer: never a read of every wake', async () => {
    const small = dbOf(wake('b'), moveWake('a'));
    const big = dbOf(wake('b'), moveWake('a'), ...others());
    expect(Object.keys(big.all('ideaWakes'))).toHaveLength(62);
    const got = await readOpenWakesOfPlan(big, { planId: 'plan-1' });
    expect(got).toEqual(await readOpenWakesOfPlan(small, { planId: 'plan-1' }));
    expect(got.wakes.map((w) => w.wakeId)).toEqual([id('a'), id('b')]);
    expect(big.log.queries).toEqual([THE_QUERY]);
    expect(big.log.queries).toEqual(small.log.queries);
    // the plan is named in the query itself: no query is made without it
    expect(big.log.queries.every((q) => q.where.some(([field, op, value]) => field === 'planId' && op === '==' && value === 'plan-1'))).toBe(true);
  });

  it('the query names the plan that was asked for, whichever it is', async () => {
    const db = dbOf(wake('a'), ...others());
    const got = await readOpenWakesOfPlan(db, { planId: 'other-7' });
    expect(db.log.queries).toEqual([{ ...THE_QUERY, where: [['state', '==', 'open'], ['planId', '==', 'other-7']] }]);
    expect(got.wakes.map((w) => [w.planId, w.reason])).toEqual([['other-7', 'check_date'], ['other-7', 'unusual_move']]);
  });

  it.each([[undefined], [null], [''], [7], [['plan-1']]])('a plan id of %j is a caller\'s bug: it throws, and nothing is read', async (planId) => {
    const db = dbOf(wake('a'), ...others());
    await expect(readOpenWakesOfPlan(db, { planId })).rejects.toThrow(TypeError);
    expect(db.log.queries).toEqual([]);
  });
});

describe('readOpenWakesOfPlan: a damaged wake of the plan is named, never silently dropped', () => {
  it('each open wake that cannot be used is in `unreadable` with its id and why; the good ones are still returned', async () => {
    const db = dbOf(wake('a'), wake('b', { opened: null }), wake('c', { userId: '' }), wake('d', { opened: { night: 'last night' } }), moveWake('f'));
    db.put(`ideaWakes/${id('e')}`, wake('9')); // a document whose wake names another id
    const got = await readOpenWakesOfPlan(db, { planId: 'plan-1' });
    expect(got.wakes).toEqual([wake('a'), moveWake('f')]);
    expect(got.unreadable).toEqual([
      { wakeId: id('b'), why: 'opened_missing' }, { wakeId: id('c'), why: 'owner_missing' }, { wakeId: id('d'), why: 'opened_missing' }, { wakeId: id('e'), why: 'id_mismatch' },
    ]);
    // nothing is dropped: every open document of the plan is in one list or the other
    const open = Object.values(db.all('ideaWakes')).filter((w) => w.state === 'open' && w.planId === 'plan-1');
    expect(got.wakes.length + got.unreadable.length).toBe(open.length);
    expect(open).toHaveLength(6);
  });

  it('a plan whose every open wake is damaged: no wake, and each one named', async () => {
    const db = dbOf(wake('b', { opened: null }), wake('c', { userId: null }));
    expect(await readOpenWakesOfPlan(db, { planId: 'plan-1' })).toEqual({
      wakes: [], unreadable: [{ wakeId: id('b'), why: 'opened_missing' }, { wakeId: id('c'), why: 'owner_missing' }],
    });
  });

  it('a wake whose plan id could never be a document\'s id is named too', async () => {
    const db = dbOf(wake('a', { planId: 'plan/1' }));
    expect(await readOpenWakesOfPlan(db, { planId: 'plan/1' })).toEqual({ wakes: [], unreadable: [{ wakeId: id('a'), why: 'plan_missing' }] });
  });

  it('planted: the same wakes, mended, are all returned and none is unreadable', async () => {
    const db = dbOf(wake('a'), wake('b'), wake('c'));
    expect(await readOpenWakesOfPlan(db, { planId: 'plan-1' })).toEqual({ wakes: [wake('a'), wake('b'), wake('c')], unreadable: [] });
  });
});
