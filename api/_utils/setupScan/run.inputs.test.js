// api/_utils/setupScan/run.inputs.test.js
//
// Beta task 5.2, session 3 — THE NIGHTLY RUN, third part (run.test.js and run.held.test.js are the others, on the same
// world): what the run asks its store for and hands to the plan, how it divides its time, and what it keeps of the series
// while a night waits. The review's mutating pass found each of these held by no row.

import { describe, it, expect, vi } from 'vitest';
import { FAMILIES, casesFrom } from './families.js';
import { planNight } from './night.js';
import { lookbackFrom } from './rows.js';
import { sectorFundOf } from './source.js';
import { storeOf } from './store.js';
import { killAt, run, worldTo } from './__fixtures__/scanRun.js';
import { morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

vi.setConfig({ testTimeout: 60_000 });

const family = (plan, over = {}) => ({ ...FAMILIES[0], plan, ...over });
/** A clock the plan moves by what `ms` answers for each part planned. */
function clocked(ms) {
  let t = 0;
  return { clockMs: () => t, wait: (by) => { t += by; }, plan: (a) => { if (a.stocks.length > 0) t += ms(a); return planNight(a); } };
}
/** The store with some of its functions going through `over` first. */
const storeWith = (db, over) => { const store = storeOf(db, { stocks: STOCKS }); return { ...store, ...over(store) }; };

describe('what the run asks for and hands on', () => {
  it('bars and cases from as far back as the OLDEST night to do needs, whichever family it is of', async () => {
    const db = worldTo(NIGHTS[5]);
    const asked = { bars: [], cases: [] };
    const store = storeWith(db, (s) => ({
      readHistories: (symbols, sessions, from) => { asked.bars.push(from); return s.readHistories(symbols, sessions, from); },
      readHeldCases: (f, from) => { asked.cases.push([f, from]); return s.readHeldCases(f, from); },
    }));
    const nothing = () => ({ waitingFor: [], waitingForFacts: false, rows: [], cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] });
    await run(db, morningAfter(NIGHTS[5]), { store, families: [family(nothing, { family: 'zz', firstNight: NIGHTS[5] }), FAMILIES[0]] });
    expect(asked).toEqual({ bars: [lookbackFrom(S)], cases: [['zz', casesFrom(NIGHTS[5])], ['tf1', casesFrom(S)]] });
    expect(lookbackFrom(S) < lookbackFrom(NIGHTS[5]) && casesFrom(S) < casesFrom(NIGHTS[5])).toBe(true); // so the two could differ
  });
  it('each stock is handed its own history, its sector fund\'s and its facts', async () => {
    const seen = {};
    await run(worldTo(S), morningAfter(S), { families: [family((a) => { for (const x of a.stocks) seen[x.symbol] = [x.history?.symbol, x.fundHistory?.symbol, x.facts !== null]; return planNight(a); })] });
    expect(seen).toEqual(Object.fromEntries(STOCKS.map((s) => [s, [s, sectorFundOf(s), true]])));
  });
  it('a setup\'s row kept, its case not, and its stock off the list by the next run: the case is made', async () => {
    const [db, clean] = [worldTo(S), worldTo(S)];
    await run(clean, morningAfter(S));
    killAt(db, 2); // the first part's two rows
    await run(db, morningAfter(S));
    expect([Object.keys(db.all('setupScanRows')), Object.keys(db.all('setupScanCases'))]).toEqual([[`${S}_AAPL_tf1`, `${S}_JPM_tf1`], []]);
    db.hooks.beforeWrite = null;
    const { tf1, reports } = await run(db, morningAfter(S), { stocks: STOCKS.filter((s) => s !== 'AAPL') });
    expect([tf1.finished, reports]).toEqual([[S], []]);
    expect(db.all('setupScanCases')).toEqual(clean.all('setupScanCases'));
    expect(db.peek(`setupScanNights/${S}_tf1`).stocks).toEqual({ handed: 6, listed: 5, leftTheList: 1 });
  });
});

describe('how the run divides its time', () => {
  it('its time is counted from the handler\'s start, not from its own', async () => {
    const at = (handlerStartMs) => run(worldTo(S), morningAfter(S), { clockMs: () => 350_000, handlerStartMs });
    const [late, soon] = [await at(100_000), await at(100_001)];
    expect([late.tf1.status, late.answer.tookMs, soon.tf1.status, soon.answer.tookMs]).toEqual(['out_of_time', 250_000, 'up_to_date', 249_999]);
  });
  it('the run\'s first night is begun however little time is left: it has nothing better to do with it', async () => {
    expect((await run(worldTo(S), morningAfter(S), { clockMs: () => 200_000 })).tf1.finished).toEqual([S]);
  });
  it('the room for the next night is sized by the longest so far, not by the last', async () => {
    const took = { [NIGHTS[0]]: 100_000, [NIGHTS[1]]: 20_000, [NIGHTS[2]]: 10_000 };
    const c = clocked((a) => took[a.session] ?? 10_000);
    const { tf1 } = await run(worldTo(NIGHTS[5]), morningAfter(NIGHTS[5]), { stocksAtOnce: STOCKS.length, clockMs: c.clockMs, families: [family(c.plan)] });
    expect([tf1.status, tf1.finished]).toEqual(['out_of_time', NIGHTS.slice(0, 3)]); // 120 s are left, under 1.25 × 100
  });
  it('the time the bars took, once a run, is no part of what the next night is given', async () => {
    const db = worldTo(NIGHTS[1]);
    const c = clocked(() => 0);
    const store = storeWith(db, (s) => ({ readHistories: (...a) => { c.wait(130_000); return s.readHistories(...a); } }));
    expect((await run(db, morningAfter(NIGHTS[1]), { store, clockMs: c.clockMs })).tf1.finished).toEqual(NIGHTS.slice(0, 2));
  });
  it('out of time inside a later night, one finished: the run did its work, and no error is logged', async () => {
    const db = worldTo(NIGHTS[1]);
    const c = clocked(() => 0);
    const store = storeWith(db, (s) => ({ createRows: (rows) => { if (rows[0].session === NIGHTS[1]) c.wait(260_000); return s.createRows(rows); } }));
    const { tf1, reports } = await run(db, morningAfter(NIGHTS[1]), { store, clockMs: c.clockMs });
    expect([tf1.status, tf1.finished, tf1.next, reports]).toEqual(['out_of_time', [S], NIGHTS[1], []]);
  });
});

describe('the series while a night waits', () => {
  it('it keeps when the last night was finished and by what versions', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    const before = db.peek('setupScanState/tf1');
    await run(db, morningAfter(NIGHTS[1]), { families: [family(planNight, { versions: () => ({ version: 'a later one' }) })] });
    const { lastFinished, lastFinishedAt, versions, waiting, updatedAt } = db.peek('setupScanState/tf1');
    expect({ lastFinished, lastFinishedAt, versions }).toEqual({ lastFinished: S, lastFinishedAt: before.lastFinishedAt, versions: before.versions });
    expect([waiting.night, updatedAt]).toEqual([NIGHTS[1], morningAfter(NIGHTS[1]).toISOString()]);
  });
  it('a night found waiting that another run has finished meanwhile is not told as waiting, and stands', async () => {
    const db = worldTo('2026-12-18');
    const theirs = { family: 'tf1', lastFinished: S };
    let once = false;
    db.hooks.beforeCommit = async () => { if (!once) { once = true; db.put('setupScanState/tf1', theirs); } };
    const { tf1, reports } = await run(db, morningAfter(S));
    expect([tf1, reports, db.peek('setupScanState/tf1'), db.all('setupScanNights')]).toEqual([{ family: 'tf1', status: 'finished_by_another', finished: [], next: S }, [], theirs, {}]);
  });
});
