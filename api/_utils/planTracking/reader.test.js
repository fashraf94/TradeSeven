// api/_utils/planTracking/reader.test.js
//
// THE READ OF ONE PLAN'S TRACKED NUMBERS, through the doors that exist, on an in-memory database: what it reads and how
// many documents, that the nights and a fund two plans share are read once for a tab (and what is not shared), that the
// nights are read before the prices, that the fund is the one the plan kept, that late data is a state, that a gap or a
// split leaves only the line it touches, and that it refuses what it must. It never writes.
//
// The cases of the first rows are typed by hand in the stored case's shape (__fixtures__/tracking.js). The last rows read
// cases the pattern scan's own case functions shaped (the picture's stored worlds), so a field this folder reads is one
// the scan writes. WHAT NO ROW HERE DOES: run the scan's nightly job, or its code that works an ending out from prices.
// In those worlds a case is handed its entry check's result and its ending's kind and day. A row that ran the job would
// make this file a new importer of the scan's folder, which the page of 1 Jan 2027 forbids while the freeze lasts.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PLAYER, S, caseFoundOn, laterWorld, makeScanDb, sessionsAfter } from '../planPicture/__fixtures__/worlds.js';
import { sessionsBetween } from './calendar.js';
import { ENDS, EVENTS, LINE_WHY, NOT_TRACKED_WHY, NO_ADD, STATES, TRACKING_VERSION } from './constants.js';
import { rowTrackingOf } from './reader.js';
import { FUND, after, between, et, iso, kaseOf, stopEnding, waiting } from './__fixtures__/tracking.js';

// the check on a followed plan: its switch is read when it is asked
const flags = vi.hoisted(() => ({ checks: false }));
vi.mock('../../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return flags.checks; } }));
beforeEach(() => { flags.checks = false; });

// how often the latest night is worked out: the door's own function, counted and passed on as it is
const asked = vi.hoisted(() => ({ latest: 0 }));
vi.mock('./source.js', async (original) => {
  const door = await original();
  return { ...door, latestNightOf: (ms) => { asked.latest += 1; return door.latestNightOf(ms); } };
});

/** A number, and that number: a line with no result (null) is never "near 0". */
const near = (got, want) => { expect(typeof got).toBe('number'); expect(got).toBeCloseTo(want, 9); };
const HELD = Object.freeze({ held: true, rejected: [], splits: [] });
const barOf = ([open, close]) => ({ open, high: Math.max(open, close) + 0.4, low: Math.min(open, close) - 0.4, close, volume: 1_234_567 });
/** day → [open, close] for every market day from `from` to `to`: `flat` for both, but for the days named. */
const days = (from, to, flat, named = {}) => Object.fromEntries(between(from, to).map((d) => [d, named[d] ?? [flat, flat]]));
/** One symbol's stored documents, one a year, from day → [open, close]; `splits`: day → the stored split. */
function barDocs(symbol, byDay, splits = {}) {
  const out = {};
  for (const [day, oc] of Object.entries(byDay)) {
    const doc = out[`dailyBars/${symbol}_${day.slice(0, 4)}`] ??= { symbol, bars: {}, splits: {} };
    doc.bars[day] = barOf(oc);
  }
  for (const [day, split] of Object.entries(splits)) out[`dailyBars/${symbol}_${day.slice(0, 4)}`].splits[day] = split;
  return out;
}
/** The nights' documents for a list of market days, each complete with a splits answer that names nothing; `over`: day → a night's own document, or null for none. */
const nightDocs = (list, over = {}) => Object.fromEntries(list.filter((d) => over[d] !== null).map((d) => [`dailyBarNights/${d}`, over[d] ?? { status: 'complete', splits: HELD }]));
/** The scan's own documents for a family: its latest finished night, its cases, and the records of the signal nights named. */
const scanDocs = ({ family = 'tf1', night, cases = [], finished = [] }) => ({
  [`setupScanState/${family}`]: { family, floor: '2026-12-21', lastFinished: night, lastFinishedAt: iso(after(night), 3) },
  ...Object.fromEntries(cases.map((c) => [`setupScanCases/${c.id}`, c])),
  ...Object.fromEntries(finished.map((signal) => [`setupScanNights/${signal}_${family}`, { family, night: signal, status: 'finished', at: iso(after(signal), 3) }])),
});
/** A plan as it is stored, with the fields the Plans tab asks of it while the rule is handed. */
const planDoc = (planId, symbol, { at = iso('2027-01-04', 10), atFollow, ended = null, userId = PLAYER, setup = null, archetype = 'momentum_chaser' } = {}) => ({
  planId, userId, status: ended === null ? 'following' : 'ended', ended, choice: { symbol, at }, archetype, setup,
  ...(atFollow === undefined ? {} : { atFollow }),
});
const KEPT = (over = {}) => ({ family: 'tf1', sectorFund: FUND, until: { day: '2027-03-31', from: 'next_report' }, ...over });

/** The documents a read asked for, by collection, and each path once in the order it was first asked. */
function readsOf(db) {
  const paths = db.log.order.filter((line) => line.startsWith('read ')).map((line) => line.slice(5));
  const by = {};
  for (const path of paths) by[path.split('/')[0]] = (by[path.split('/')[0]] ?? 0) + 1;
  return { paths, by, total: db.log.reads, queries: db.log.queries.map((q) => q.collection) };
}
const readOne = (db, plan, nowMs) => rowTrackingOf(db, { uid: PLAYER, nowMs })(plan);

// ── Astra's example, as it is stored ──
const STOCK_A = days('2027-01-05', '2027-01-19', 0, {
  '2027-01-05': [100, 100], '2027-01-06': [100, 99], '2027-01-07': [98, 97], '2027-01-08': [96, 94], '2027-01-11': [96, 95],
  '2027-01-12': [95, 95], '2027-01-13': [94, 93], '2027-01-14': [93, 92], '2027-01-15': [92, 91], '2027-01-19': [90, 89],
});
const FUND_A = days('2027-01-05', '2027-01-19', 200, { '2027-01-08': [199, 198], '2027-01-19': [204, 203] });
const CASE_A = kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') });
const PLAN_A = planDoc('plan-a', 'NVDA', { atFollow: KEPT({ until: { day: '2027-01-15', from: 'wrong_if_date' } }) });
const NOW_A = et('2027-01-20', 9);
const docsA = (over = {}) => ({
  ...barDocs('NVDA', STOCK_A), ...barDocs('XLK', FUND_A), ...nightDocs(between('2027-01-05', '2027-01-19')),
  ...scanDocs({ night: '2027-01-19', cases: [CASE_A], finished: ['2027-01-05'] }), ...over,
});

describe('one plan, from what is stored', () => {
  it('Astra\'s example through the stored documents: the stock loses 10, the plan ends 5.5 down, and the split says so', async () => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, PLAN_A, NOW_A);
    near(out.lines.plan.result, -5.5);
    near(out.lines.stock.result, -10);
    near(out.lines.fund.result, 2);
    near(out.split.starter, -2.5);
    near(out.split.added, -3);
    expect(out.state).toEqual({ id: STATES.endedOnFollowUntil, day: '2027-01-15', lastOpen: '2027-01-19' });
    expect(out.events.map((e) => [e.kind, e.day, e.price])).toEqual([
      [EVENTS.starterBuy, '2027-01-05', 100], [EVENTS.additionBuy, '2027-01-06', 100], [EVENTS.additionSale, '2027-01-11', 96], [EVENTS.lastSale, '2027-01-19', 90],
    ]);
    expect([out.version, out.archetype, out.family, out.lines.fund.symbol, out.lines.fund.listVersion]).toEqual([TRACKING_VERSION, 'momentum_chaser', 'tf1', 'XLK', 'sector-funds/1']);
    expect(db.log.writes).toBe(0);
  });
  it('what it reads: the stock\'s year, the fund\'s year, two documents a market day, the family\'s state, the stock\'s cases and the night of the case that could add', async () => {
    const db = makeScanDb(docsA());
    await readOne(db, PLAN_A, NOW_A);
    const reads = readsOf(db);
    // ten market days from the first open (5 Jan) to the last open (19 Jan)
    expect(reads.by).toEqual({ dailyBars: 2, dailyBarNights: 10, dailySplitFiles: 10, setupScanState: 1, setupScanCases: 1, setupScanNights: 1 });
    expect(reads.total).toBe(25);
    expect(reads.queries).toEqual(['setupScanCases']);
    expect(reads.paths.filter((p) => p.startsWith('dailyBars/')).sort()).toEqual(['dailyBars/NVDA_2027', 'dailyBars/XLK_2027']);
    expect(reads.paths).toContain('setupScanNights/2027-01-05_tf1');
    expect(db.log.writes).toBe(0);
  });
  it('a plan that ended reads nothing past its last open, however much later it is asked', async () => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, PLAN_A, et('2027-02-10', 9));
    near(out.lines.plan.result, -5.5);
    expect(readsOf(db).by.dailyBarNights).toBe(10);
    expect(readsOf(db).paths).not.toContain('dailyBarNights/2027-01-20');
  });
  it('it reads no clock: the moment is the one it is handed', async () => {
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => { throw new Error('planted: the clock was read'); });
    try {
      const out = await readOne(makeScanDb(docsA()), PLAN_A, NOW_A);
      near(out.lines.plan.result, -5.5);
      // the same stored documents a week earlier: the plan is still running, at 8 Jan's close
      const earlier = await readOne(makeScanDb(docsA()), PLAN_A, et('2027-01-09', 9));
      expect([earlier.asOf, earlier.lines.stock.asOf]).toEqual(['2027-01-08', '2027-01-08']);
      expect(clock).not.toHaveBeenCalled();
    } finally { clock.mockRestore(); }
  });
});

describe('a plan that needs no read is handed none', () => {
  const none = async (plan, nowMs = NOW_A) => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, plan, nowMs);
    expect([db.log.reads, db.log.queries.length, db.log.writes]).toEqual([0, 0, 0]);
    return out;
  };
  it('a plan with no facts kept at its follow: not tracked', async () => {
    expect((await none(planDoc('old', 'NVDA', {}))).state).toEqual({ id: STATES.notTracked, why: 'no_follow_facts' });
    expect((await none(planDoc('old', 'NVDA', { atFollow: null }))).state.id).toBe(STATES.notTracked);
  });
  it('a plan whose first open has not come: waiting for it', async () => {
    const out = await none(PLAN_A, et('2027-01-04', 15));
    expect(out.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-01-05', opened: false });
  });
  it('a plan whose first open has come, and no night since has been decided: waiting, with nothing read', async () => {
    // noon on the first day: the latest night that can be in is the day before it
    const out = await none(PLAN_A, et('2027-01-05', 12));
    expect(out.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-01-05', opened: true });
  });
  it('the morning after the first open\'s day: that night is the first one read, and the numbers stand as of it', async () => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, planDoc('plan-first', 'NVDA', { atFollow: KEPT({ family: null }) }), et('2027-01-06', 9));
    expect([out.state.id, out.asOf, out.lines.stock.asOf, out.lines.fund.asOf]).toEqual([STATES.starterOnlyNoFamily, '2027-01-05', '2027-01-05', '2027-01-05']);
    near(out.lines.stock.result, 0);
    expect(readsOf(db).by).toEqual({ dailyBarNights: 1, dailySplitFiles: 1, dailyBars: 2 });
  });
  it('a plan that ended before any open', async () => {
    const out = await none(planDoc('plan-a', 'NVDA', { atFollow: KEPT(), ended: { at: iso('2027-01-04', 15), by: 'player', reason: 'player_stopped' } }));
    expect(out.state).toEqual({ id: STATES.endedBeforeAnyOpen, by: ENDS.player });
  });
});

describe('only what the plan kept is read', () => {
  it('a plan that kept no family reads nothing of the scan', async () => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, planDoc('plan-a', 'NVDA', { atFollow: KEPT({ family: null }) }), et('2027-01-09', 9));
    expect(readsOf(db).by).toEqual({ dailyBars: 2, dailyBarNights: 4, dailySplitFiles: 4 });
    expect(out.state).toEqual({ id: STATES.starterOnlyNoFamily });
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
  });
  it('a plan that kept no fund reads no fund, and says its fund line has none', async () => {
    const db = makeScanDb(docsA());
    const out = await readOne(db, planDoc('plan-a', 'NVDA', { atFollow: KEPT({ sectorFund: null }) }), et('2027-01-09', 9));
    expect(readsOf(db).paths.filter((p) => p.startsWith('dailyBars/'))).toEqual(['dailyBars/NVDA_2027']);
    expect([out.lines.fund.symbol, out.lines.fund.result, out.lines.fund.why]).toEqual([null, null, LINE_WHY.fundNotKept]);
    expect(out.lines.stock.why).toBe(null);
  });
  it('the fund is the one kept at the follow, never today\'s list: a plan that kept another fund is measured against that one', async () => {
    const kept = { fund: 'XLE', listVersion: 'sector-funds/0' };
    const db = makeScanDb({ ...docsA(), ...barDocs('XLE', days('2027-01-05', '2027-01-19', 80, { '2027-01-08': [80, 88] })) });
    const out = await readOne(db, planDoc('plan-a', 'NVDA', { atFollow: KEPT({ sectorFund: kept }) }), et('2027-01-09', 9));
    expect(readsOf(db).paths.filter((p) => p.startsWith('dailyBars/')).sort()).toEqual(['dailyBars/NVDA_2027', 'dailyBars/XLE_2027']);
    expect([out.lines.fund.symbol, out.lines.fund.listVersion]).toEqual(['XLE', 'sector-funds/0']);
    // 80 at the first open, 88 at 8 Jan's close: ten up, where the technology fund stood at 198 of 200
    near(out.lines.fund.result, 10);
  });
  it('cases found before the follow, covered or never followed ask for no night\'s record', async () => {
    const cases = [
      kaseOf('2027-01-04'), // found the session before the follow's first open, on the follow's own day: it may add
      kaseOf('2027-01-06', { followed: false, notFollowedWhy: 'fill_check', fillCheck: { session: '2027-01-07', failed: ['at_or_below_stop'], result: 'failed' } }),
      kaseOf('2027-01-07', { independence: { counts: false, eligible: true, first: '2027-01-04_NVDA_tf1', through: '2027-02-01' } }),
    ];
    const db = makeScanDb(docsA({ ...scanDocs({ night: '2027-01-19', cases, finished: ['2027-01-04'] }) }));
    const out = await readOne(db, planDoc('plan-a', 'NVDA', { atFollow: KEPT() }), et('2027-01-09', 9));
    // the example's own case document is still stored too: four case documents answer the one query, and one night is asked
    expect(readsOf(db).by.setupScanCases).toBe(4);
    expect(readsOf(db).paths.filter((p) => p.startsWith('setupScanNights/'))).toEqual(['setupScanNights/2027-01-04_tf1', 'setupScanNights/2027-01-05_tf1']);
    expect(out.patterns.map((p) => [p.signalDay, p.why])).toEqual([['2027-01-05', NO_ADD.held], ['2027-01-06', NO_ADD.entryCheckNotPassed], ['2027-01-07', NO_ADD.covered]]);
  });
});

describe('five plans in one tab read: the nights and a shared fund are read once, the family\'s state once for each plan', () => {
  const NOW = et('2027-01-14', 9); // the latest night that can be in is Wednesday 13 Jan
  const held = kaseOf('2027-01-05');
  const jnj = waiting('2027-01-13', { id: '2027-01-13_JNJ_dv1', symbol: 'JNJ' });
  const plans = [
    planDoc('p1', 'NVDA', { at: iso('2027-01-04', 10), atFollow: KEPT() }), // its case added and is held
    planDoc('p2', 'AMD', { at: iso('2027-01-06', 12), atFollow: KEPT() }), // the same fund, no case
    planDoc('p3', 'XOM', { at: iso('2027-01-08', 17), atFollow: KEPT({ family: null, sectorFund: { fund: 'XLE', listVersion: 'sector-funds/1' } }) }),
    planDoc('p4', 'JNJ', { at: iso('2027-01-11', 9), atFollow: KEPT({ family: 'dv1', sectorFund: null }), archetype: 'diversifier' }), // a case found last night
    planDoc('p5', 'KO', { at: iso('2027-01-14', 8), atFollow: KEPT() }), // followed this morning
  ];
  const docs = () => ({
    ...barDocs('NVDA', days('2027-01-05', '2027-01-13', 41.37)), ...barDocs('AMD', days('2027-01-05', '2027-01-13', 17.3)),
    ...barDocs('XOM', days('2027-01-05', '2027-01-13', 103.9)), ...barDocs('JNJ', days('2027-01-05', '2027-01-13', 151.2)),
    ...barDocs('XLK', days('2027-01-05', '2027-01-13', 187.3)), ...barDocs('XLE', days('2027-01-05', '2027-01-13', 88.8)),
    ...nightDocs(between('2027-01-05', '2027-01-13')),
    ...scanDocs({ night: '2027-01-13', cases: [held], finished: ['2027-01-05'] }),
    ...scanDocs({ family: 'dv1', night: '2027-01-13', cases: [jnj], finished: ['2027-01-13'] }),
  });
  it('28 documents for the five: six price documents, two for each of seven market days, and the scan\'s eight', async () => {
    const db = makeScanDb(docs());
    const trackedOf = rowTrackingOf(db, { uid: PLAYER, nowMs: NOW });
    const out = await Promise.all(plans.map((p) => trackedOf(p)));
    expect(out.map((o) => o.state.id)).toEqual([STATES.fullPosition, STATES.starterOnly, STATES.starterOnlyNoFamily, STATES.entryCheckPending, STATES.waitingFirstOpen]);
    const reads = readsOf(db);
    expect(reads.by).toEqual({
      dailyBars: 6, // four stocks and two funds: the technology fund is read once for the two plans that kept it
      dailyBarNights: 7, dailySplitFiles: 7, // 5 to 13 Jan, once for all the plans
      setupScanState: 3, // once a plan that kept a family
      setupScanCases: 2, // one document each for NVDA and JNJ
      setupScanNights: 2, // the night of NVDA's case, and of JNJ's
    });
    // three queries for the stocks' cases; AMD's has no answer, which is billed as one read: 27 documents and that one
    expect(reads.queries).toEqual(['setupScanCases', 'setupScanCases', 'setupScanCases']);
    expect(reads.total).toBe(28);
    expect(reads.paths.filter((p) => p === 'dailyBars/XLK_2027')).toHaveLength(1);
    expect(new Set(reads.paths.filter((p) => p.startsWith('dailyBarNights/'))).size).toBe(7);
    expect(db.log.writes).toBe(0);
  });
  it('nothing is kept between two tab reads: the second reads it all again', async () => {
    const db = makeScanDb(docs());
    for (const _turn of [1, 2]) {
      const trackedOf = rowTrackingOf(db, { uid: PLAYER, nowMs: NOW });
      await Promise.all(plans.map((p) => trackedOf(p)));
    }
    expect(db.log.reads).toBe(56);
  });
  it('the latest night that can be in is worked out once for a tab read, by the first plan that needs it', async () => {
    const db = makeScanDb(docs());
    asked.latest = 0;
    const trackedOf = rowTrackingOf(db, { uid: PLAYER, nowMs: NOW });
    expect(asked.latest).toBe(0); // making the rule works nothing out
    await Promise.all(plans.map((p) => trackedOf(p)));
    expect(asked.latest).toBe(1); // four plans needed it
    // a read whose one plan was followed this morning needs none
    asked.latest = 0;
    expect((await readOne(db, plans[4], NOW)).state.id).toBe(STATES.waitingFirstOpen);
    expect(asked.latest).toBe(0);
  });
  it('one plan that throws leaves the others their numbers', async () => {
    const db = makeScanDb(docs());
    const trackedOf = rowTrackingOf(db, { uid: PLAYER, nowMs: NOW });
    const out = await Promise.allSettled([...plans.slice(0, 2), { ...plans[2], userId: 'someone-else' }, ...plans.slice(3)].map((p) => trackedOf(p)));
    expect(out.map((o) => o.status)).toEqual(['fulfilled', 'fulfilled', 'rejected', 'fulfilled', 'fulfilled']);
  });
});

describe('the nightly job finishes a night while a tab is being read', () => {
  // The job writes a day's bars and only then calls the night complete. Here the last writes of Wednesday 13 Jan land just
  // before the reader's k-th read call, for every k: the numbers are whole as of the 12th or whole as of the 13th, and
  // never say a price is missing that was only late.
  const NOW = et('2027-01-14', 9);
  const plans = [
    planDoc('p1', 'NVDA', { at: iso('2027-01-04', 10), atFollow: KEPT() }),
    planDoc('p2', 'AMD', { at: iso('2027-01-06', 12), atFollow: KEPT({ family: null }) }), // the same fund
  ];
  const world = (to, named = {}) => ({
    ...barDocs('NVDA', days('2027-01-05', to, 41.37, named)), ...barDocs('AMD', days('2027-01-05', to, 17.3, named)), ...barDocs('XLK', days('2027-01-05', to, 187.3, named)),
  });
  const before = () => ({ ...world('2027-01-12'), ...nightDocs(between('2027-01-05', '2027-01-12')), ...scanDocs({ night: '2027-01-12' }) });
  /** The job's last writes for the 13th, in the job's own order: every symbol's bar, and then the night. */
  const land = (db) => {
    for (const [path, doc] of Object.entries(world('2027-01-13', { '2027-01-13': [41.9, 42.3] }))) db.put(path, doc);
    db.put('dailyBarNights/2027-01-13', { status: 'complete', splits: HELD });
  };
  /** The database, with `then` run just before its k-th read call: a getAll, a document's get or a query's get. */
  const landingBefore = (db, k, then) => {
    const seen = { calls: 0 };
    const tick = () => { seen.calls += 1; if (seen.calls === k) then(db); };
    return {
      seen,
      db: {
        getAll: (...refs) => { tick(); return db.getAll(...refs); },
        collection: (name) => ({
          doc: (id) => { const ref = db.collection(name).doc(id); return { ...ref, get: () => { tick(); return ref.get(); } }; },
          where: (...by) => { const query = db.collection(name).where(...by); return { get: () => { tick(); return query.get(); } }; },
        }),
      },
    };
  };
  const readBoth = async (db) => { const trackedOf = rowTrackingOf(db, { uid: PLAYER, nowMs: NOW }); return Promise.all(plans.map((p) => trackedOf(p))); };

  it('wherever the night lands between the reads, each line is whole: as of the day before, or as of that day', async () => {
    const quiet = landingBefore(makeScanDb(before()), 0, land);
    expect((await readBoth(quiet.db)).map((o) => o.lines.stock.asOf)).toEqual(['2027-01-12', '2027-01-12']);
    const calls = quiet.seen.calls;
    expect(calls).toBeGreaterThanOrEqual(5);
    const asOf = [];
    for (let k = 1; k <= calls + 1; k += 1) {
      const store = makeScanDb(before());
      const out = await readBoth(landingBefore(store, k, land).db);
      for (const o of out) {
        expect([o.lines.stock.why, o.lines.fund.why, o.lines.plan.why], `landing before call ${k}`).toEqual([null, null, null]);
        expect(o.lines.fund.asOf, `landing before call ${k}`).toBe(o.lines.stock.asOf);
      }
      // both plans of one tab read stand on the same night of prices
      expect(out[1].lines.stock.asOf, `landing before call ${k}`).toBe(out[0].lines.stock.asOf);
      // the plan with no pattern family walks as far as its prices; the other no further than the scan's own night, the 12th
      expect([out[0].lines.plan.asOf, out[1].lines.plan.asOf], `landing before call ${k}`).toEqual(['2027-01-12', out[1].lines.stock.asOf]);
      asOf.push(out[0].lines.stock.asOf);
      expect(store.log.writes).toBe(0);
    }
    // landed before the first read: the 13th is in. Never landed: the 12th. And every place between is one of the two
    expect(asOf[0]).toBe('2027-01-13');
    expect(asOf.at(-1)).toBe('2027-01-12');
    expect([...new Set(asOf)].sort()).toEqual(['2027-01-12', '2027-01-13']);
  });
  it('the read after it is whole as of that day', async () => {
    const store = makeScanDb(before());
    await readBoth(landingBefore(store, 3, land).db);
    const out = await readBoth(store);
    expect(out.map((o) => [o.lines.stock.asOf, o.lines.fund.asOf, o.lines.stock.why])).toEqual([['2027-01-13', '2027-01-13', null], ['2027-01-13', '2027-01-13', null]]);
    near(out[0].lines.stock.result, 100 * 42.3 / 41.37 - 100);
  });
  it('the order of the reads: the nights and their split answers, and only then a price', async () => {
    const db = makeScanDb(before());
    await readBoth(db);
    const first = (collection) => db.log.order.findIndex((line) => line.startsWith(`read ${collection}/`));
    const last = (collection) => db.log.order.findLastIndex((line) => line.startsWith(`read ${collection}/`));
    expect(first('dailyBarNights')).toBeGreaterThanOrEqual(0);
    expect(last('dailyBarNights')).toBeLessThan(first('dailySplitFiles'));
    expect(last('dailySplitFiles')).toBeLessThan(first('dailyBars'));
  });
});

describe('the plan\'s health by night: while the check on a followed plan is off, an empty history', () => {
  it('a plan that is strained today: the model is handed no history of it, so the addition it made stands as it did', async () => {
    // the tab asks a plan's health and hands it on with the plan; it is today's state, never a history
    const strained = { ...PLAN_A, health: { state: 'strained', at: iso('2027-01-04', 16), reason: 'wrong_if', strainedChecks: 2, calmChecks: 0 } };
    const out = await readOne(makeScanDb(docsA()), strained, NOW_A);
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.additionSale, EVENTS.lastSale]);
    expect(out.patterns).toEqual([]);
    near(out.lines.plan.result, -5.5);
  });
});

describe('what it refuses', () => {
  it('a read made on a day the calendar of record does not hold: not tracked, and nothing is read', async () => {
    const db = makeScanDb({});
    const plan = planDoc('p-late', 'NVDA', { at: '2027-12-27T15:00:00.000Z', atFollow: KEPT({ until: null }) }); // Monday 27 Dec 2027, ten in the morning in New York
    const out = await readOne(db, plan, Date.parse('2028-01-03T15:00:00.000Z'));
    expect(out.state).toEqual({ id: STATES.notTracked, why: NOT_TRACKED_WHY.calendarMissing });
    expect(db.log.reads).toBe(0);
    // the control: the same plan read on the last market day the calendar holds is tracked, and waits for its first price
    const held = await readOne(db, plan, Date.parse('2027-12-31T15:00:00.000Z'));
    expect(held.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-12-28', opened: true });
    expect(db.log.reads).toBeGreaterThan(0);
  });
  it('a plan of another player\'s: a TypeError, and nothing is read', async () => {
    const db = makeScanDb(docsA());
    await expect(readOne(db, { ...PLAN_A, userId: 'someone-else' }, NOW_A)).rejects.toThrow(TypeError);
    await expect(rowTrackingOf(db, { uid: '', nowMs: NOW_A })({ ...PLAN_A, userId: '' })).rejects.toThrow(TypeError);
    await expect(rowTrackingOf(db, { uid: PLAYER, nowMs: NOW_A })(null)).rejects.toThrow(TypeError);
    expect(db.log.reads).toBe(0);
  });
  it('while the check on a followed plan runs, every plan: the health by night is not read yet, so a strained plan is never shown adding', async () => {
    flags.checks = true;
    const db = makeScanDb(docsA());
    await expect(readOne(db, PLAN_A, NOW_A)).rejects.toThrow(/health by night is not read yet/);
    expect(db.log.reads).toBe(0);
    flags.checks = false;
    near((await readOne(db, PLAN_A, NOW_A)).lines.plan.result, -5.5);
  });
  it('a read that fails throws, and the caller takes the row as it is today', async () => {
    const db = makeScanDb(docsA());
    const broken = { ...db, getAll: async () => { throw new Error('planted: the database is away'); } };
    await expect(readOne(broken, PLAN_A, NOW_A)).rejects.toThrow('planted: the database is away');
  });
});

describe('late data is a state, and a gap is a reason', () => {
  const running = planDoc('plan-a', 'NVDA', { atFollow: KEPT() });
  const NOW = et('2027-01-14', 9);
  const world = (over = {}, nights = {}) => makeScanDb({
    ...barDocs('NVDA', days('2027-01-05', '2027-01-13', 41.37, { '2027-01-12': [42.1, 43.3] })), ...barDocs('XLK', days('2027-01-05', '2027-01-13', 187.3)),
    ...nightDocs(between('2027-01-05', '2027-01-13'), nights), ...scanDocs({ night: '2027-01-13' }), ...over,
  });
  it('every night in: the lines stand at the latest night\'s close', async () => {
    const out = await readOne(world(), running, NOW);
    expect([out.asOf, out.lines.plan.asOf, out.lines.stock.asOf, out.lines.fund.asOf]).toEqual(['2027-01-13', '2027-01-13', '2027-01-13', '2027-01-13']);
    expect(out.state).toEqual({ id: STATES.starterOnly });
  });
  it('the latest night is not in yet: the lines stand a day earlier, and nothing is called a gap', async () => {
    for (const late of [{ '2027-01-13': null }, { '2027-01-13': { status: 'partial', splits: HELD } }]) {
      const out = await readOne(world({}, late), running, NOW);
      expect([out.asOf, out.lines.stock.asOf, out.lines.stock.why, out.lines.plan.why]).toEqual(['2027-01-12', '2027-01-12', null, null]);
      near(out.lines.stock.result, (100 / 41.37) * 43.3 - 100);
    }
  });
  it('a night in the middle is not in: the days after it wait too', async () => {
    const out = await readOne(world({}, { '2027-01-08': { status: 'partial', splits: HELD } }), running, NOW);
    expect([out.asOf, out.lines.stock.asOf]).toEqual(['2027-01-07', '2027-01-07']);
  });
  it('the first open\'s own night is not in: waiting for the first open', async () => {
    const out = await readOne(world({}, { '2027-01-05': null }), running, NOW);
    expect(out.state).toEqual({ id: STATES.waitingFirstOpen, firstOpen: '2027-01-05', opened: true });
    expect(out.lines).toBe(null);
  });
  it('the last open\'s night is not in: waiting for the last open, with no final result', async () => {
    const ended = planDoc('plan-a', 'NVDA', { atFollow: KEPT(), ended: { at: iso('2027-01-12', 11), by: 'player', reason: 'player_stopped' } });
    const out = await readOne(world({}, { '2027-01-13': null }), ended, NOW);
    expect(out.state).toEqual({ id: STATES.waitingLastOpen, by: ENDS.player, lastOpen: '2027-01-13', opened: true });
    expect([out.lines.plan.final, out.lines.stock.final, out.lines.stock.asOf]).toEqual([false, false, '2027-01-12']);
    // once it is in, the three lines end at that open
    const done = await readOne(world(), ended, NOW);
    expect(done.state).toEqual({ id: STATES.endedByPlayer, at: iso('2027-01-12', 11), closeDay: null, lastOpen: '2027-01-13' });
    expect([done.lines.plan.final, done.lines.stock.final, done.lines.fund.final]).toEqual([true, true, true]);
  });
  it('the scan has no finished night: the plan\'s line has no result, and the two whole lines stand', async () => {
    const { 'setupScanState/tf1': _gone, ...rest } = { ...scanDocs({ night: '2027-01-13' }) };
    const db = makeScanDb({ ...barDocs('NVDA', days('2027-01-05', '2027-01-13', 41.37)), ...barDocs('XLK', days('2027-01-05', '2027-01-13', 187.3)), ...nightDocs(between('2027-01-05', '2027-01-13')), ...rest });
    const out = await readOne(db, running, NOW);
    expect([out.lines.plan.result, out.lines.plan.why]).toEqual([null, LINE_WHY.casesNotIn]);
    expect([out.lines.stock.why, out.lines.fund.why]).toEqual([null, null]);
  });
  it('the scan is a night behind the prices: the plan\'s line stands a day behind the other two, and says so', async () => {
    const out = await readOne(world({ ...scanDocs({ night: '2027-01-12' }) }), running, NOW);
    expect([out.lines.plan.asOf, out.lines.stock.asOf, out.asOf]).toEqual(['2027-01-12', '2027-01-13', '2027-01-12']);
  });
  it('a night that is in with no bar for the stock: no price, on that day, for the stock\'s two lines only', async () => {
    const { '2027-01-08': _gone, ...gap } = days('2027-01-05', '2027-01-13', 41.37);
    const out = await readOne(world({ ...barDocs('NVDA', gap) }), running, NOW);
    expect([out.lines.stock.why, out.lines.stock.on, out.lines.plan.why, out.lines.plan.on]).toEqual([LINE_WHY.noPrice, '2027-01-08', LINE_WHY.noPrice, '2027-01-08']);
    near(out.lines.fund.result, 0);
  });
  it('a stored split of the stock inside the span: the stock\'s two lines have no result, the fund\'s stands', async () => {
    const out = await readOne(world({ ...barDocs('NVDA', days('2027-01-05', '2027-01-13', 41.37), { '2027-01-08': { ratio: 2, split: '2.000000/1.000000' } }) }), running, NOW);
    expect([out.lines.stock.why, out.lines.stock.on, out.lines.plan.why, out.lines.plan.on]).toEqual([LINE_WHY.split, '2027-01-08', LINE_WHY.split, '2027-01-08']);
    expect(out.lines.fund.why).toBe(null);
  });
  it('a split of the fund alone leaves the stock\'s pair whole', async () => {
    const out = await readOne(world({ ...barDocs('XLK', days('2027-01-05', '2027-01-13', 187.3), { '2027-01-11': { ratio: 2, split: '2.000000/1.000000' } }) }), running, NOW);
    expect([out.lines.fund.result, out.lines.fund.why, out.lines.fund.on]).toEqual([null, LINE_WHY.split, '2027-01-11']);
    expect([out.lines.stock.why, out.lines.plan.why]).toEqual([null, null]);
    near(out.lines.stock.result, 0);
  });
  it('a split on the first open\'s own day is not a break: nothing is compared with the day before it', async () => {
    const out = await readOne(world({ ...barDocs('NVDA', days('2027-01-05', '2027-01-13', 41.37), { '2027-01-05': { ratio: 2, split: '2.000000/1.000000' } }) }), running, NOW);
    expect([out.lines.stock.why, out.lines.plan.why]).toEqual([null, null]);
  });
  it('a night whose splits answer names the stock as unread, or has no answer: the split is not known, and the line says which', async () => {
    const unread = await readOne(world({}, { '2027-01-08': { status: 'complete', splits: { held: true, rejected: ['NVDA'], splits: [] } } }), running, NOW);
    expect([unread.lines.stock.why, unread.lines.stock.on, unread.lines.fund.why]).toEqual([LINE_WHY.splitUnverified, '2027-01-08', null]);
    const unknown = await readOne(world({}, { '2027-01-08': { status: 'complete', splits: null } }), running, NOW);
    expect([unknown.lines.stock.why, unknown.lines.stock.on, unknown.lines.fund.why, unknown.lines.fund.on]).toEqual([LINE_WHY.splitsUnknown, '2027-01-08', LINE_WHY.splitsUnknown, '2027-01-08']);
  });
  it('a date on the list of corporate actions not taken on trust: not trusted, on the first open\'s day too', async () => {
    // CBSH, 1 Dec 2026 (api/_utils/corporateActionsNotTrusted.js); followed on Monday 30 Nov 2026
    const span = sessionsBetween('2026-12-01', '2026-12-04');
    const flat = (price) => Object.fromEntries(span.map((d) => [d, [price, price]]));
    const db = makeScanDb({ ...barDocs('CBSH', flat(51.3)), ...barDocs('XLF', { ...flat(47.7), '2026-12-04': [47.9, 48.654] }), ...nightDocs(span) });
    const plan = planDoc('plan-c', 'CBSH', { at: iso('2026-11-30', 10), atFollow: { family: null, sectorFund: { fund: 'XLF', listVersion: 'sector-funds/1' }, until: null } });
    const out = await readOne(db, plan, et('2026-12-05', 9));
    expect(out.days.firstOpen).toBe('2026-12-01');
    expect([out.lines.stock.why, out.lines.stock.on, out.lines.plan.why, out.lines.plan.on]).toEqual([LINE_WHY.notTrusted, '2026-12-01', LINE_WHY.notTrusted, '2026-12-01']);
    // the date is the stock's, not its fund's: the fund's line is whole, and has moved
    expect([out.lines.fund.why, out.lines.fund.on, out.lines.fund.asOf]).toEqual([null, null, '2026-12-04']);
    near(out.lines.fund.result, (100 / 47.7) * 48.654 - 100);
  });
});

describe('cases shaped by the pattern scan\'s own case functions (their entry check and ending handed in)', () => {
  const FOLLOWED_AT = '2026-12-21T15:00:00.000Z'; // ten in the morning in New York on S, Monday 21 Dec 2026
  const [D1, D2, D3] = sessionsAfter(S, 3);
  const LATER = [[101.3, 102.1], [102.4, 101.7], [101.9, 103.2]];
  const NIGHT_OF_S = { [`setupScanNights/${S}_tf1`]: { family: 'tf1', night: S, status: 'finished', at: '2026-12-22T08:00:00.000Z' } };
  const worldWith = (stage, more = {}) => {
    const kase = caseFoundOn(S, stage);
    const world = laterWorld('T1', {
      later: LATER, docs: { ...kase, ...NIGHT_OF_S, ...more },
      plan: { choice: { symbol: 'AAPL', at: FOLLOWED_AT }, archetype: 'momentum_chaser', setup: null, atFollow: { family: 'tf1', sectorFund: { fund: 'XLK', listVersion: 'sector-funds/1' }, until: null } },
    });
    return { ...world, kase: Object.values(kase)[0] };
  };
  const NOW = Date.parse('2026-12-26T15:00:00.000Z'); // Saturday: the latest night is Thursday 24 Dec

  it('the days of the world: three market days after S, Christmas closed', () => {
    expect([S, D1, D2, D3]).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
  });
  it('a case the scan followed: found on the follow\'s own day, it adds at the first open beside the starter, with its id and its rule version as stored', async () => {
    const { db, plan, kase } = worldWith('followed');
    expect([kase.followed, kase.independence.counts, kase.entrySession, typeof kase.scan]).toEqual([true, true, D1, 'object']);
    const out = await readOne(db, plan, NOW);
    expect(out.events).toEqual([
      { kind: EVENTS.starterBuy, day: D1, price: 101.3, amount: 25 },
      { kind: EVENTS.additionBuy, day: D1, price: 101.3, amount: 75, caseId: kase.id, ruleVersion: kase.scan },
      { kind: EVENTS.scheduledSale, day: kase.saleSessionIfDue, caseId: kase.id, ruleVersion: kase.scan },
    ]);
    expect(out.state).toEqual({ id: STATES.fullPosition, since: D1, scheduledSale: kase.saleSessionIfDue, caseId: kase.id });
    // all 100 in from the first open: the plan's line is the stock's
    near(out.lines.plan.result, (100 / 101.3) * 103.2 - 100);
    expect(out.lines.plan.result).toBe(out.lines.stock.result);
    near(out.lines.fund.result, 0);
    expect([out.asOf, out.exposure.atFull, out.exposure.reachedFull, out.days.until]).toEqual([D3, 1, true, { day: '2027-03-21', from: 'three_months_from_follow' }]);
    expect(db.log.writes).toBe(0);
  });
  it('the same case with no record of its night: it adds nothing, and says the night was late', async () => {
    const { db, plan, kase } = worldWith('followed', { [`setupScanNights/${S}_tf1`]: { family: 'tf1', night: S, status: 'waiting', at: '2026-12-22T08:00:00.000Z' } });
    const out = await readOne(db, plan, NOW);
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy]);
    expect(out.patterns.map((p) => [p.caseId, p.why])).toEqual([[kase.id, NO_ADD.nightLate]]);
  });
  it('a case still waiting for its fill check: the pending state, and the plan\'s line says nothing from its entry on', async () => {
    const { db, plan, kase } = worldWith('waiting');
    expect([kase.followed, kase.fillCheck]).toEqual([null, null]);
    const out = await readOne(db, plan, NOW);
    expect(out.state).toEqual({ id: STATES.entryCheckPending, signalDay: S, entryDay: D1, caseId: kase.id });
    expect([out.lines.plan.result, out.lines.plan.why, out.lines.plan.on]).toEqual([null, LINE_WHY.entryCheckPending, D1]);
    near(out.lines.stock.result, (100 / 101.3) * 103.2 - 100);
  });
  it('the piece is numbers, ids and days: every leaf is a number, a true or false, nothing, a day, a time, a symbol or an id, and it survives being sent', async () => {
    const pieces = [
      await readOne(worldWith('followed').db, worldWith('followed').plan, NOW),
      await readOne(worldWith('waiting').db, worldWith('waiting').plan, NOW),
      await readOne(makeScanDb(docsA()), PLAN_A, NOW_A),
      await readOne(makeScanDb(docsA()), planDoc('old', 'NVDA', {}), NOW_A),
    ];
    const ID = /^[a-z0-9]+([_/.-][a-z0-9]+)*$/;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
    const SYMBOL = /^[A-Z]{1,5}$/;
    const CASE_ID = /^\d{4}-\d{2}-\d{2}_[A-Z]{1,5}_[a-z0-9]+$/;
    const leaves = [];
    const walk = (v, at) => {
      if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
      else if (v !== null && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
      else leaves.push([at, v]);
    };
    pieces.forEach((piece, i) => {
      expect(JSON.parse(JSON.stringify(piece))).toEqual(piece);
      walk(piece, `piece${i}`);
    });
    expect(leaves.length).toBeGreaterThan(150);
    for (const [at, v] of leaves) {
      if (v === null || typeof v === 'boolean') continue;
      if (typeof v === 'number') { expect(Number.isFinite(v), at).toBe(true); continue; }
      expect(typeof v, at).toBe('string');
      expect([ID, DAY, TIME, SYMBOL, CASE_ID].some((re) => re.test(v)), `${at}: ${v}`).toBe(true);
    }
  });
});
