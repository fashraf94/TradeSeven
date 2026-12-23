// test/rules/setupScanStore.rules.mjs
//
// Beta task 5.2, session 3 — THE SETUP SCAN'S STORE AND WHOLE NIGHTS AGAINST THE REAL FIRESTORE EMULATOR. Not a security-
// rules test: the store, the run, the read door and the count line through the Admin SDK as in production, so it rides the
// emulator runner, `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default suite. The
// planWakeStore.rules.mjs precedent. What the in-memory double (api/_utils/setupScan/__fixtures__/scanDb.js) only assumes
// is checked here on the real SDK: a create of a document that exists is refused and the others of its batch are made; a
// query for a field that is null finds the documents that hold null; a range and two equalities; the stored facts through
// a mask of dotted paths; an update of two or three fields inside a transaction; the rows and cases as the plan makes them
// are ones the SDK stores and gives back the same; and two runs at once, which only the real SDK serializes.
//
// THE EMULATOR ASKS FOR NO INDEX, so it proves nothing about one: store.test.js pins each query's shape.
//
// The clock is a fixed function; nothing leaves the machine. The file clears what it writes before and after.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of the library is the runtime guard for its import
// graph here too. Never mock it.

import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { FAMILIES } from '../../api/_utils/setupScan/families.js';
import { readCases, readLatestNight, readRow } from '../../api/_utils/setupScan/reader.js';
import { runSetupScan } from '../../api/_utils/setupScan/run.js';
import { storeOf } from '../../api/_utils/setupScan/store.js';
import { DV1_STOCKS, DV1_WORLD } from '../../api/_utils/setupScan/__fixtures__/dv1World.js';
import { MINE, run as oneFamilyOnDouble, stored as storedOnDouble, worldTo } from '../../api/_utils/setupScan/__fixtures__/scanRun.js';
import { keptThrough, morningAfter, NIGHTS, S, STOCKS } from '../../api/_utils/setupScan/__fixtures__/scanWorld.js';
import { EXIT, runCount } from '../../scripts/setup-scan-night.mjs';

const RUN = Date.now().toString(36);
const COLLS = [...MINE, 'dailyBars', 'dailyBarNights', 'dailyRiskFacts', 'dailySplitFiles'];

let app;
let db;
async function clearMine() {
  for (const c of COLLS) {
    for (;;) {
      const snap = await db.collection(c).limit(400).get();
      if (snap.empty) break;
      const batch = db.batch();
      for (const d of snap.docs) batch.delete(d.ref);
      await batch.commit();
    }
  }
}
const all = async (c) => Object.fromEntries((await db.collection(c).get()).docs.map((d) => [d.id, d.data()]));
/** Everything the job stored here, as the double's own text of the same. */
const stored = async () => { const docs = {}; for (const c of MINE) docs[c] = await all(c); return storedOnDouble({ all: (c) => docs[c] }); };
const keep = async (night, world) => { for (const [p, data] of Object.entries(keptThrough(night, world))) await db.doc(p).set(data); };
/** The register whole, as the job has it (session 4: two families), on both sides. */
const runOnDouble = (double, at, extra = {}) => oneFamilyOnDouble(double, at, { families: FAMILIES, ...extra });
const run = async (at, { stocks = STOCKS, ...extra } = {}) => {
  const reports = [];
  const answer = await runSetupScan({ store: storeOf(db, { stocks }), now: () => at, clockMs: () => 0, handlerStartMs: 0, report: (...a) => reports.push(a), ...extra });
  return { answer, reports, tf1: answer.families[0] };
};

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`setupScanStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `setup-scan-store-${RUN}`);
  db = getFirestore(app);
});
beforeEach(clearMine);
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
});

describe('whole nights on the real SDK', () => {
  it('five nights are, field for field, what the in-memory database holds after the same run; a second run writes nothing; the read door and the count line read them', { timeout: 90_000 }, async () => {
    await keep(NIGHTS[4]);
    const at = morningAfter(NIGHTS[4]);
    const { tf1, reports } = await run(at);
    expect([tf1, reports]).toEqual([{ family: 'tf1', status: 'up_to_date', finished: NIGHTS.slice(0, 5), next: null }, []]);
    const double = worldTo(NIGHTS[4]);
    await runOnDouble(double, at);
    const here = await stored();
    expect(here === storedOnDouble(double)).toBe(true);
    expect((await run(at)).tf1).toEqual({ family: 'tf1', status: 'up_to_date', finished: [], next: null });
    expect((await stored()) === here).toBe(true);
    for (const { family } of FAMILIES) {
      expect(await readLatestNight(db, family)).toEqual(await readLatestNight(double, family));
      for (const s of STOCKS) {
        expect(await readRow(db, family, s)).toEqual(await readRow(double, family, s));
        expect(await readCases(db, family, s)).toEqual(await readCases(double, family, s));
      }
    }
    const lines = [];
    expect(await runCount({ argv: [], loadEnv: async () => {}, env: () => ({ FIREBASE_PROJECT_ID: 'demo' }), getDb: async () => db, print: (l) => lines.push(l), now: () => at })).toBe(EXIT.OK);
    expect(lines[2]).toMatch(new RegExp(`^night {7}${NIGHTS[4]}: finished`));
  });
  it('the second family\'s own world (session 4): each kind of row, a case with no target, a stop and its sale, stored and given back the same', { timeout: 90_000 }, async () => {
    await keep(NIGHTS[4], DV1_WORLD);
    const at = morningAfter(NIGHTS[4]);
    const { answer, reports } = await run(at, { stocks: DV1_STOCKS });
    expect([answer.families, reports]).toEqual([FAMILIES.map(({ family }) => ({ family, status: 'up_to_date', finished: NIGHTS.slice(0, 5), next: null })), []]);
    const double = worldTo(NIGHTS[4], DV1_WORLD);
    await runOnDouble(double, at, { stocks: DV1_STOCKS });
    expect((await stored()) === storedOnDouble(double)).toBe(true);
    expect([(await db.doc(`setupScanRows/${S}_ORCL_dv1`).get()).data().failed, (await readCases(db, 'dv1', 'IBM')).notFollowed.length, (await readCases(db, 'dv1', 'CSCO')).finished[0].ending.kind]).toEqual(['below_average', 1, 'stop']);
  });
  it('a night half written by a run that stopped is finished by the next, and is what one run writes', { timeout: 90_000 }, async () => {
    await keep(NIGHTS[1]);
    const at = morningAfter(NIGHTS[1]);
    const store = storeOf(db, { stocks: STOCKS });
    const stops = { ...store, addFillChecks: async () => { throw Object.assign(new Error('gone'), { code: 14 }); } };
    const first = await runSetupScan({ store: stops, now: () => at, clockMs: () => 0, handlerStartMs: 0, report: () => {} });
    expect(first.families[0]).toMatchObject({ status: 'failed', night: NIGHTS[1], step: 'write', code: 14 });
    expect((await readLatestNight(db, 'tf1')).night).toBe(S);
    expect((await run(at)).tf1.finished).toEqual([NIGHTS[1]]);
    const double = worldTo(NIGHTS[1]);
    await runOnDouble(double, at);
    expect((await stored()) === storedOnDouble(double)).toBe(true);
  });
  it('two runs at the same moment: every document is written once, the night is finished once, and it is what one run writes but for the count of refused second writes', { timeout: 90_000 }, async () => {
    await keep(NIGHTS[1]);
    const at = morningAfter(NIGHTS[1]);
    const both = await Promise.all([run(at), run(at)]);
    const statuses = both.map((b) => b.tf1.status);
    // each one finished the nights, or left off at a night the other was writing; the emulator may close one of two transactions that meet
    expect(statuses.every((s) => ['up_to_date', 'finished_by_another', 'refused_twice', 'failed'].includes(s))).toBe(true);
    await run(at); // the schedule's next run
    const double = worldTo(NIGHTS[1]);
    await runOnDouble(double, at);
    const but = (text) => text.replace(/"alreadyHeld":\{[^}]*\}/g, '');
    expect(but(await stored()) === but(storedOnDouble(double))).toBe(true);
  });
});

describe('the store on the real SDK', () => {
  it('a second create is refused by name and changes nothing; the others of its batch are made', async () => {
    const store = storeOf(db);
    expect(await store.createRows([{ id: 'a_tf1', v: 1 }])).toEqual({ refused: [] });
    expect(await store.createRows([{ id: 'a_tf1', v: 2 }, { id: 'b_tf1', v: 2 }])).toEqual({ refused: ['a_tf1'] });
    expect(await all('setupScanRows')).toEqual({ a_tf1: { id: 'a_tf1', v: 1 }, b_tf1: { id: 'b_tf1', v: 2 } });
  });
  it('the unfinished cases of any age are found, a finished or unfollowed old one is not; two additions at once are one', async () => {
    const make = (id, over) => db.doc(`setupScanCases/${id}`).set({ id, symbol: id.split('_')[1], signalSession: id.slice(0, 10), followed: null, notFollowedWhy: null, fillCheck: null, ending: null, ...over });
    await make('2026-12-21_A_tf1', { followed: false });
    await make('2026-10-05_B_tf1', {});
    await make('2026-10-05_C_tf1', { followed: true, fillCheck: {} });
    await make('2026-10-05_D_tf1', { followed: true, fillCheck: {}, ending: {} });
    await make('2026-10-05_E_tf1', { followed: false });
    const store = storeOf(db);
    expect([...(await store.readHeldCases('tf1', '2026-12-03')).keys()].sort()).toEqual(['2026-10-05_B_tf1', '2026-10-05_C_tf1', '2026-12-21_A_tf1']);
    const add = (kind) => store.addEndings([{ id: '2026-10-05_C_tf1', ending: { kind } }]).catch(() => ({ refused: ['closed by the emulator'] }));
    const two = await Promise.all([add('stop'), add('broken')]);
    expect(two.filter((r) => r.refused.length === 0)).toHaveLength(1);
    const { ending } = (await all('setupScanCases'))['2026-10-05_C_tf1'];
    expect(ending.kind).toBe(two[0].refused.length === 0 ? 'stop' : 'broken');
  });
  it('the stored facts come through the mask: the names asked for and no other', async () => {
    await db.doc(`dailyRiskFacts/${S}_AAPL`).set({ session: S, symbol: 'AAPL', facts: { swingRank: 3, swing: { value: 1 }, liquidityTier: 2 } });
    expect([...await storeOf(db).readFacts(S, ['AAPL', 'MSFT'], FAMILIES[0].facts)]).toEqual([['AAPL', { swingRank: 3, liquidityTier: 2 }], ['MSFT', null]]);
  });
});
