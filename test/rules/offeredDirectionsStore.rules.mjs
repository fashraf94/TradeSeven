// test/rules/offeredDirectionsStore.rules.mjs
//
// Pilot build S2 — OFFERED DIRECTIONS' ONE FUNCTION AGAINST THE REAL FIRESTORE EMULATOR. Not a security-rules test: the
// reader through the Admin SDK as in production, so it rides the emulator runner, `npm run test:rules` (firebase
// emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default suite. The setupScanStore.rules.mjs precedent. What the
// in-memory double (api/_utils/offeredDirections/__fixtures__/fakeDb.js) only assumes is checked here on the real SDK:
//   · a query on two equalities, one of them a dotted path, cut to a list of dotted fields, finds the marked stocks' facts
//     and no other (a fact that could not be computed has no such field, and is not found);
//   · a read of two documents under a mask, one of them not there;
//   · a create of a night that exists is refused with the code the reader waits for, and two requests at once leave one
//     document and give the same three.
//
// THE EMULATOR ASKS FOR NO INDEX, so it proves nothing about one: both of the query's fields are single fields with
// automatic indexes, and firestore.indexes.json exempts neither.
//
// The switch is turned on for this file only. The clock is a fixed time; nothing leaves the machine. The file clears what
// it writes before and after.

import { beforeAll, afterAll, beforeEach, describe, it, expect, vi } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { offeredDirectionsFor } from '../../api/_utils/offeredDirections/reader.js';
import { MORNING_AFTER, NIGHT, factDoc, factPath, nightPath, stocksOf, worldOf } from '../../api/_utils/offeredDirections/__fixtures__/world.js';

vi.mock('../../api/_utils/offeredDirections/mode.js', () => ({ OFFERED_DIRECTIONS_MODE: 'on', isOn: (m) => m === 'on', offeredDirectionsIsOn: () => true }));

const RUN = Date.now().toString(36);
const COLLS = ['offeredDirectionNights', 'dailyBars', 'dailyBarNights', 'dailyRiskFacts', 'dailySplitFiles'];
const now = MORNING_AFTER;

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
/** The same stored world on both sides: the in-memory one, and every document of it written to the emulator. */
async function bothWorlds(extra = {}) {
  const w = worldOf({ market: 1.1, moves: { XLE: 6.4, XLK: 2.2, XLU: -1.3 }, marks: { XLF: 9, XLV: 6 } });
  for (const [path, data] of Object.entries(extra)) w.fake.put(path, data);
  for (const path of w.fake.paths()) await db.doc(path).set(w.fake.get(path));
  return w;
}
const storedNight = async () => (await db.doc(nightPath(NIGHT)).get()).data();

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`offeredDirectionsStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `offered-directions-store-${RUN}`);
  db = getFirestore(app);
});
beforeEach(clearMine);
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
});

describe('one night on the real SDK', () => {
  it('the answer and the stored night are, field for field, what the in-memory database gives for the same world', { timeout: 60_000 }, async () => {
    // facts the query must not find: a stock not marked, and one whose fact could not be computed (it has no such field)
    const [plain, uncomputed] = stocksOf('XLK', 2);
    const w = await bothWorlds({
      [factPath(NIGHT, plain)]: factDoc(NIGHT, plain, { beyond: false }),
      [factPath(NIGHT, uncomputed)]: { ...factDoc(NIGHT, uncomputed), facts: { unusualMove: { ok: false, reason: 'too_few_sessions' } } },
    });
    const onDouble = await offeredDirectionsFor({ db: w.db, now });
    const real = await offeredDirectionsFor({ db, now });
    expect(real).toEqual(onDouble);
    expect(real.offered.map((o) => o.whyCode)).toEqual(['sector_move', 'unusual_moves', null]);
    expect(await storedNight()).toEqual(w.fake.get(nightPath(NIGHT)));
    expect((await storedNight()).basis.marks).toMatchObject({ marked: 15, counted: 15 });
  });

  it('the query finds the marked facts only, each cut to the fields the count reads', { timeout: 60_000 }, async () => {
    const [plain] = stocksOf('XLK', 1);
    await bothWorlds({ [factPath(NIGHT, plain)]: factDoc(NIGHT, plain, { beyond: false }) });
    const snap = await db.collection('dailyRiskFacts').where('session', '==', NIGHT).where('facts.unusualMove.beyond', '==', true)
      .select('schemaVersion', 'session', 'symbol', 'facts.unusualMove.ok', 'facts.unusualMove.beyond', 'facts.unusualMove.window').get();
    expect(snap.size).toBe(15);
    for (const d of snap.docs) {
      expect(Object.keys(d.data()).sort()).toEqual(['facts', 'schemaVersion', 'session', 'symbol']);
      expect(Object.keys(d.data().facts)).toEqual(['unusualMove']);
      expect(Object.keys(d.data().facts.unusualMove).sort()).toEqual(['beyond', 'ok', 'window']);
    }
  });

  it('asked again, the stored night answers: the same three, and no second document', { timeout: 60_000 }, async () => {
    await bothWorlds();
    const first = await offeredDirectionsFor({ db, now });
    const before = await storedNight();
    expect(await offeredDirectionsFor({ db, now: new Date('2026-12-23T20:00:00Z') })).toEqual(first);
    expect(await storedNight()).toEqual(before);
    expect((await db.collection('offeredDirectionNights').get()).size).toBe(1);
  });

  it('a create of a night that exists is refused with code 6, the code the reader waits for', { timeout: 60_000 }, async () => {
    await bothWorlds();
    await offeredDirectionsFor({ db, now });
    const refused = await db.doc(nightPath(NIGHT)).create({ night: NIGHT }).then(() => null, (e) => e);
    expect(refused?.code).toBe(6);
  });

  it('two requests at once: one document, and both give the same three', { timeout: 60_000 }, async () => {
    await bothWorlds();
    const [a, b, c] = await Promise.all([offeredDirectionsFor({ db, now }), offeredDirectionsFor({ db, now }), offeredDirectionsFor({ db, now })]);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(a.state).toBe('chosen');
    expect((await db.collection('offeredDirectionNights').get()).size).toBe(1);
  });

  it('the facts are not in: rotation only, and nothing is stored', { timeout: 60_000 }, async () => {
    const w = await bothWorlds();
    await db.doc(`dailyBarNights/${NIGHT}`).set({ status: 'complete' });
    w.fake.put(`dailyBarNights/${NIGHT}`, { status: 'complete' });
    const real = await offeredDirectionsFor({ db, now });
    expect(real).toEqual(await offeredDirectionsFor({ db: w.db, now }));
    expect(real).toMatchObject({ state: 'facts_not_in', missing: ['areas', 'facts_not_computed'] });
    expect((await db.collection('offeredDirectionNights').get()).size).toBe(0);
  });
});
