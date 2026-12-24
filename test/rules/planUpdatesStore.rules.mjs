// test/rules/planUpdatesStore.rules.mjs
//
// Beta task 3.3, the update panel — THE PANEL'S READ AND THE PLAYER'S FOUR ANSWERS AGAINST THE REAL FIRESTORE EMULATOR.
// Not a security-rules test: the panel's reader and its store through the Admin SDK as in production, so it rides the
// emulator runner, `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default
// suite. The planCheckStore.rules.mjs precedent. What the in-memory double only assumes is checked here on the real SDK:
//   - each answer's one transaction reads everything before it writes, and the SDK takes it;
//   - every document an answer writes is one the SDK stores, and it is the SAME document the in-memory database holds
//     after the same answers, field for field;
//   - two of the same answer at the same moment, which only the real SDK serializes: one entry, and a plan stopped once;
//   - the panel's read (one equality query, documents by id, one getAll) answers from the SDK as from the double.
//
// THE EMULATOR ASKS FOR NO INDEX, so it proves nothing about one: the panel's only query is an equality on one field.
//
// The update each answer names is the one the REAL nightly job stored (the check's fixture night). The vendor, the model
// and the search are doubles and the clock a fixed value; nothing leaves the machine and nothing is paid. The two
// switches a request needs are doubles too, read when asked. The file clears its collections before and after.

import { beforeAll, afterAll, beforeEach, describe, it, expect, vi } from 'vitest';

// the check's and the wakes' switches (both off as shipped): a request for a check is open only while both are on
const state = vi.hoisted(() => ({ checks: false, wakes: false }));
vi.mock('../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return state.checks; } }));
vi.mock('../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return state.wakes; } }));

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const F = await import('../../api/_utils/planChecks/__fixtures__/checkNight.js');
const { IDEA_EVENTS_COLLECTION, eventIdOf } = await import('../../api/_utils/ideaEvents/model.js');
const { readPanel } = await import('../../api/_utils/planUpdates/reader.js');
const { askAgain, keepUpdate, markUpdate, stopFromPanel } = await import('../../api/_utils/planUpdates/store.js');

const { UID, PLAN_ID } = F;
const RUN = Date.now().toString(36);
const NOW = '2026-12-21T15:00:00.000Z'; // Monday 21 Dec, 10 AM in New York: a market day
const SESSION = `sharedResearchSessions/${PLAN_ID}`;
const PLAN = `ideaPlans/${PLAN_ID}`;
const REQUEST = `ideaCheckRequests/${PLAN_ID}`;
/** What the night and the panel read (cleared, never compared) and what the job and the answers write (compared). */
const READ = ['dailyBars', 'dailyBarNights', 'dailyRiskFacts', 'dailySplitFiles', 'ideaWakeNights', 'agents'];
const WRITTEN = ['ideaPlans', 'ideaPlanIndex', 'ideaWakes', 'ideaChecks', 'ideaUpdates', IDEA_EVENTS_COLLECTION, 'ideaCheckRequests', 'sharedResearchSessions', 'playerSpend'];

let app;
let db;
async function clearMine() {
  for (const c of [...READ, ...WRITTEN, 'playerSpendConfig']) {
    for (const ref of await db.collection(c).listDocuments()) await db.recursiveDelete(ref);
  }
}
async function put(docs) {
  const entries = Object.entries(docs);
  for (let i = 0; i < entries.length; i += 60) {
    const batch = db.batch();
    for (const [p, data] of entries.slice(i, i + 60)) batch.set(db.doc(p), data);
    await batch.commit();
  }
}
/** Every document under the collections the job and the answers write, subcollections included: path → data. */
async function written() {
  const out = {};
  const walk = async (cols) => {
    for (const col of cols) {
      for (const ref of await col.listDocuments()) {
        const snap = await ref.get();
        if (snap.exists) out[ref.path] = snap.data();
        await walk(await ref.listCollections());
      }
    }
  };
  await walk(WRITTEN.map((c) => db.collection(c)));
  return out;
}
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v !== null && typeof v === 'object' && v.constructor === Object
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const fromMemory = (mem) => canon(Object.fromEntries(Object.entries(mem.everything()).filter(([p]) => WRITTEN.includes(p.split('/')[0]))));
/** The stores hold the same documents, field for field. */
const sameStores = async (mem) => {
  const stored = canon(await written());
  expect(Object.keys(stored).sort()).toEqual(Object.keys(fromMemory(mem)).sort());
  expect(stored).toEqual(fromMemory(mem));
  return stored;
};
/**
 * The check's fixture night after the real job ran it, on the emulator and on the in-memory database, with the plan's
 * form session. `on`: each call is made on the emulator and then on the double; the two answers come back together.
 */
async function world() {
  const seed = F.seedOf({ more: { [SESSION]: { userId: UID, status: 'completed', sessionId: PLAN_ID } } });
  await put(seed);
  const mem = F.checkDbOf(seed);
  const onSdk = await F.runAt(db, {});
  const onMem = await F.runAt(mem, {});
  if (onSdk.updatesWritten !== 1 || onMem.updatesWritten !== 1) throw new Error('planUpdatesStore: the job stored no update');
  const update = Object.values(mem.all('ideaUpdates'))[0];
  const idOf = (kind, variant = null) => eventIdOf({ sessionId: PLAN_ID, kind, stepId: update.updateId, attempt: update.at, variant });
  const on = async (call) => [await call(db), await call(mem)];
  return { mem, update, idOf, on, base: { uid: UID, planId: PLAN_ID, updateId: update.updateId, nowIso: NOW } };
}
const playerEntries = (stored) => Object.entries(stored).filter(([p, e]) => p.startsWith(`${IDEA_EVENTS_COLLECTION}/`) && e.by === 'player').map(([, e]) => e);
/**
 * Two calls at the same moment. Under load THE EMULATOR closes one of two transactions that meet and answers with a
 * message of its own ("Transaction is invalid or closed"), which the SDK does not retry; the live database's own answer
 * to a transaction it dropped is one the SDK does. That call is then made once more, as a second tap would be.
 */
const atOnce = (...calls) => Promise.all(calls.map((go) => go().catch((err) => {
  if (!/Transaction is invalid or closed/.test(String(err?.message))) throw err;
  console.warn('[planUpdatesStore.rules] the emulator closed a transaction: that call was made again');
  return go();
})));

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`planUpdatesStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `plan-updates-store-${RUN}`);
  db = getFirestore(app);
});
beforeEach(async () => { Object.assign(state, { checks: false, wakes: false }); await clearMine(); }, 120_000);
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
}, 120_000);

describe('the panel\'s read on the real SDK is the read the in-memory database gives', () => {
  it('after a quiet first check, with the switches off and on: the same panel, and the read writes nothing', { timeout: 120_000 }, async () => {
    const { mem, update, on } = await world();
    const before = await sameStores(mem);
    for (const open of [false, true]) {
      Object.assign(state, { checks: open, wakes: open });
      const [sdk, double] = await on((d) => readPanel(d, { uid: UID, planId: PLAN_ID, nowMs: Date.parse(NOW) }));
      expect(sdk).toEqual(double);
      expect(sdk).toMatchObject({ planId: PLAN_ID, following: true, check: { code: 'quiet', on: open }, update: { updateId: update.updateId, result: 'quiet', current: true, mark: null, answers: [] }, actions: { keep: true, again: open, stop: true } });
    }
    expect(canon(await written())).toEqual(before);
    // another player's read of the same plan is refused as a missing plan is, on the SDK too
    await expect(readPanel(db, { uid: 'another-player', planId: PLAN_ID, nowMs: Date.parse(NOW) })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
  });
});

describe('Keep and the mark on the real SDK', () => {
  it('Keep: one entry, the same document the double holds; again, nothing more; the panel then shows the answer', { timeout: 120_000 }, async () => {
    const { mem, idOf, on, base } = await world();
    expect(await on((d) => keepUpdate(d, base))).toEqual([{ saved: true, replay: false, ended: false, mark: null }, { saved: true, replay: false, ended: false, mark: null }]);
    const stored = await sameStores(mem);
    expect(playerEntries(stored).map((e) => [e.entryId, e.kind, e.detail.answer])).toEqual([[idOf('update_answered', 'keep'), 'update_answered', 'keep']]);
    expect(await on((d) => keepUpdate(d, { ...base, nowIso: '2026-12-22T15:00:00.000Z' }))).toEqual([{ saved: true, replay: true, ended: false, mark: null }, { saved: true, replay: true, ended: false, mark: null }]);
    expect(await sameStores(mem)).toEqual(stored);
    const [sdk, double] = await on((d) => readPanel(d, { uid: UID, planId: PLAN_ID, nowMs: Date.parse(NOW) }));
    expect(sdk).toEqual(double);
    expect(sdk.update.answers).toEqual(['keep']);
  });

  it('two Keeps at the same moment: one entry, and one of the two is told it was already there', { timeout: 120_000 }, async () => {
    const { base } = await world();
    const answers = await atOnce(() => keepUpdate(db, base), () => keepUpdate(db, base));
    expect(answers.map((a) => a.saved)).toEqual([true, true]);
    expect(answers.map((a) => a.replay).sort()).toEqual([false, true]);
    expect(playerEntries(await written())).toHaveLength(1);
  });

  it('the mark: the first one stands, on the SDK as on the double', { timeout: 120_000 }, async () => {
    const { mem, idOf, on, base } = await world();
    expect(await on((d) => markUpdate(d, { ...base, mark: 'useful' }))).toEqual([{ saved: true, replay: false, ended: false, mark: 'useful' }, { saved: true, replay: false, ended: false, mark: 'useful' }]);
    expect(await on((d) => markUpdate(d, { ...base, mark: 'not_useful' }))).toEqual([{ saved: true, replay: true, ended: false, mark: 'useful' }, { saved: true, replay: true, ended: false, mark: 'useful' }]);
    const stored = await sameStores(mem);
    expect(playerEntries(stored).map((e) => [e.entryId, e.kind, e.detail.mark])).toEqual([[idOf('player_marked'), 'player_marked', 'useful']]);
    // another player's call names the same ids and opens nothing
    await expect(markUpdate(db, { ...base, uid: 'another-player', mark: 'useful' })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
    expect(canon(await written())).toEqual(stored);
  });
});

describe('Check again on the real SDK', () => {
  it('while requests are closed nothing is written; open, the wakes\' own request and the answer\'s entry, the same documents as the double\'s; the same press again adds nothing', { timeout: 120_000 }, async () => {
    const { mem, idOf, on, base } = await world();
    const before = await sameStores(mem);
    const [closedSdk, closedDouble] = await on((d) => askAgain(d, { ...base, requestId: 'press-1' }));
    expect(closedSdk).toEqual(closedDouble);
    expect(closedSdk).toMatchObject({ state: 'off', saved: false });
    expect(await sameStores(mem)).toEqual(before);

    Object.assign(state, { checks: true, wakes: true });
    const [sdk, double] = await on((d) => askAgain(d, { ...base, requestId: 'press-1' }));
    expect(sdk).toEqual(double);
    expect(sdk).toMatchObject({ state: 'sent', saved: true, replay: false });
    const stored = await sameStores(mem);
    expect(Object.keys(stored)).toContain(REQUEST);
    expect(playerEntries(stored).map((e) => [e.entryId, e.detail.answer])).toEqual([[idOf('update_answered', 'check_again'), 'check_again']]);
    // the plan is as it was: a request changes no plan
    expect(stored[PLAN]).toEqual(before[PLAN]);

    const [againSdk, againDouble] = await on((d) => askAgain(d, { ...base, requestId: 'press-1' }));
    expect(againSdk).toEqual(againDouble);
    const [otherSdk, otherDouble] = await on((d) => askAgain(d, { ...base, requestId: 'press-2' }));
    expect(otherSdk).toEqual(otherDouble);
    expect(otherSdk.state).toBe('open');
    expect(await sameStores(mem)).toEqual(stored);
  });
});

describe('Stop on the real SDK', () => {
  it('the plan\'s end, its counter and the two entries are one commit the SDK takes, the same documents as the double\'s; a second Stop and a later Keep write nothing', { timeout: 120_000 }, async () => {
    const { mem, idOf, on, base } = await world();
    const rev = mem.peek(PLAN).rev;
    const [sdk, double] = await on((d) => stopFromPanel(d, { ...base, rev }));
    expect(canon(sdk)).toEqual(canon(double));
    expect(sdk).toMatchObject({ replay: false, plan: { status: 'ended', ended: { by: 'player' } } });
    const stored = await sameStores(mem);
    expect(playerEntries(stored).map((e) => e.kind).sort()).toEqual(['plan_stopped', 'update_answered']);
    expect(stored[`${IDEA_EVENTS_COLLECTION}/${idOf('update_answered', 'stop')}`]).toMatchObject({ kind: 'update_answered', detail: { answer: 'stop' } });

    const [again, againDouble] = await on((d) => stopFromPanel(d, { ...base, rev }));
    expect(canon(again)).toEqual(canon(againDouble));
    expect(again.replay).toBe(true);
    expect(await on((d) => keepUpdate(d, base))).toEqual([{ saved: false, replay: false, ended: true, mark: null }, { saved: false, replay: false, ended: true, mark: null }]);
    expect(await sameStores(mem)).toEqual(stored);
  });

  it('two Stops at the same moment: the plan is stopped once, with one entry of each kind', { timeout: 120_000 }, async () => {
    const { mem, base } = await world();
    const rev = mem.peek(PLAN).rev;
    const answers = await atOnce(() => stopFromPanel(db, { ...base, rev }), () => stopFromPanel(db, { ...base, rev }));
    expect(answers.map((a) => a.replay).sort()).toEqual([false, true]);
    const stored = canon(await written());
    expect(stored[PLAN]).toMatchObject({ status: 'ended', rev: rev + 1 });
    expect(playerEntries(stored).map((e) => e.kind).sort()).toEqual(['plan_stopped', 'update_answered']);
  });
});
