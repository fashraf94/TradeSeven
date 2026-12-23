// api/_utils/setupScan/run.held.test.js
//
// Beta task 5.2, session 3 — THE NIGHTLY RUN, second part (run.test.js has the first, on the same world): what the plan is
// handed and in what order it is read; a night that waits writes nothing and stops the series; another run in between is
// never written over; and what a person must see is counted and logged.

import { describe, it, expect, vi } from 'vitest';
import { FAMILIES, casesFrom } from './families.js';
import { planNight } from './night.js';
import { runSetupScan } from './run.js';
import { storeOf } from './store.js';
import { sectorFundOf, sessionsBack } from './source.js';
import { factsOf, nightsTo } from './__fixtures__/scanBars.js';
import { makeScanDb } from './__fixtures__/scanDb.js';
import { MINE, reveal, run, stored, worldTo } from './__fixtures__/scanRun.js';
import { BARS, keptThrough, morningAfter, NIGHTS, S, STOCKS, yearlyDocs } from './__fixtures__/scanWorld.js';

// Its longest rows replay dozens of nights (the calendar is slow to ask).
vi.setConfig({ testTimeout: 60_000 });

describe('what the plan is handed', () => {
  /** The family with its plan watched, and the plan's own answer untouched. */
  const watched = (calls) => [{ ...FAMILIES[0], plan: (a) => { const p = planNight(a); calls.push({ ...a, held: structuredClone(a.held), answer: p }); return p; } }];
  it('every stored case or only those the store reads: the same plan, night after night, past the longest case\'s life', async () => {
    const db = worldTo(NIGHTS.at(-1));
    let laggard = null;
    for (const [i, night] of NIGHTS.entries()) {
      if (i > 0 && laggard === null) {
        // a case far older than any schedule, still open: read whatever its age
        const old = db.peek(`setupScanCases/${S}_MSFT_tf1`);
        laggard = { ...old, id: '2026-10-05_MSFT_tf1', signalSession: '2026-10-05', followed: true, fillCheck: { price: 100, fund: { price: 50, source: 'x' } }, independence: { counts: true, eligible: true, first: null, through: '2026-10-21' } };
        db.put(`setupScanCases/${laggard.id}`, laggard);
        db.put('setupScanCases/2026-10-06_MSFT_tf1', { ...laggard, id: '2026-10-06_MSFT_tf1', signalSession: '2026-10-06', ending: { kind: 'stop', session: '2026-10-09' } });
      }
      const store = storeOf(db, { stocks: STOCKS });
      const kept = await store.readHeldCases('tf1', casesFrom(night));
      const all = new Map(Object.entries(db.all('setupScanCases')));
      if (i > 0) expect([kept.has(laggard.id), kept.has('2026-10-06_MSFT_tf1')]).toEqual([true, false]);
      const histories = await store.readHistories([...STOCKS, 'XLK', 'XLF'], sessionsBack(NIGHTS.at(-1), 120), '2026-08-01');
      const plan = (cases) => {
        const held = { rows: new Map(), cases: new Map([...cases].filter(([id]) => id !== laggard?.id)) }; // its outcome is fenced: only the reading of it is held here
        return planNight({ session: night, lastFinished: NIGHTS[i - 1] ?? null, factsSource: 'stored', nights: nightsTo(night), held, outcomes: true, computedAt: 'x', reconstruction: false, funds: histories,
          stocks: STOCKS.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: factsOf(night, { fund: sectorFundOf(symbol) }) })) });
      };
      const p = plan(all);
      expect(plan(kept)).toEqual(p);
      for (const c of p.cases) db.put(`setupScanCases/${c.id}`, c);
      for (const { id, ...f } of [...p.fillChecks, ...p.endings]) db.put(`setupScanCases/${id}`, { ...db.peek(`setupScanCases/${id}`), ...f });
    }
    expect(Object.values(db.all('setupScanCases')).filter((c) => c.ending?.kind === 'time_limit').length).toBeGreaterThan(0);
  });
  it('a stock that left the list with its case open: its bars are handed in, it gets no row, and nothing is reported', async () => {
    const db = worldTo(NIGHTS[1]);
    await run(db, morningAfter(NIGHTS[1]));
    // AAPL as if it had been listed under another name on S and had left the list since
    const gone = { ...db.peek(`setupScanCases/${S}_AAPL_tf1`), id: `${S}_ZZGONE_tf1`, symbol: 'ZZGONE' };
    for (const [path, doc] of Object.entries(yearlyDocs('ZZGONE', BARS.AAPL, [], NIGHTS[5]))) db.put(path, doc);
    db.put(`setupScanCases/${gone.id}`, gone);
    reveal(db, NIGHTS[5]);
    const { tf1, reports } = await run(db, morningAfter(NIGHTS[5]));
    expect([tf1.status, reports]).toEqual(['up_to_date', []]);
    const [left, stayed] = [db.peek(`setupScanCases/${gone.id}`), db.peek(`setupScanCases/${S}_AAPL_tf1`)];
    expect(left.ending).toEqual(stayed.ending);
    expect([left.ending.kind, left.ending.sale.session]).toEqual(['stop', NIGHTS[4]]);
    expect(Object.keys(db.all('setupScanRows')).filter((id) => id.includes('ZZGONE'))).toEqual([]);
    const seen = NIGHTS.slice(2, 6).map((n) => { const { stocks, notHanded } = db.peek(`setupScanNights/${n}_tf1`); return [stocks.handed, stocks.leftTheList, notHanded]; });
    expect(seen).toEqual([[7, 1, 0], [7, 1, 0], [7, 1, 0], [6, 0, 0]]); // through its sale night; ended, it is no longer handed in
  });
  it('its last night cut off after its ending was kept, and finished by the next run: counted as one clean run counts it', async () => {
    const [clean, db] = [worldTo(NIGHTS[1]), worldTo(NIGHTS[1])];
    for (const d of [clean, db]) {
      await run(d, morningAfter(NIGHTS[1]));
      for (const [path, doc] of Object.entries(yearlyDocs('ZZGONE', BARS.AAPL, [], NIGHTS[4]))) d.put(path, doc);
      d.put(`setupScanCases/${S}_ZZGONE_tf1`, { ...d.peek(`setupScanCases/${S}_AAPL_tf1`), id: `${S}_ZZGONE_tf1`, symbol: 'ZZGONE' });
      reveal(d, NIGHTS[4]);
    }
    await run(clean, morningAfter(NIGHTS[4]));
    db.hooks.beforeWrite = (path) => { if (path === `setupScanNights/${NIGHTS[4]}_tf1`) throw new Error('killed'); };
    await run(db, morningAfter(NIGHTS[4]));
    expect(db.peek(`setupScanCases/${S}_ZZGONE_tf1`).ending.kind).toBe('stop');
    db.hooks.beforeWrite = null;
    await run(db, morningAfter(NIGHTS[4]));
    expect(clean.peek(`setupScanNights/${NIGHTS[4]}_tf1`).stocks).toEqual({ handed: 7, listed: 6, leftTheList: 1 });
    expect(stored(db)).toBe(stored(clean));
  });
  it('a stock that moved sector with its case open: the row uses today\'s fund and the case its own, with no refusal', async () => {
    const [db, control] = [worldTo(NIGHTS[1]), worldTo(NIGHTS[1])];
    for (const d of [db, control]) await run(d, morningAfter(NIGHTS[1]));
    const id = `setupScanCases/${S}_AAPL_tf1`;
    const was = db.peek(id);
    db.put(id, { ...was, sectorFund: 'XLF', fillCheck: { ...was.fillCheck, fund: { ...was.fillCheck.fund, symbol: 'XLF', price: 30 } } });
    for (const d of [db, control]) reveal(d, NIGHTS[4]);
    const { reports } = await run(db, morningAfter(NIGHTS[4]));
    await run(control, morningAfter(NIGHTS[4]));
    expect(reports).toEqual([]);
    expect(db.all('setupScanRows')).toEqual(control.all('setupScanRows'));
    expect([db.peek(id).ending.sale.fund.symbol, db.peek(id).ending.sale.fund.move, control.peek(id).ending.sale.fund.symbol]).toEqual(['XLF', 30.3 / 30 - 1, 'XLK']);
    expect(NIGHTS.slice(0, 5).map((n) => db.peek(`setupScanNights/${n}_tf1`).refusedByReason)).toEqual(Array(5).fill({}));
  });
  it('a case kept with a fund that is no fund of today\'s list is read all the same', async () => {
    const db = worldTo(NIGHTS[1]);
    await run(db, morningAfter(NIGHTS[1]));
    const id = `setupScanCases/${S}_AAPL_tf1`;
    const was = db.peek(id);
    db.put(id, { ...was, sectorFund: 'ZZFUND', fillCheck: { ...was.fillCheck, fund: { ...was.fillCheck.fund, symbol: 'ZZFUND' } } });
    reveal(db, NIGHTS[4]);
    for (const [path, doc] of Object.entries(yearlyDocs('ZZFUND', BARS.XLK, [], NIGHTS[4]))) db.put(path, doc);
    const { reports } = await run(db, morningAfter(NIGHTS[4]));
    expect([reports, db.peek(id).ending.sale.fund.symbol, db.peek(id).ending.sale.fund.why]).toEqual([[], 'ZZFUND', null]);
  });
  it('the nights are read before the bars: a night read as complete has its bars in what is read after it', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    const at = (re) => db.log.order.map((l, i) => (re.test(l) ? i : -1)).filter((i) => i >= 0);
    expect(Math.max(...at(/dailyBarNights|dailySplitFiles/))).toBeLessThan(Math.min(...at(/read dailyBars\//)));
    expect(Math.max(...at(/dailyBarNights/))).toBeLessThan(Math.min(...at(/dailyRiskFacts/)));
  });
  it('bars are read once a run, however many nights it does', async () => {
    const reads = async (last) => { const db = worldTo(last); await run(db, morningAfter(last)); return db.log.order.filter((l) => l.startsWith('read dailyBars/')).length; };
    expect(await reads(NIGHTS[5])).toBe(await reads(S));
  });
  it('the time each row was made is read when its night is planned, not when the run began', async () => {
    const db = worldTo(NIGHTS[1]);
    const calls = [];
    let t = morningAfter(NIGHTS[1]).getTime();
    await run(db, null, { families: watched(calls), now: () => new Date((t += 1000)) });
    const made = [...new Set(calls.filter((c) => c.stocks.length > 0).map((c) => c.computedAt))];
    expect(made).toHaveLength(2); // one time a night, whatever the number of its parts
    expect(made[1] > made[0]).toBe(true);
    expect(Object.values(db.all('setupScanRows')).map((r) => r.computedAt)).toEqual([...Array(6).fill(made[0]), ...Array(6).fill(made[1])]);
  });
});

describe('a night that waits', () => {
  const HELD = { held: true, rejected: [], splits: [] };
  /** The world by the morning after NIGHTS[2], with the middle night as `doc` (undefined: not there). */
  const late = (doc) => { const kept = keptThrough(NIGHTS[2]); const path = `dailyBarNights/${NIGHTS[1]}`; if (doc) kept[path] = doc; else delete kept[path]; return makeScanDb(kept); };
  it.each([
    ['no prices yet', undefined, { nightsNotComplete: [NIGHTS[1]], splitAnswersMissing: [], facts: true }],
    ['prices kept in part', { status: 'partial', splits: { held: false } }, { nightsNotComplete: [NIGHTS[1]], splitAnswersMissing: [], facts: true }],
    ['no split answer', { status: 'complete', splits: null, facts: { status: 'complete' } }, { nightsNotComplete: [], splitAnswersMissing: [NIGHTS[1]], facts: false }],
    ['no facts yet', { status: 'complete', splits: HELD }, { nightsNotComplete: [], splitAnswersMissing: [], facts: true }],
  ])('%s: no row and no case, the summary says what for, no later night is tried, and no bar is read for it', async (_n, doc, waitingFor) => {
    const db = late(doc);
    const at = morningAfter(NIGHTS[2]);
    const { tf1, reports, answer } = await run(db, at);
    const counted = { nightsNotComplete: waitingFor.nightsNotComplete.length, splitAnswersMissing: waitingFor.splitAnswersMissing.length, facts: waitingFor.facts };
    expect([answer.ok, tf1, reports]).toEqual([true, { family: 'tf1', status: 'waiting', finished: [S], next: NIGHTS[1], mornings: 1, waitingFor: counted }, []]);
    expect(Object.keys(db.all('setupScanRows')).every((id) => id.startsWith(S))).toBe(true);
    const night = db.peek(`setupScanNights/${NIGHTS[1]}_tf1`);
    expect(night).toMatchObject({ family: 'tf1', night: NIGHTS[1], status: 'waiting', waitingFor: { ...waitingFor, since: at.toISOString(), mornings: 1 } });
    expect([db.peek(`setupScanNights/${NIGHTS[2]}_tf1`), db.peek('setupScanState/tf1').lastFinished]).toEqual([undefined, S]);
    // the same morning's second run finds the same, and reads no bar
    const bars = db.log.order.filter((l) => l.startsWith('read dailyBars/')).length;
    await run(db, new Date(at.getTime() + 3_600_000));
    expect(db.log.order.filter((l) => l.startsWith('read dailyBars/'))).toHaveLength(bars);
    expect(db.peek('setupScanState/tf1').waiting).toEqual({ night: NIGHTS[1], since: at.toISOString(), mornings: 1, lastMorning: at.toISOString().slice(0, 10) });
  });
  it('from the third morning, each run logs one stuck line, and the series says since when; it is never skipped', async () => {
    const db = late(undefined);
    const lines = [];
    for (const [days, hour] of [[1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0]]) {
      const { reports } = await run(db, new Date(morningAfter(NIGHTS[2], days).getTime() + hour * 3_600_000));
      lines.push(reports);
    }
    const since = morningAfter(NIGHTS[2]).toISOString();
    const stuck = (mornings) => [['stuck', { family: 'tf1', night: NIGHTS[1], since, mornings, nightsNotComplete: 1, splitAnswersMissing: 0, facts: true }]];
    expect(lines).toEqual([[], [], [], [], stuck(3), stuck(3), stuck(4)]);
    expect(db.peek('setupScanState/tf1')).toMatchObject({ lastFinished: S, waiting: { night: NIGHTS[1], since, mornings: 4 } });
    expect(Object.keys(db.all('setupScanRows'))).toHaveLength(6);
  });
  it('repaired, it goes on by itself: the same as if nothing had been late, and nothing waits any more', async () => {
    const at = morningAfter(NIGHTS[2]);
    const db = late(undefined);
    await run(db, at);
    reveal(db, NIGHTS[2]);
    expect((await run(db, at)).tf1.finished).toEqual(NIGHTS.slice(1, 3));
    const clean = worldTo(NIGHTS[2]);
    await run(clean, at);
    expect(stored(db)).toBe(stored(clean));
    expect(db.peek('setupScanState/tf1').waiting).toBe(null);
  });
  it('the very first night waits too: the series is there with no finished night, and the floor stands', async () => {
    const db = worldTo('2026-12-18');
    const { tf1 } = await run(db, morningAfter(S));
    expect([tf1.status, tf1.next, tf1.finished]).toEqual(['waiting', S, []]);
    expect(db.peek('setupScanState/tf1')).toMatchObject({ floor: S, lastFinished: null, lastFinishedAt: null, waiting: { night: S, mornings: 1 } });
    reveal(db, S);
    expect((await run(db, morningAfter(S))).tf1.finished).toEqual([S]);
  });
  it('another night waiting later starts its own count', async () => {
    const db = late(undefined);
    for (const days of [1, 2, 3]) await run(db, morningAfter(NIGHTS[2], days));
    const kept = keptThrough(NIGHTS[2]);
    delete kept[`dailyBarNights/${NIGHTS[2]}`];
    db.put(`dailyBarNights/${NIGHTS[1]}`, kept[`dailyBarNights/${NIGHTS[1]}`]);
    const again = makeScanDb({ ...Object.fromEntries(Object.entries(kept)), ...Object.fromEntries(MINE.flatMap((c) => Object.entries(db.all(c)).map(([id, d]) => [`${c}/${id}`, d]))) });
    const { tf1, reports } = await run(again, morningAfter(NIGHTS[2], 4));
    expect([tf1.finished, tf1.next, tf1.mornings, reports]).toEqual([[NIGHTS[1]], NIGHTS[2], 1, []]);
  });
});

describe('another run in between', () => {
  it('a row another run made first is left as it is, counted, and the case is made from it', async () => {
    const db = worldTo(S);
    const id = `setupScanRows/${S}_AAPL_tf1`;
    const other = worldTo(S);
    await run(other, morningAfter(S));
    const theirs = { ...other.peek(id), computedAt: '2026-12-22T11:34:59.000Z' };
    let planted = false;
    db.hooks.beforeWrite = (path) => { if (path === id && !planted) { planted = true; db.put(id, theirs); } };
    const { tf1 } = await run(db, morningAfter(S));
    expect(tf1).toMatchObject({ status: 'up_to_date', finished: [S] });
    expect([db.peek(id), db.peek(`setupScanCases/${S}_AAPL_tf1`).createdAt]).toEqual([theirs, theirs.computedAt]);
    const night = db.peek(`setupScanNights/${S}_tf1`);
    expect([night.alreadyHeld, night.rows.total, night.casesMade]).toEqual([{ rows: 1, cases: 0, fillChecks: 0, endings: 0 }, 6, 5]);
  });
  it('a later night of the run that another run has begun is planned from what that run left: nothing is refused, nothing written twice', async () => {
    const other = worldTo(NIGHTS[1]);
    await run(other, morningAfter(NIGHTS[1]));
    const theirs = Object.entries(other.all('setupScanRows')).filter(([id]) => id.startsWith(NIGHTS[1])).slice(0, 3);
    const db = worldTo(NIGHTS[1]);
    db.hooks.beforeWrite = (path) => { if (path === `setupScanState/tf1`) { db.hooks.beforeWrite = null; for (const [id, r] of theirs) db.put(`setupScanRows/${id}`, r); } };
    expect((await run(db, morningAfter(NIGHTS[1]))).tf1.finished).toEqual([S, NIGHTS[1]]);
    expect(db.peek(`setupScanNights/${NIGHTS[1]}_tf1`).alreadyHeld).toEqual({ rows: 0, cases: 0, fillChecks: 0, endings: 0 });
    expect(stored(db)).toBe(stored(other));
  });
  it('a case, a fill check or an ending another run made first is left as it is, and counted under its own name', async () => {
    const clean = worldTo(NIGHTS[2]);
    await run(clean, morningAfter(NIGHTS[2]));
    const ORCL = `setupScanCases/${S}_ORCL_tf1`;
    const final = clean.peek(ORCL);
    const stamped = '2026-12-22T00:00:00.000Z';
    for (const [kind, on, theirs] of [
      ['cases', S, { ...final, createdAt: stamped, followed: null, fillCheck: null, ending: null }],
      ['fillChecks', NIGHTS[1], { ...final, fillCheck: { ...final.fillCheck, computedAt: stamped }, ending: null }],
      ['endings', NIGHTS[2], { ...final, ending: { ...final.ending, computedAt: stamped } }],
    ]) {
      const db = worldTo(on);
      if (on !== S) await run(db, morningAfter(on === NIGHTS[1] ? S : NIGHTS[1]));
      let planted = false;
      const plant = () => { if (!planted) { planted = true; db.put(ORCL, theirs); } };
      if (kind === 'cases') db.hooks.beforeWrite = (path) => { if (path === ORCL) plant(); };
      else db.hooks.beforeCommit = async (paths) => { if (paths.includes(ORCL)) plant(); };
      const { tf1 } = await run(db, morningAfter(on));
      expect([kind, tf1.status, planted]).toEqual([kind, 'up_to_date', true]);
      expect(db.peek(ORCL)).toEqual(theirs);
      expect(db.peek(`setupScanNights/${on}_tf1`).alreadyHeld).toEqual({ rows: 0, cases: 0, fillChecks: 0, endings: 0, [kind]: 1 });
      // the parts before it were written by the first plan and not planned again: the night's counts are whole all the same
      const counts = ({ stocks, rows, casesMade, fillChecks, endings, refusedByReason, notHanded, entriesNearStop }) => ({ stocks, rows, casesMade, fillChecks, endings, refusedByReason, notHanded, entriesNearStop });
      expect(counts(db.peek(`setupScanNights/${on}_tf1`))).toEqual(counts(clean.peek(`setupScanNights/${on}_tf1`)));
    }
  });
  it('a fill check added late by the first plan is still counted when a later part is refused and the night planned once more', async () => {
    const db = worldTo(NIGHTS[2]);
    // on the second night AAPL's fill check is not planned, as if its case had been refused; the third night adds it
    const families = [{ ...FAMILIES[0], plan: (a) => { const p = planNight(a); return a.session === NIGHTS[1] ? { ...p, fillChecks: p.fillChecks.filter((f) => f.id !== `${S}_AAPL_tf1`) } : p; } }];
    const ORCL = `setupScanCases/${S}_ORCL_tf1`;
    db.hooks.beforeCommit = async (paths) => { const now = db.peek(ORCL); if (paths.includes(ORCL) && now.fillCheck !== null && now.ending === null) db.put(ORCL, { ...now, ending: { kind: 'stop', session: NIGHTS[2], sale: null } }); };
    const { tf1 } = await run(db, morningAfter(NIGHTS[2]), { families });
    expect(tf1.finished).toEqual(NIGHTS.slice(0, 3));
    const night = db.peek(`setupScanNights/${NIGHTS[2]}_tf1`);
    expect([night.alreadyHeld.endings, night.fillChecks.total, db.peek(`setupScanCases/${S}_AAPL_tf1`).fillCheck.session]).toEqual([1, 1, NIGHTS[1]]);
  });
  it('refused a second time, the night is left for the next run, which finishes it', async () => {
    const db = worldTo(S);
    let n = 0;
    const theirs = new Map();
    db.hooks.beforeWrite = (path) => { // each time a case is tried, another run has just made it: rows first, so two plans both meet one
      if (path.startsWith('setupScanCases/') && n < 2 && !theirs.has(path)) { n += 1; theirs.set(path, true); db.put(path, { id: path.split('/')[1], symbol: 'JPM', signalSession: S, followed: false, notFollowedWhy: 'x', fillCheck: null, ending: null, independence: { counts: false } }); }
    };
    const plan = [];
    const slow = [{ ...FAMILIES[0], plan: (a) => { const p = planNight(a); plan.push(p.cases.length); return a.stocks.length === 0 || p.cases.length === 0 ? p : { ...p, cases: p.cases.slice(0, 1) }; } }];
    const { tf1, answer, reports } = await run(db, morningAfter(S), { families: slow });
    expect([answer.ok, tf1, reports]).toEqual([true, { family: 'tf1', status: 'refused_twice', finished: [], next: S }, [['night left unfinished', { family: 'tf1', night: S, why: 'refused_twice' }]]]);
    expect(db.peek('setupScanState/tf1')).toBe(undefined);
    db.hooks.beforeWrite = null;
    expect((await run(db, morningAfter(S))).tf1.finished).toEqual([S]);
  });
  it('refused twice on a later night of the run: said all the same', async () => {
    const db = worldTo(NIGHTS[1]);
    const store = storeOf(db, { stocks: STOCKS });
    const never = { ...store, createRows: async (rows) => (rows[0].session === NIGHTS[1] ? { refused: rows.map((r) => r.id) } : store.createRows(rows)) };
    const { tf1, reports } = await run(db, morningAfter(NIGHTS[1]), { store: never });
    expect([tf1, reports]).toEqual([{ family: 'tf1', status: 'refused_twice', finished: [S], next: NIGHTS[1] }, [['night left unfinished', { family: 'tf1', night: NIGHTS[1], why: 'refused_twice' }]]]);
  });
  it('another run finished the night first: its summary and its last finished night stand', async () => {
    const db = worldTo(S);
    const theirs = { family: 'tf1', lastFinished: S, lastFinishedAt: 'theirs' };
    db.hooks.beforeCommit = async (paths) => { if (paths.includes('setupScanState/tf1') && !db.peek('setupScanState/tf1')) db.put('setupScanState/tf1', theirs); };
    const { tf1, answer, reports } = await run(db, morningAfter(S));
    expect([answer.ok, tf1.status, reports, db.peek('setupScanState/tf1'), db.peek(`setupScanNights/${S}_tf1`)]).toEqual([true, 'finished_by_another', [], theirs, undefined]);
  });
});

describe('what a person must see', () => {
  const twoNights = async () => { const db = worldTo(S); await run(db, morningAfter(S)); return db; };
  it('a case refused by the plan is counted in the summary and logged as an error, and the night is finished all the same', async () => {
    const db = await twoNights();
    for (const [symbol, change] of [['AAPL', (c) => ({ levels: { ...c.levels, rule: 'pullback-resume-levels/v0' } })], ['MSFT', () => ({ sectorFund: 'ZZNONE' })], ['ORCL', () => ({ dueSession: '2027-01-20' })]]) {
      const path = `setupScanCases/${S}_${symbol}_tf1`;
      db.put(path, { ...db.peek(path), ...change(db.peek(path)) });
    }
    reveal(db, NIGHTS[1]);
    const { reports, answer, tf1 } = await run(db, morningAfter(NIGHTS[1]));
    // ZZNONE is asked for and has no bars, so its case is followed with nothing to compare it to: only a fund that was never handed in is refused
    expect(reports).toEqual([['refused', { family: 'tf1', night: NIGHTS[1], byReason: { dates_not_its_schedule: 1, levels_of_another_rule: 1 } }]]);
    expect(db.peek(`setupScanNights/${NIGHTS[1]}_tf1`)).toMatchObject({ refusedByReason: { dates_not_its_schedule: 1, levels_of_another_rule: 1 }, fillChecks: { total: 2, passed: 2 } });
    expect([answer.ok, tf1.finished]).toEqual([true, [NIGHTS[1]]]);
    expect(db.peek(`setupScanCases/${S}_MSFT_tf1`).fillCheck.fund).toMatchObject({ symbol: 'ZZNONE', price: null, why: 'no_price' });
  });
  it('a fund or a stock that was not handed in after all is counted and logged (as if the store had not read it)', async () => {
    const db = await twoNights();
    const path = `setupScanCases/${S}_AAPL_tf1`;
    db.put(path, { ...db.peek(path), sectorFund: 'ZZFUND' });
    const gone = { ...db.peek(`setupScanCases/${S}_MSFT_tf1`), id: `${S}_ZZGONE_tf1`, symbol: 'ZZGONE' };
    db.put(`setupScanCases/${gone.id}`, gone);
    reveal(db, NIGHTS[1]);
    const store = storeOf(db, { stocks: STOCKS });
    const blind = { ...store, readHistories: async (...a) => { const h = await store.readHistories(...a); h.delete('ZZFUND'); h.delete('ZZGONE'); return h; } };
    const reports = [];
    await runSetupScan({ store: blind, now: () => morningAfter(NIGHTS[1]), clockMs: () => 0, handlerStartMs: 0, report: (...a) => reports.push(a) });
    expect(reports).toEqual([['refused', { family: 'tf1', night: NIGHTS[1], byReason: { fund_not_handed: 1 } }], ['not handed', { family: 'tf1', night: NIGHTS[1], count: 1 }]]);
    expect(db.peek(`setupScanNights/${NIGHTS[1]}_tf1`)).toMatchObject({ refusedByReason: { fund_not_handed: 1 }, notHanded: 1 });
  });
  it('the calendar ends: the night is not planned, the run is not ok, and nothing is written', async () => {
    const db = worldTo(S);
    db.put('setupScanState/tf1', { family: 'tf1', lastFinished: '2027-12-14', lastFinishedAt: 'x', waiting: null });
    const { answer, tf1 } = await run(db, new Date('2027-12-16T11:35:00.000Z'));
    expect([answer.ok, tf1]).toEqual([false, { family: 'tf1', status: 'calendar_missing', finished: [], next: '2027-12-15' }]);
    const past = await run(db, new Date('2030-01-05T11:35:00.000Z'));
    expect([past.answer.ok, past.tf1.status, db.log.writes]).toEqual([false, 'calendar_missing', 0]);
  });
});
