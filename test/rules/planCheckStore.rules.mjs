// test/rules/planCheckStore.rules.mjs
//
// Beta task 3.2, session 2 — THE CHECK'S STORE AND A WHOLE MORNING AGAINST THE REAL FIRESTORE EMULATOR. Not a
// security-rules test: the job's run, its store and its readers through the Admin SDK as in production, so it rides the
// emulator runner, `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default
// suite. The planWakeStore.rules.mjs precedent. What the in-memory double (the wake store's, with nested documents)
// only assumes is checked here on the real SDK:
//   - the one transaction reads everything before it writes anything, the ledger's one call included, and the SDK
//     takes it: the wakes' close, the plan, the event entry, the check's record, the update and the ledger together;
//   - every document the store writes is one the SDK stores (no `undefined`, no list inside a list), and it is the
//     SAME document the in-memory database holds for the same morning, field for field;
//   - two runs at the same moment, which only the real SDK serializes: one check, one update, one payment;
//   - the readers' queries (one equality, or two) answer from the SDK.
//
// THE EMULATOR ASKS FOR NO INDEX, so it proves nothing about one: every query here is an equality on one field, or two
// equalities, which the live database answers from its single-field indexes.
//
// The vendor, the model and the search are doubles and the clock a fixed function; nothing leaves the machine and
// nothing is paid. The file clears its collections before and after.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of the job's run is the runtime guard for its
// import graph here too. Never mock it.

import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const F = await import('../../api/_utils/planChecks/__fixtures__/checkNight.js');
const { readCheckOwed, readNightChecks } = await import('../../api/_utils/planChecks/reader.js');
// beta task 3.3: a player's update reads moved to a file of their own that loads no wakes (the same read, the same query)
const { readPlayerUpdates } = await import('../../api/_utils/planChecks/updates.js');
const { readRunningChecks, readAppliedCheck, claimCheck } = await import('../../api/_utils/planChecks/store.js');
const { checkIdOf, updateIdOf, checkOpIdOf } = await import('../../api/_utils/planChecks/model.js');
const { readOpenWakesOfPlan } = await import('../../api/_utils/planWakes/reader.js');
const { runCheckNight, EXIT } = await import('../../scripts/plan-check-night.mjs');

const { NIGHT, MORNING, UID, PLAN_ID, PRICE_WRONG_IF } = F;
const RUN = Date.now().toString(36);
/** What a morning reads (cleared, never compared) and what it writes (compared with the in-memory database's). */
const READ = ['dailyBars', 'dailyBarNights', 'dailyRiskFacts', 'ideaWakeNights'];
const WRITTEN = ['ideaPlans', 'ideaPlanIndex', 'ideaWakes', 'ideaChecks', 'ideaUpdates', 'ideaEvents', 'playerSpend'];
const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const READS_THROUGH = { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'orders for large farm equipment rose again this quarter', line: 'Deere said orders for large farm equipment rose again.' } };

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
/** Every document under the collections a morning writes, subcollections included: path → data. */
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
/** The same morning on the emulator and on the in-memory database, each with its own doubles. */
async function bothMornings(seed, doubles) {
  await put(seed);
  const mem = F.checkDbOf(seed);
  const onSdk = await F.runAt(db, doubles());
  const onMem = await F.runAt(mem, doubles());
  return { onSdk, onMem, mem };
}
/**
 * Two runs at the same moment. Under load THE EMULATOR closes one of two transactions that meet and answers with a
 * message of its own ("Transaction is invalid or closed"), which the SDK does not retry; the live database's own answer
 * to a transaction it dropped is one the SDK does. That run is then made once more, as the schedule's next would be.
 */
const atOnce = (...runs) => Promise.all(runs.map((go) => go().catch((err) => {
  if (!/Transaction is invalid or closed/.test(String(err?.message))) throw err;
  console.warn('[planCheckStore.rules] the emulator closed a transaction: that run was made again');
  return go();
})));

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`planCheckStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `plan-check-store-${RUN}`);
  db = getFirestore(app);
});
beforeEach(clearMine, 120_000);
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
}, 120_000);

describe('a whole morning on the real SDK is the morning the in-memory database holds', () => {
  it('a quiet first check: the answer and every document written are the same, field for field', { timeout: 120_000 }, async () => {
    const { onSdk, onMem, mem } = await bothMornings(F.seedOf(), () => ({}));
    expect(onSdk).toMatchObject({ ok: true, night: NIGHT, woken: 1, outcomes: { applied: 1 }, results: { quiet: 1 }, paidSteps: 0, updatesWritten: 1 });
    expect({ ...onSdk, elapsedMs: 0 }).toEqual({ ...onMem, elapsedMs: 0 });
    const stored = canon(await written());
    expect(Object.keys(stored).sort()).toEqual(Object.keys(fromMemory(mem)).sort());
    expect(stored).toEqual(fromMemory(mem));
    // what was written, by store: the plan and its counter, the wake closed, one check, one update, one event, no ledger
    expect(Object.keys(stored).map((p) => p.split('/')[0]).sort()).toEqual(['ideaChecks', 'ideaEvents', 'ideaPlanIndex', 'ideaPlans', 'ideaUpdates', 'ideaWakes']);
    expect(stored[`ideaChecks/${CHECK_ID}`]).toMatchObject({ state: 'done', applied: true, userId: UID, planId: PLAN_ID, night: NIGHT });
    expect(stored[`ideaUpdates/${updateIdOf(CHECK_ID)}`]).toMatchObject({ userId: UID, planId: PLAN_ID, night: NIGHT, result: 'quiet' });
  });

  it('a paid check: money set aside on the monitoring line before each call and settled after, and the ledger\'s documents are the same too', { timeout: 120_000 }, async () => {
    const doubles = () => ({ vendor: F.vendorOf({ headlines: [F.headlineOf()] }), model: F.modelOf(READS_THROUGH) });
    const { onSdk, onMem, mem } = await bothMornings(F.seedOf(), doubles);
    expect(onSdk).toMatchObject({ outcomes: { applied: 1 }, results: { read_through: 1 }, paidSteps: 2 });
    expect({ ...onSdk, elapsedMs: 0 }).toEqual({ ...onMem, elapsedMs: 0 });
    const stored = canon(await written());
    expect(stored).toEqual(fromMemory(mem));
    for (const step of ['one', 'two']) expect(stored[`playerSpend/${UID}/ops/${checkOpIdOf({ checkId: CHECK_ID, step })}`]).toMatchObject({ state: 'settled', line: 'monitoring', purpose: `check_step_${step}` });
    expect(stored[`playerSpend/${UID}`].open).toEqual({});
    expect(stored[`ideaPlans/${PLAN_ID}`].known.length).toBe(fromMemory(mem)[`ideaPlans/${PLAN_ID}`].known.length);
  });

  it('a plan ended by code: its end, its player\'s counter and the check are one commit the SDK takes', { timeout: 120_000 }, async () => {
    const { onSdk, mem } = await bothMornings(F.seedOf({ plan: F.planOfNight({ wrongIf: PRICE_WRONG_IF }) }), () => ({ model: F.modelOf({}) }));
    expect(onSdk).toMatchObject({ results: { wrong_if: 1 }, plansEnded: 1, paidSteps: 0 });
    const stored = canon(await written());
    expect(stored).toEqual(fromMemory(mem));
    expect(stored[`ideaPlans/${PLAN_ID}`]).toMatchObject({ status: 'ended', ended: { by: 'code', reason: 'wrong_if_price' }, health: { state: 'broken' } });
    expect(stored[`ideaPlanIndex/${UID}`].following).toEqual([]);
  });
});

describe('one plan and one night, on the real SDK', () => {
  it('two runs at the same moment pay once: one check, one update, one event entry, and each step called once between them', { timeout: 120_000 }, async () => {
    await put(F.seedOf());
    const models = [F.modelOf(READS_THROUGH), F.modelOf(READS_THROUGH)];
    const go = (i) => () => F.runAt(db, { runId: `run-${i}`, vendor: F.vendorOf({ headlines: [F.headlineOf()] }), model: models[i] });
    const outs = await atOnce(go(0), go(1));
    expect(outs.map((o) => o.outcomes.applied ?? 0).sort()).toEqual([0, 1]);
    expect(models.flatMap((m) => m.calls.map((c) => c.step)).sort()).toEqual(['one', 'two']);
    const stored = await written();
    const count = (c) => Object.keys(stored).filter((p) => p.startsWith(`${c}/`) && p.split('/').length === 2).length;
    expect([count('ideaChecks'), count('ideaUpdates'), count('ideaEvents')]).toEqual([1, 1, stored[`ideaPlans/${PLAN_ID}`].known.length > 0 ? 2 : 1]);
    expect(Object.keys(stored).filter((p) => p.includes('/ops/')).length).toBe(2);
    expect(stored[`ideaPlans/${PLAN_ID}`].rev).toBe(2);
  });

  it('the same morning run again writes nothing: every document keeps its update time', { timeout: 120_000 }, async () => {
    await put(F.seedOf());
    await F.runAt(db, {});
    const times = async () => Object.fromEntries(await Promise.all(Object.keys(await written()).map(async (p) => [p, (await db.doc(p).get()).updateTime.toDate().toISOString() + (await db.doc(p).get()).updateTime.nanoseconds])));
    const before = await times();
    const again = await F.runAt(db, { at: MORNING + 300_000 });
    expect(again).toMatchObject({ ok: true, woken: 0, started: 0, paidSteps: 0, updatesWritten: 0 });
    expect(await times()).toEqual(before);
    // and a claim on the night's finished check is refused by the store itself
    expect(await claimCheck(db, { planId: PLAN_ID, userId: UID, symbol: 'DE', night: NIGHT, runId: 'run-late', nowIso: new Date(MORNING + 600_000).toISOString() })).toMatchObject({ ok: false, code: 'done', checkId: CHECK_ID, applied: true });
    expect(await times()).toEqual(before);
  });
});

describe('the reads on the real SDK', () => {
  it('before the check: a check is owed for the plan, since its wake\'s night and why; the plan\'s open wakes in one query', { timeout: 120_000 }, async () => {
    await put(F.seedOf());
    const owed = await readCheckOwed(db, { uid: UID, planId: PLAN_ID });
    expect(owed).toMatchObject({ owed: true, since: NIGHT, wakes: 1, unreadable: 0 });
    expect(owed.reasons.length).toBe(1);
    const open = await readOpenWakesOfPlan(db, { planId: PLAN_ID });
    expect(open.wakes.map((w) => w.planId)).toEqual([PLAN_ID]);
    expect(await readOpenWakesOfPlan(db, { planId: 'another-plan' })).toEqual({ wakes: [], unreadable: [] });
    expect(await readRunningChecks(db)).toEqual([]);
  });

  it('after the check: nothing is owed; the player reads their own update and no other player\'s; the night\'s checks and the applied check are found', { timeout: 120_000 }, async () => {
    await put(F.seedOf());
    await F.runAt(db, {});
    expect(await readCheckOwed(db, { uid: UID, planId: PLAN_ID })).toMatchObject({ owed: false, since: null, reasons: [], wakes: 0 });
    const mine = await readPlayerUpdates(db, { uid: UID });
    expect(mine.more).toBe(false);
    expect(mine.updates.map((u) => [u.planId, u.night, u.result])).toEqual([[PLAN_ID, NIGHT, 'quiet']]);
    expect(await readPlayerUpdates(db, { uid: UID, planId: 'another-plan' })).toEqual({ updates: [], more: false });
    expect(await readPlayerUpdates(db, { uid: 'another-player' })).toEqual({ updates: [], more: false });
    expect((await readNightChecks(db, { night: NIGHT })).map((c) => c.checkId)).toEqual([CHECK_ID]);
    expect(await readNightChecks(db, { night: '2026-12-17' })).toEqual([]);
    expect(await readAppliedCheck(db, CHECK_ID)).toMatchObject({ checkId: CHECK_ID });
    expect(await readRunningChecks(db)).toEqual([]);
  });

  it('the night script\'s summary reads the night from the real store, and prints no player, no plan and no line a player reads', { timeout: 120_000 }, async () => {
    await put(F.seedOf());
    await F.runAt(db, {});
    const update = (await written())[`ideaUpdates/${updateIdOf(CHECK_ID)}`];
    const lines = [];
    const exit = await runCheckNight({ argv: [NIGHT], loadEnv: async () => {}, getDb: async () => db, print: (l) => lines.push(String(l)), now: () => new Date(MORNING + 3_600_000) });
    expect(exit).toBe(EXIT.OK);
    const said = lines.join('\n');
    expect(said).toContain(NIGHT);
    for (const never of [UID, PLAN_ID, CHECK_ID, update.line.text]) expect(said).not.toContain(never);
    expect(lines.at(-1)).toMatch(/^LOOK AT/);
  });
});
