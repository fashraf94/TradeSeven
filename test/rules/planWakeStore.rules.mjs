// test/rules/planWakeStore.rules.mjs
//
// Beta task 3.1 — THE WAKE STORE AND A WHOLE NIGHT AGAINST THE REAL FIRESTORE EMULATOR. Not a security-rules test: the
// store, the run, the request and the reader through the Admin SDK as in production, so it rides the emulator runner,
// `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default suite. The
// dailyBarsStore.rules.mjs precedent. What the in-memory double (api/_utils/planWakes/__fixtures__/wakeDb.js) only
// assumes is checked here on the real SDK: a range on a field inside a map finds the documents that have it and no
// other; `not-in` skips a document with no such field; `getAll` and `tx.getAll` with a field mask of dotted paths; a
// transaction that reads documents and then a query before it writes; the documents as the rules make them are ones the
// SDK stores (no `undefined`, no array inside an array); and two writers at once, which only the real SDK serializes.
//
// THE EMULATOR ASKS FOR NO INDEX, so it proves nothing about one: store.test.js pins each query's shape.
//
// The vendor is a fetch double and the clock a fixed function; nothing leaves the machine. The file clears its four
// collections before and after.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of the library is the runtime guard for its import
// graph here too. Never mock it. The one mock is the switch.

import { beforeAll, afterAll, beforeEach, describe, it, expect, vi } from 'vitest';

vi.mock('../../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true }));

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const S = await import('../../api/_utils/planWakes/store.js');
const { runPlanWake } = await import('../../api/_utils/planWakes/run.js');
const { requestCheck } = await import('../../api/_utils/planWakes/requestStore.js');
const { readWokenPlans, readWokenPlansOf, readWake } = await import('../../api/_utils/planWakes/reader.js');
const { wakeIdOf } = await import('../../api/_utils/planWakes/model.js');
const { runNight, EXIT } = await import('../../scripts/plan-wake-night.mjs');

const RUN = Date.now().toString(36);
const COLLS = ['ideaPlans', 'ideaWakes', 'ideaWakeNights', 'ideaCheckRequests'];
const NIGHT = '2026-12-15';
const FIRST = Date.parse('2026-12-16T11:45:00.000Z');
const SECOND = FIRST + 3_600_000;
const id = (c) => c.repeat(64);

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
const put = async (docs) => { for (const [p, data] of Object.entries(docs)) await db.doc(p).set(data); };

const plan = (planId, patch = {}) => ({
  schema: 'fantasytrades.plan/1', planId, userId: `u-${planId}`, rev: 1, createdAt: '2026-11-13T15:00:00.000Z', status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: '2027-01-20', rule: 'first_check' }, health: { state: 'not_checked', at: null, reason: null }, known: [], research: { fields: { peers: { items: [], dropped: [] } }, notes: 'x' }, words: 'the player\'s own', ...patch,
});
const plans = (...ps) => Object.fromEntries(ps.map((p) => [`ideaPlans/${p.planId}`, p]));
function vendorOf(table, fail = () => false) {
  const asked = [];
  return {
    asked,
    fetchImpl: async (url) => {
      const symbols = new URL(url).searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
      asked.push(symbols);
      if (fail(symbols)) return { ok: false, status: 503, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ earnings: symbols.flatMap((s) => (table[s] ?? []).map((date) => ({ code: `${s}.US`, report_date: date, date: '2026-10-31', before_after_market: 'AfterMarket' }))) }) };
    },
  };
}
const run = (at, vendor, extra = {}) => runPlanWake({
  db, now: () => at, handlerStartMs: at, apiKey: 'test-key', fetchImpl: vendor.fetchImpl, admissionOf: () => 'invited',
  peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: { log() {}, error() {} }, ...extra,
});
/**
 * Two runs at the same moment. Under load THE EMULATOR closes one of two transactions that meet and answers with a message of
 * its own ("Transaction is invalid or closed"), which the SDK does not retry; the live database's own answer to a transaction
 * it dropped is one the SDK does. That run is then made once more, as the schedule's next would be, and it is said.
 */
const atOnce = (...runs) => Promise.all(runs.map((go) => go().catch((err) => {
  if (!/Transaction is invalid or closed/.test(String(err?.message))) throw err;
  console.warn('[planWakeStore.rules] the emulator closed a transaction: that run was made again');
  return go();
})));

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`planWakeStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `plan-wake-store-${RUN}`);
  db = getFirestore(app);
});
beforeEach(clearMine);
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
});

describe('the reads on the real SDK', () => {
  it('by state, by the night opened or withdrawn, and an unknown state: each finds its own and no other', async () => {
    const w = (c, patch) => ({ wakeId: id(c), planId: 'p', userId: 'u', reason: 'check_date', key: { date: NIGHT }, opened: null, withdrawn: null, facts: { big: 1 }, ...patch });
    await put({
      [`ideaWakes/${id('a')}`]: w('a', { state: 'open', opened: { night: NIGHT, late: false, facts: { big: 1 } } }),
      [`ideaWakes/${id('b')}`]: w('b', { state: 'scheduled' }),
      [`ideaWakes/${id('c')}`]: w('c', { state: 'withdrawn', withdrawn: { night: '2026-12-14', why: 'date_gone', detail: { big: 1 } } }),
      [`ideaWakes/${id('d')}`]: w('d', { state: 'closed', opened: { night: '2026-01-05', late: false } }), // before the history
      [`ideaWakes/${id('e')}`]: w('e', { state: 'paused' }),
      [`ideaWakes/${id('f')}`]: (() => { const x = w('f', {}); delete x.state; return x; })(),
    });
    const ids = (list) => list.map((x) => x.id[0]).sort();
    expect(ids(await S.readActiveWakes(db))).toEqual(['a', 'b']);
    const history = await S.readWakeHistory(db, NIGHT);
    expect(ids(history)).toEqual(['a', 'c']);
    // through the mask: the night and the reason, never the facts
    expect(history.find((x) => x.id === id('c')).wake.withdrawn).toEqual({ night: '2026-12-14', why: 'date_gone' });
    expect(JSON.stringify(history)).not.toContain('big');
    expect(ids(await S.readUnknownStates(db))).toEqual(['e']); // a wake with no state at all is not seen (said in the build record)
    expect((await S.readWakesByIds(db, [id('a'), id('9')])).map((x) => x.wake.facts)).toEqual([{ big: 1 }]);
  });
  it('the plans through the mask, a dotted path included; the open requests only', async () => {
    const open = { requestId: 'r', at: 'x', session: NIGHT };
    await put({ ...plans(plan('p-1'), plan('p-2', { status: 'ended' })), 'ideaCheckRequests/p-1': { planId: 'p-1', userId: 'u-p-1', open, recent: [] }, 'ideaCheckRequests/p-2': { planId: 'p-2', userId: 'u-p-2', open: null, recent: [open] } });
    const [followed, ...rest] = await S.readFollowedPlans(db);
    expect(rest).toEqual([]);
    expect(followed.research).toEqual({ fields: { peers: { items: [], dropped: [] } } });
    expect(followed).not.toHaveProperty('words');
    expect((await S.readPlansByIds(db, ['p-2', 'p-9'])).map((p) => [p.planId, p.status])).toEqual([['p-2', 'ended']]);
    expect(await S.readOpenRequests(db)).toEqual([{ planId: 'p-1', userId: 'u-p-1', open, recent: [] }]);
  });
});

describe('a whole night on the real SDK', () => {
  const world = () => put(plans(
    plan('p-date', { nextCheck: { date: NIGHT, rule: 'first_check' } }),
    plan('p-report', { choice: { symbol: 'BBB', option: 'follow' } }),
    plan('p-soon', { choice: { symbol: 'CCC', option: 'follow' } }),
    plan('p-quiet', { choice: { symbol: 'DDD', option: 'follow' } }),
    plan('p-broken', { nextCheck: { date: 'soon' } }),
  ));
  const TABLE = { BBB: [NIGHT], CCC: ['2026-12-17'] };

  it('decided, stored, read back by the reader and the summary script; a second run changes nothing; one check closes the wakes', { timeout: 60_000 }, async () => {
    await world();
    const asked = await requestCheck(db, { uid: 'u-p-date', planId: 'p-date', requestId: 'req-1', nowIso: '2026-12-15T15:00:00.000Z' });
    expect(asked).toMatchObject({ ok: true, replay: false });
    const plansBefore = await all('ideaPlans');
    expect(await run(FIRST, vendorOf(TABLE))).toMatchObject({ ok: true, night: NIGHT, state: 'complete', notApplied: {}, changes: { created: { open: 3, scheduled: 1, not_judged: 1 }, requests: { woken: 1 }, writes: 6 } });
    const woken = await readWokenPlans(db, { night: NIGHT });
    expect(woken).toMatchObject({ ok: true, nightState: 'complete', nightCloseIso: '2026-12-15T21:00:00.000Z', unreadable: [] });
    expect(woken.plans.map((p) => [p.planId, p.reasons])).toEqual([['p-date', ['check_date', 'request']], ['p-report', ['earnings_own']]]);
    expect((await readWokenPlansOf(db, { uid: 'u-p-report', night: NIGHT })).plans.map((p) => p.planId)).toEqual(['p-report']);
    const stored = await readWake(db, woken.plans[1].wakeIds[0]);
    expect(stored.problem).toBe(null);
    expect(stored.wake.facts.earnings.bySymbol.BBB).toEqual({ state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] });
    const lines = [];
    expect(await runNight({ argv: [NIGHT], loadEnv: async () => {}, getDb: async () => db, print: (l) => lines.push(l), now: () => new Date(FIRST) })).toBe(EXIT.OK);
    expect(lines[2]).toBe('plans       read 5: woken 2, not due 2, owner not admitted 0, ended 0, not judged 1');
    const before = JSON.stringify([await all('ideaWakes'), await all('ideaWakeNights'), await all('ideaCheckRequests')]);
    const again = vendorOf(TABLE);
    expect(await run(SECOND, again)).toEqual({ ok: true, night: NIGHT, already: 'complete' });
    expect(again.asked).toEqual([]);
    expect(JSON.stringify([await all('ideaWakes'), await all('ideaWakeNights'), await all('ideaCheckRequests')])).toBe(before);
    // task 3.2's part, beside the plan's own update in one transaction
    const p = woken.plans[0];
    const closed = await db.runTransaction(async (tx) => {
      const c = await S.closeWakesIn(tx, db, { planId: p.planId, wakeIds: p.wakeIds, checkId: 'check-1', night: NIGHT, nowIso: new Date(SECOND).toISOString() });
      if (c.ok) c.write();
      return c;
    });
    expect(closed).toMatchObject({ ok: true, closing: p.wakeIds });
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((x) => x.planId)).toEqual(['p-report']);
    expect(await all('ideaPlans')).toEqual(plansBefore);
  });
  it('every date a heads-up read stays on it with its night, through a withdrawal and a return; two runs at once add a night once (the founder\'s answer of 22 Dec 2026)', { timeout: 60_000 }, async () => {
    await put(plans(plan('p-soon', { choice: { symbol: 'CCC', option: 'follow' } })));
    const wakeId = wakeIdOf({ planId: 'p-soon', reason: 'earnings_own', key: { symbol: 'CCC', date: '2026-12-17' } });
    const morning = (day) => Date.parse(`${day}T11:45:00.000Z`);
    expect(await run(morning('2026-12-15'), vendorOf({ CCC: ['2026-12-17'] }))).toMatchObject({ night: '2026-12-14', state: 'complete', changes: { created: { scheduled: 1 } } });
    expect(await run(morning('2026-12-16'), vendorOf({ CCC: ['2026-12-29'] }))).toMatchObject({ night: NIGHT, state: 'complete', changes: { withdrawn: { date_moved: 1 } } });
    const both = await atOnce(...[0, 7].map((ms) => () => run(morning('2026-12-17') + ms, vendorOf({ CCC: ['2026-12-28'] }))));
    expect(both.map((o) => o.ok)).toEqual([true, true]);
    expect((await all('ideaWakeNights'))['2026-12-16']).toMatchObject({ state: 'complete', notApplied: {} });
    expect(await run(morning('2026-12-18'), vendorOf({ CCC: ['2026-12-17'] }))).toMatchObject({ night: '2026-12-17', state: 'complete', changes: { reinstated: 1, noted: 0 } });
    expect((await readWake(db, wakeId)).wake).toMatchObject({
      state: 'open', withdrawn: null, reinstated: { after: { night: NIGHT, why: 'date_moved' } }, rewakeOf: null, rewakeOfNight: null,
      datesRead: [{ night: '2026-12-14', dates: ['2026-12-17'] }, { night: NIGHT, dates: ['2026-12-29'] }, { night: '2026-12-16', dates: ['2026-12-28'] }, { night: '2026-12-17', dates: ['2026-12-17'] }],
    });
  });
  it('two runs make one wake at the same moment, each with its own answer: made once, both answers kept (the fresh review, F-4)', { timeout: 60_000 }, async () => {
    await put(plans(plan('p-two')));
    const wakeId = wakeIdOf({ planId: 'p-two', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } });
    const make = (iso, dates) => [{ op: 'create', planId: 'p-two', planRev: 1, wakeId, doc: { wakeId, planId: 'p-two', userId: 'u-p-two', planRev: 1, reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' }, state: 'scheduled', createdNight: NIGHT, createdAt: iso, opened: null, datesRead: [{ night: NIGHT, dates }] } }];
    const outs = await Promise.all([S.applyPlanWrites(db, make('2026-12-16T11:45:00.000Z', ['2026-12-17'])), S.applyPlanWrites(db, make('2026-12-16T11:45:00.007Z', ['2026-12-17', '2026-12-30']))]);
    expect(outs.sort()).toEqual(['already', 'applied']);
    const { datesRead } = (await readWake(db, wakeId)).wake;
    expect(datesRead.map((e) => `${e.night} ${e.dates.join()}`).sort()).toEqual([`${NIGHT} 2026-12-17`, `${NIGHT} 2026-12-17,2026-12-30`]);
  });
  it('a failed batch: the night is partial, the second run reads only what is left, and it completes', { timeout: 60_000 }, async () => {
    await put(plans(...Array.from({ length: 35 }, (_, k) => plan(`p-${String(k).padStart(2, '0')}`, { choice: { symbol: `S${String(k).padStart(2, '0')}`, option: 'follow' } }))));
    expect(await run(FIRST, vendorOf({ S31: [NIGHT] }, (s) => s.includes('S31')))).toMatchObject({ state: 'partial', earnings: { state: 'partial', counts: { read: 30, failed: 5 } } });
    expect((await readWokenPlans(db, { night: NIGHT })).nightState).toBe('partial');
    const again = vendorOf({ S31: [NIGHT] });
    expect(await run(SECOND, again)).toMatchObject({ state: 'complete', runs: 2 });
    expect(again.asked).toEqual([['S30', 'S31', 'S32', 'S33', 'S34']]);
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.planId)).toEqual(['p-31']);
    expect((await all('ideaWakeNights'))[NIGHT].pending).toBe(null);
  });
});

describe('two writers at once, on the real transactions', () => {
  it('two runs of one night at the same moment: each wake once, one complete night', { timeout: 60_000 }, async () => {
    await put(plans(...Array.from({ length: 12 }, (_, k) => plan(`p-${k}`, { nextCheck: { date: NIGHT, rule: 'first_check' } }))));
    // each run has its own time, as two deliveries of one schedule do
    const outs = await atOnce(() => run(FIRST, vendorOf({})), () => run(FIRST + 7, vendorOf({})));
    expect(outs.map((o) => o.ok)).toEqual([true, true]);
    // what the other run wrote first is there, not missing: the night is complete with no third run (review B-2)
    expect((await all('ideaWakeNights'))[NIGHT]).toMatchObject({ state: 'complete', notApplied: {} });
    const wakes = await all('ideaWakes');
    expect(Object.keys(wakes).sort()).toEqual(Array.from({ length: 12 }, (_, k) => wakeIdOf({ planId: `p-${k}`, reason: 'check_date', key: { date: NIGHT } })).sort());
    // a write the other run made first is refused, not repeated: the two runs' own counts add up to twelve
    expect(outs.reduce((n, o) => n + (o.changes?.writes ?? 0), 0)).toBe(12);
    // whichever run was last, a run after both finds the night complete or completes it, writing no wake
    await run(SECOND, vendorOf({}));
    expect(await all('ideaWakes')).toEqual(wakes);
    expect((await all('ideaWakeNights'))[NIGHT]).toMatchObject({ state: 'complete', plans: { woken: 12 } });
  });
  it.each([['a plan\'s writes', '/ideaWakes/', SECOND], ['the night\'s document', '/ideaWakeNights/', FIRST]])('saved, and the answer lost on the way back (%s): the SDK runs it again, and it is counted once (review B-2, B-3)', { timeout: 60_000 }, async (_, name, at) => {
    await put(plans(plan('p-1', { nextCheck: { date: NIGHT, rule: 'first_check' } })));
    const real = db.request;
    let lost = 0;
    db.request = async function request(method, req, ...rest) {
      const out = await real.call(this, method, req, ...rest);
      if (method === 'commit' && lost === 0 && (req.writes ?? []).some((x) => (x.update?.name ?? '').includes(name))) { lost += 1; throw Object.assign(new Error('14 UNAVAILABLE: planted'), { code: 14 }); }
      return out;
    };
    // the night's own case is a partial one: a second pass over it would count a second run
    let out;
    try { out = await run(at, vendorOf({}, () => name === '/ideaWakeNights/')); } finally { db.request = real; }
    expect(lost).toBe(1);
    expect(out).toMatchObject({ ok: true, notApplied: {}, runs: 1, changes: { writes: 1 } });
    expect((await all('ideaWakeNights'))[NIGHT]).toMatchObject({ runs: 1, vendorRequests: 1, changes: { writes: 1, created: { open: 1 } } });
    expect(Object.keys(await all('ideaWakes'))).toHaveLength(1);
  });
  it('two "check now" requests at the same moment: one is kept, the other refused', { timeout: 60_000 }, async () => {
    await put(plans(plan('p-1')));
    const ask = (requestId) => requestCheck(db, { uid: 'u-p-1', planId: 'p-1', requestId, nowIso: '2026-12-15T15:00:00.000Z' });
    const outs = await Promise.all([ask('req-a'), ask('req-b')]);
    expect(outs.filter((o) => o.ok)).toHaveLength(1);
    expect(outs.find((o) => !o.ok)).toEqual({ ok: false, code: 'check_request_open' });
    expect((await all('ideaCheckRequests'))['p-1'].open.requestId).toBe(outs.find((o) => o.ok).request.requestId);
  });
  it('the player stops the plan while its writes are being applied: no wake is left on a plan that moved', { timeout: 60_000 }, async () => {
    await put(plans(plan('p-1')));
    const wakeId = wakeIdOf({ planId: 'p-1', reason: 'check_date', key: { date: NIGHT } });
    const writes = [{ op: 'create', planId: 'p-1', planRev: 1, wakeId, doc: { wakeId, planId: 'p-1', userId: 'u-p-1', state: 'open' } }];
    const [outcome] = await Promise.all([S.applyPlanWrites(db, writes), db.doc('ideaPlans/p-1').update({ rev: 2, status: 'ended' })]);
    const wakes = Object.keys(await all('ideaWakes'));
    // either order is a real one: applied while the plan was as decided, or refused whole
    expect(['applied', 'rev_moved']).toContain(outcome);
    expect(wakes).toEqual(outcome === 'applied' ? [wakeId] : []);
    expect(await S.applyPlanWrites(db, [{ ...writes[0], wakeId: id('a'), doc: { ...writes[0].doc, wakeId: id('a') } }])).toBe('rev_moved');
    expect(Object.keys(await all('ideaWakes'))).toEqual(wakes);
  });
});
