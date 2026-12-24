// api/_utils/planChecks/store.test.js
//
// THE CHECK'S STORE, FUNCTION BY FUNCTION (beta task 3.2, session 2). The job's end-to-end rows are in run.test.js; these
// are the store's own answers, each state of a check's document one at a time: the claim, a step set aside, a step
// settled, a late wake closed, a check closed as not applied, and the three small reads. The database is the wake
// store's in-memory one; the ledger, the wake store and the event log are the real modules.

import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  checkRefOf, updateRefOf, storableOf, storableProblemOf, storedSheetOf, claimCheck, reserveStep, settleStep, closeLateWakes, finishCheck,
  readCheckDoc, readAppliedCheck, readRunningChecks,
} from './store.js';
import { checkReservationOf, checkSettlementOf, stepMadeOf } from './spend.js';
import { CHECK_RUN_SCHEMA_ID, CLAIM_STALE_MS, CHECK_NOT_APPLIED_CODES, IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION, checkIdOf, checkOpIdOf, updateIdOf } from './model.js';
import { NIGHT, MORNING, UID, PLAN_ID, seedOf, checkDbOf, runAt, planOfNight, wakesAfter, moveFactOf } from './__fixtures__/checkNight.js';
import { runChain } from './replay.js';
import { REPLAY_CASES } from './__fixtures__/replayCases.js';

afterEach(() => { vi.restoreAllMocks(); });

const iso = (ms) => new Date(ms).toISOString();
const NOW = iso(MORNING);
const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const CLAIM = { planId: PLAN_ID, userId: UID, symbol: 'DE', night: NIGHT, runId: 'run-a', nowIso: NOW };
const docOf = (db) => db.peek(`${IDEA_CHECKS_COLLECTION}/${CHECK_ID}`);
const ledgerOf = (db) => db.peek(`playerSpend/${UID}`);
const opOf = (db, step) => db.peek(`playerSpend/${UID}/ops/${checkOpIdOf({ checkId: CHECK_ID, step })}`);
const quietConsole = () => ['log', 'warn', 'error', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
/** A database with the night's check claimed by run-a. */
async function claimed(docs = seedOf()) {
  const db = checkDbOf(docs);
  expect(await claimCheck(db, CLAIM)).toMatchObject({ ok: true, taken: 'new' });
  return db;
}
/** ... and its first step set aside. */
async function reserved(docs) {
  const db = await claimed(docs);
  expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toMatchObject({ ok: true });
  return db;
}

describe('everything the pure check can produce is something the database stores', () => {
  it('every check of the replay (each case, each night): its record and its update, as the store would write them, hold no list inside a list and no kept name', async () => {
    let checks = 0;
    let updates = 0;
    for (const def of REPLAY_CASES) {
      for (const { out } of await runChain(def)) {
        if (out.ran !== true) continue;
        checks += 1;
        expect(storableProblemOf(storableOf(out.record), 'record'), `case ${def.id}`).toBe(null);
        if (out.update !== null) {
          updates += 1;
          expect(storableProblemOf(storableOf(out.update), 'update'), `case ${def.id}`).toBe(null);
        }
        // and nothing in them needed changing to be stored: no undefined left out of a list, no number that is not finite
        expect(JSON.parse(JSON.stringify(storableOf(out.record)))).toEqual(JSON.parse(JSON.stringify(out.record)));
      }
    }
    expect(checks).toBe(51);
    expect(updates).toBeGreaterThan(40);
  });
});

describe('the two stores\' documents', () => {
  it('a check is at its own id in ideaChecks, an update at its own id in ideaUpdates', () => {
    const db = checkDbOf({});
    expect(checkRefOf(db, 'abc').path).toBe('ideaChecks/abc');
    expect(updateRefOf(db, 'xyz').path).toBe('ideaUpdates/xyz');
    expect([IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION]).toEqual(['ideaChecks', 'ideaUpdates']);
  });

  it('storableOf leaves out what is undefined and turns a number that is not finite into null', () => {
    expect(storableOf({ a: 1, b: undefined, c: Number.NaN, d: [1, undefined, Infinity], e: { f: undefined } })).toEqual({ a: 1, c: null, d: [1, null, null], e: {} });
  });

  it('storableProblemOf names what the database would still refuse: a list directly inside a list, and a field name it keeps for itself', () => {
    expect(storableProblemOf({ a: [{ b: [1, 2] }], c: 'x' })).toBe(null);
    expect(storableProblemOf({ a: { rows: [[1, 2]] } }, 'record')).toBe('record.a.rows[0]: a list inside a list');
    expect(storableProblemOf({ a: [{ b: [[1]] }] }, 'record')).toBe('record.a[0].b[0]: a list inside a list');
    expect(storableProblemOf({ __name__: 1 }, 'record')).toMatch(/keeps for itself/);
    expect(storableProblemOf({ '': 1 }, 'record')).toMatch(/keeps for itself/);
  });

  it('a fact sheet is kept whole; one the database cannot keep is stored as that refusal, never as a reason to lose the check', () => {
    expect(storedSheetOf(null)).toBe(null);
    expect(storedSheetOf({ ok: true, sheet: { version: 'fact-sheet/2', rows: [{ a: 1 }], gone: undefined } })).toEqual({ ok: true, sheet: { version: 'fact-sheet/2', rows: [{ a: 1 }] } });
    expect(storedSheetOf({ ok: true, sheet: { rows: [[1, 2]] } })).toEqual({ ok: false, code: 'not_storable' });
    expect(storedSheetOf({ ok: false, code: 'night_not_stored' })).toEqual({ ok: false, code: 'night_not_stored' });
  });
});

describe('claimCheck: one plan and one night, one check', () => {
  it('a first claim makes the document, running, held by the run', async () => {
    const db = checkDbOf();
    expect(await claimCheck(db, CLAIM)).toEqual({ ok: true, checkId: CHECK_ID, taken: 'new', steps: {} });
    expect(docOf(db)).toEqual({ schema: CHECK_RUN_SCHEMA_ID, checkId: CHECK_ID, planId: PLAN_ID, userId: UID, symbol: 'DE', night: NIGHT, state: 'running', claim: { runId: 'run-a', at: NOW }, startedAt: NOW, updatedAt: NOW, steps: {}, lateWakes: [] });
  });

  it('the same run again holds it still; another run is refused while the claim is young, and takes it over once it is stale', async () => {
    const db = await reserved();
    expect(await claimCheck(db, CLAIM)).toMatchObject({ ok: true, taken: 'own', steps: { one: { state: 'reserved' } } });
    const other = { ...CLAIM, runId: 'run-b' };
    expect(await claimCheck(db, { ...other, nowIso: iso(MORNING + CLAIM_STALE_MS - 1) })).toEqual({ ok: false, code: 'claimed', checkId: CHECK_ID });
    expect(docOf(db).claim).toEqual({ runId: 'run-a', at: NOW });
    const at = iso(MORNING + CLAIM_STALE_MS);
    // the taker is handed the steps the earlier run left: what it must never make again
    expect(await claimCheck(db, { ...other, nowIso: at })).toMatchObject({ ok: true, taken: 'over', steps: { one: { state: 'reserved' } } });
    expect(docOf(db)).toMatchObject({ state: 'running', claim: { runId: 'run-b', at }, takenOver: 1, startedAt: NOW });
    // and the first run no longer holds it
    expect(await claimCheck(db, { ...CLAIM, nowIso: at })).toEqual({ ok: false, code: 'claimed', checkId: CHECK_ID });
  });

  it('a claim whose time cannot be read is stale: it is taken over, not left for ever', async () => {
    const db = await claimed();
    db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), claim: { runId: 'run-a' } });
    expect(await claimCheck(db, { ...CLAIM, runId: 'run-b' })).toMatchObject({ ok: true, taken: 'over' });
  });

  it('a finished check is never taken again, applied or not', async () => {
    const db = await claimed();
    await finishCheck(db, { checkId: CHECK_ID, runId: 'run-a', nowIso: NOW, planId: PLAN_ID, userId: UID, planRev: 1, night: NIGHT, nightCloseIso: '2026-12-18T21:00:00.000Z', out: null, notApplied: 'not_admitted' });
    expect(await claimCheck(db, { ...CLAIM, runId: 'run-b', nowIso: iso(MORNING + 10 * CLAIM_STALE_MS) })).toEqual({ ok: false, code: 'done', checkId: CHECK_ID, applied: false, notApplied: 'not_admitted' });
  });

  it.each([
    ['another schema', (d) => ({ ...d, schema: 'something/else' })],
    ['another plan\'s document at this id', (d) => ({ ...d, planId: 'plan-other' })],
    ['another player\'s', (d) => ({ ...d, userId: 'player-other' })],
    ['another night\'s', (d) => ({ ...d, night: '2026-12-17' })],
    ['a state that is neither running nor done', (d) => ({ ...d, state: 'paused' })],
  ])('what is stored at the id is not this plan\'s check (%s): refused, and left as it is', async (_label, change) => {
    const db = await claimed();
    const stored = change(docOf(db));
    db.put(`ideaChecks/${CHECK_ID}`, stored);
    expect(await claimCheck(db, { ...CLAIM, runId: 'run-b', nowIso: iso(MORNING + 10 * CLAIM_STALE_MS) })).toEqual({ ok: false, code: 'check_unreadable', checkId: CHECK_ID });
    expect(docOf(db)).toEqual(stored);
  });

  it('a claim without the plan, the player, the night, the run or the time is a mistake in the caller, said', async () => {
    const db = checkDbOf();
    for (const bad of [{ planId: '' }, { userId: null }, { night: 'tonight' }, { runId: ' ' }, { nowIso: 'now' }]) await expect(claimCheck(db, { ...CLAIM, ...bad })).rejects.toThrow(TypeError);
    expect(docOf(db)).toBe(undefined);
  });
});

describe('reserveStep: money is set aside before it is spent', () => {
  it('sets the step aside on the monitoring line and writes it on the check, in one transaction', async () => {
    const db = await claimed();
    const before = db.log.commits.length;
    const r = await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'two', reservation: checkReservationOf({ step: 'two', search: true }), nowIso: NOW });
    expect(r).toEqual({ ok: true, opId: checkOpIdOf({ checkId: CHECK_ID, step: 'two' }) });
    expect(db.log.commits.length).toBe(before + 1);
    expect(opOf(db, 'two')).toMatchObject({ state: 'reserved', line: 'monitoring', purpose: 'check_step_two', uid: UID, sessionId: PLAN_ID, searches: { count: 1 } });
    expect(docOf(db).steps).toEqual({ two: { state: 'reserved', opId: r.opId, at: NOW, runId: 'run-a', searches: 1 } });
    expect(Object.keys(ledgerOf(db).open)).toEqual([r.opId]);
  });

  it('a run that does not hold the check sets nothing aside', async () => {
    const db = await claimed();
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-b', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toEqual({ ok: false, code: 'claim_lost' });
    expect(await reserveStep(db, { checkId: 'no-such-check', runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toEqual({ ok: false, code: 'claim_lost' });
    expect(ledgerOf(db)).toBe(undefined);
    expect(docOf(db).steps).toEqual({});
  });

  it('a step already on the document is never set aside again, whatever its state', async () => {
    const db = await reserved();
    const ledger = JSON.stringify(ledgerOf(db));
    // asked for at another time: not this call's own reservation
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: iso(MORNING + 1) })).toEqual({ ok: false, code: 'step_already_there' });
    expect(JSON.stringify(ledgerOf(db))).toBe(ledger);
    // and once it is settled, at any time
    await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement: checkSettlementOf({}), nowIso: NOW });
    const after = JSON.stringify(db.everything());
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toEqual({ ok: false, code: 'step_already_there' });
    expect(JSON.stringify(db.everything())).toBe(after);
  });

  it('a commit that landed with its answer lost: the function runs again, meets its own reservation, and answers that the step is set aside, once', async () => {
    // the database re-runs a transaction's function when a commit's answer is lost: the same call, the same run, the same time
    const db = await reserved();
    const before = JSON.stringify(db.everything());
    const again = await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW });
    expect(again).toEqual({ ok: true, opId: checkOpIdOf({ checkId: CHECK_ID, step: 'one' }), again: true });
    // nothing is set aside twice and nothing is written again
    expect(JSON.stringify(db.everything())).toBe(before);
    expect(Object.keys(ledgerOf(db).open)).toEqual([again.opId]);
    // another run's call at the same time is not that reservation's own
    db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), claim: { runId: 'run-b', at: NOW } });
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-b', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toEqual({ ok: false, code: 'step_already_there' });
  });

  it('the ledger\'s refusal is handed back by its code, and nothing is written', async () => {
    quietConsole();
    const db = await claimed(seedOf({ more: { 'playerSpendConfig/switch': { paidCalls: 'stopped' } } }));
    const before = JSON.stringify(db.everything());
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).toEqual({ ok: false, refused: 'paid_calls_stopped' });
    expect(JSON.stringify(db.everything())).toBe(before);
  });

  it('a step that is not one of the check\'s two is a mistake in the caller', async () => {
    const db = await claimed();
    await expect(reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'three', reservation: checkReservationOf({ step: 'one' }), nowIso: NOW })).rejects.toThrow(TypeError);
  });
});

describe('settleStep: a reservation is always closed', () => {
  const turn = { ok: true, output: {}, model: 'm', costUsd: 0.008, usage: { input: 1_200, output: 90 }, attempts: 1 };

  it('settles the step at what the call reported and writes it on the check, in one transaction', async () => {
    const db = await reserved();
    const before = db.log.commits.length;
    const at = iso(MORNING + 4_000);
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement: checkSettlementOf({ called: true, turn }), nowIso: at, made: stepMadeOf({ called: true, turn }) })).toEqual({ ok: true, ledger: 'ok' });
    expect(db.log.commits.length).toBe(before + 1);
    // what the step made is kept beside its closed reservation: the night script counts a night's money from it
    expect(docOf(db).steps.one).toMatchObject({ state: 'settled', closedAt: at, close: 'settle', costUnknown: false, called: true, searched: false, costUsd: 0.008, searchCostUsd: null, lost: false, ledger: 'ok' });
    expect(opOf(db, 'one')).toMatchObject({ state: 'settled', attemptsMade: 1, unknownParts: 0 });
    expect(ledgerOf(db).open).toEqual({});
  });

  it('a step that started nothing is released: nothing is charged', async () => {
    const db = await reserved();
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement: checkSettlementOf({}), nowIso: NOW })).toEqual({ ok: true, ledger: 'ok' });
    expect(docOf(db).steps.one).toMatchObject({ state: 'settled', close: 'release', costUnknown: false, costUsd: null });
    expect(opOf(db, 'one')).toMatchObject({ state: 'released', chargeUsd: 0 });
    expect(ledgerOf(db).current.lines.monitoring.settledUsd).toBe(0);
  });

  it('a call lost in a crash is settled at the amount set aside, marked cost unknown and lost (ruling 9)', async () => {
    const db = await reserved();
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement: checkSettlementOf({ lost: true, reservedSearches: 0 }), nowIso: NOW, lost: true })).toEqual({ ok: true, ledger: 'ok' });
    // a lost call's parts are not known: neither "called" nor "not called"
    expect(docOf(db).steps.one).toMatchObject({ state: 'settled', close: 'settle', costUnknown: true, lost: true, called: null, searched: null, costUsd: null, searchCostUsd: null });
    const op = opOf(db, 'one');
    expect(op.chargeUsd).toBe(op.maxUsd);
  });

  it('a run that does not hold the check, or a step that is not set aside, settles nothing', async () => {
    const db = await reserved();
    const before = JSON.stringify(db.everything());
    const settlement = checkSettlementOf({ called: true, turn });
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-b', step: 'one', settlement, nowIso: NOW })).toEqual({ ok: false, code: 'claim_lost' });
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'two', settlement, nowIso: NOW })).toEqual({ ok: false, code: 'step_not_reserved' });
    expect(JSON.stringify(db.everything())).toBe(before);
    await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement, nowIso: NOW });
    // a step already settled is not settled twice
    expect(await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement, nowIso: NOW })).toEqual({ ok: false, code: 'step_not_reserved' });
  });

  it('a settlement the ledger refuses is said on the document, and the step is still written as settled: no call is ever made again', async () => {
    quietConsole();
    const db = await reserved();
    // the ledger's own record of the operation is gone
    db.put(`playerSpend/${UID}/ops/${checkOpIdOf({ checkId: CHECK_ID, step: 'one' })}`, { ...opOf(db, 'one'), state: 'settled' });
    const r = await settleStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'one', settlement: checkSettlementOf({ called: true, turn }), nowIso: NOW });
    expect(r.ok).toBe(true);
    expect(r.ledger).not.toBe('ok');
    expect(docOf(db).steps.one).toMatchObject({ state: 'settled', ledger: r.ledger });
  });
});

describe('closeLateWakes: a wake first made after its night\'s check ran', () => {
  /** A database where the night's check ran and applied, then the wake job made one more wake for that night. */
  async function checkedThenLate() {
    const db = checkDbOf();
    await runAt(db);
    const have = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
    for (const [path, doc] of Object.entries(wakesAfter(db.peek(`ideaPlans/${PLAN_ID}`), [{ night: NIGHT, move: moveFactOf() }], have))) if (!Object.hasOwn(have, path)) db.put(path, doc);
    const late = Object.values(db.everything()).find((d) => d?.reason === 'unusual_move');
    return { db, late };
  }
  const AT = iso(MORNING + 300_000);

  it('closes it under that check\'s id and night, and keeps it on the check\'s document, in one transaction', async () => {
    const { db, late } = await checkedThenLate();
    const before = db.log.commits.length;
    const r = await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [{ wakeId: late.wakeId, reason: late.reason, openedNight: NIGHT }], nowIso: AT });
    expect(r).toEqual({ ok: true, closed: [late.wakeId] });
    expect(db.log.commits.length).toBe(before + 1);
    expect(db.peek(`ideaWakes/${late.wakeId}`)).toMatchObject({ state: 'closed', closed: { night: NIGHT, checkId: CHECK_ID, at: AT } });
    expect(docOf(db).lateWakes).toEqual([{ wakeId: late.wakeId, reason: 'unusual_move', openedNight: NIGHT, closedAt: AT }]);
    // closing it again counts nothing twice
    expect(await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [{ wakeId: late.wakeId, reason: late.reason, openedNight: NIGHT }], nowIso: AT })).toEqual({ ok: true, closed: [] });
    expect(docOf(db).lateWakes).toHaveLength(1);
  });

  it('no wake handed in is nothing to do; a wake that is not open any more is left as it is', async () => {
    const { db, late } = await checkedThenLate();
    expect(await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [], nowIso: AT })).toEqual({ ok: true, closed: [] });
    expect(await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [{ reason: 'x' }], nowIso: AT })).toEqual({ ok: true, closed: [] });
    db.put(`ideaWakes/${late.wakeId}`, { ...late, state: 'withdrawn', withdrawn: { at: AT, why: 'plan_ended' } });
    expect(await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [{ wakeId: late.wakeId, reason: late.reason, openedNight: NIGHT }], nowIso: AT })).toEqual({ ok: true, closed: [] });
    expect(db.peek(`ideaWakes/${late.wakeId}`).state).toBe('withdrawn');
    expect(docOf(db).lateWakes).toEqual([]);
  });

  it.each([
    ['what is at the id is not a check', (db) => db.put(`ideaChecks/${CHECK_ID}`, { schema: 'gone' })],
    ['the check is still running', (db) => db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), state: 'running' })],
    ['the check was not applied', (db) => db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), applied: false })],
    ['the check is another plan\'s', (db) => db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), planId: 'plan-other' })],
  ])('with no finished, applied check to close it under (%s) the wake is left open', async (_label, change) => {
    const { db, late } = await checkedThenLate();
    change(db);
    expect(await closeLateWakes(db, { planId: PLAN_ID, userId: UID, checkId: CHECK_ID, night: NIGHT, wakes: [{ wakeId: late.wakeId, reason: late.reason, openedNight: NIGHT }], nowIso: AT })).toEqual({ ok: false, code: 'last_check_missing' });
    expect(db.peek(`ideaWakes/${late.wakeId}`).state).toBe('open');
  });
});

describe('finishCheck: a check that cannot be applied', () => {
  const base = { checkId: CHECK_ID, runId: 'run-a', nowIso: iso(MORNING + 9_000), planId: PLAN_ID, userId: UID, planRev: 1, night: NIGHT, nightCloseIso: '2026-12-18T21:00:00.000Z' };

  it.each(CHECK_NOT_APPLIED_CODES)('%s: the document is closed as not applied, the open step is settled, and nothing else is written', async (code) => {
    const db = await reserved();
    const plan = JSON.stringify(db.peek(`ideaPlans/${PLAN_ID}`));
    const wakes = JSON.stringify(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/')));
    const before = db.log.commits.length;
    const r = await finishCheck(db, { ...base, out: null, notApplied: code, open: { step: 'one', settlement: checkSettlementOf({}), made: stepMadeOf({}) }, extra: { symbol: 'DE', gone: undefined } });
    expect(r).toEqual({ ok: true, applied: false, notApplied: code, wakesClosed: [], wakesRefused: [], updateWritten: false, planEnded: false, ledger: 'ok' });
    expect(db.log.commits.length).toBe(before + 1);
    expect(docOf(db)).toMatchObject({ state: 'done', applied: false, notApplied: code, finishedAt: base.nowIso, claim: { runId: 'run-a', releasedAt: base.nowIso }, steps: { one: { state: 'settled', close: 'release', ledger: 'ok' } }, symbol: 'DE', wakesRefused: [] });
    expect(docOf(db).record).toBe(undefined);
    expect(ledgerOf(db).open).toEqual({});
    expect(JSON.stringify(db.peek(`ideaPlans/${PLAN_ID}`))).toBe(plan);
    expect(JSON.stringify(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/')))).toBe(wakes);
    expect(Object.keys(db.everything()).filter((k) => k.startsWith('ideaUpdates/') || k.startsWith('ideaEvents/'))).toEqual([]);
  });

  it('it needs the check\'s answer or a reason it is not applied, and the answer must be this check\'s', async () => {
    const db = await claimed();
    const before = JSON.stringify(db.everything());
    await expect(finishCheck(db, { ...base, out: null })).rejects.toThrow(/or why it is not applied/);
    await expect(finishCheck(db, { ...base, out: null, notApplied: 'a_reason_not_listed' })).rejects.toThrow(TypeError);
    await expect(finishCheck(db, { ...base, out: { ran: true, checkId: 'another-check', record: {} } })).rejects.toThrow(/not this check's/);
    await expect(finishCheck(db, { ...base, out: { ran: false, why: 'no_wakes' } })).rejects.toThrow(/not this check's/);
    // a record the database could not keep stops the check before any transaction, said
    await expect(finishCheck(db, { ...base, out: { ran: true, checkId: CHECK_ID, result: 'quiet', ends: null, record: { rows: [[1]] } } })).rejects.toThrow(/the record cannot be stored \(record\.rows\[0\]: a list inside a list\)/);
    expect(JSON.stringify(db.everything())).toBe(before);
  });

  it.each([
    ['an ending left out (it must be null or the ending itself)', { result: 'quiet' }],
    ['an ending beside a result that is not the wrong-if', { result: 'strained', ends: { by: 'code', reason: 'wrong_if_price' } }],
    ['an ending beside a quiet result', { result: 'quiet', ends: { by: 'code', reason: 'wrong_if_price' } }],
    ['the wrong-if result with no ending', { result: 'wrong_if', ends: null }],
    ['an ending that is not an object', { result: 'wrong_if', ends: true }],
  ])('only code ends a plan, and only with the result that says so: %s is refused before anything is read or written', async (_label, shape) => {
    const db = await claimed();
    const before = JSON.stringify(db.everything());
    const attempts = db.log.attempts; // no transaction is even begun
    await expect(finishCheck(db, { ...base, out: { ran: true, checkId: CHECK_ID, record: {}, ...shape } })).rejects.toThrow(/ending and its result do not agree/);
    expect(JSON.stringify(db.everything())).toBe(before);
    expect(db.log.attempts).toBe(attempts);
  });

  it('no finished check holds a reservation nobody closes: a step still set aside that this finish does not close stops it before any write', async () => {
    const db = await reserved();
    const before = JSON.stringify(db.everything());
    // the run holds no open reservation in its hand, and the document says one is set aside
    expect(await finishCheck(db, { ...base, out: null, notApplied: 'plan_gone', open: null })).toEqual({ ok: false, code: 'step_left_reserved' });
    // and the one it does close is not the one left
    expect(await reserveStep(db, { checkId: CHECK_ID, runId: 'run-a', step: 'two', reservation: checkReservationOf({ step: 'two' }), nowIso: iso(MORNING + 2_000) })).toMatchObject({ ok: true });
    const two = JSON.stringify(db.everything());
    expect(await finishCheck(db, { ...base, out: null, notApplied: 'plan_gone', open: { step: 'two', settlement: checkSettlementOf({}), made: stepMadeOf({}) } })).toEqual({ ok: false, code: 'step_left_reserved' });
    expect(JSON.stringify(db.everything())).toBe(two);
    expect(two).not.toBe(before);
    expect(docOf(db)).toMatchObject({ state: 'running', steps: { one: { state: 'reserved' } } });
    expect(Object.keys(ledgerOf(db).open)).toContain(checkOpIdOf({ checkId: CHECK_ID, step: 'one' }));
  });

  it('a finish whose commit landed with its answer lost: the function runs again, meets its own finished document, and answers from it; nothing is written twice', async () => {
    const db = await reserved();
    const args = { ...base, out: null, notApplied: 'plan_ended', open: { step: 'one', settlement: checkSettlementOf({}), made: stepMadeOf({}) } };
    const first = await finishCheck(db, args);
    expect(first).toMatchObject({ ok: true, applied: false, notApplied: 'plan_ended' });
    const after = JSON.stringify(db.everything());
    expect(await finishCheck(db, args)).toEqual({ ok: true, applied: false, notApplied: 'plan_ended', wakesClosed: [], wakesRefused: [], updateWritten: false, planEnded: false, ledger: null, again: true });
    expect(JSON.stringify(db.everything())).toBe(after);
    // another run, or the same run at another time, is not that finish's own: the check is not its to finish
    expect(await finishCheck(db, { ...args, runId: 'run-b' })).toEqual({ ok: false, code: 'claim_lost' });
    expect(await finishCheck(db, { ...args, nowIso: iso(MORNING + 10_000) })).toEqual({ ok: false, code: 'claim_lost' });
    expect(JSON.stringify(db.everything())).toBe(after);
  });

  it('a run that no longer holds the check writes nothing', async () => {
    const db = await reserved();
    const before = JSON.stringify(db.everything());
    expect(await finishCheck(db, { ...base, runId: 'run-b', out: null, notApplied: 'plan_gone', open: { step: 'one', settlement: checkSettlementOf({}), made: stepMadeOf({}) } })).toEqual({ ok: false, code: 'claim_lost' });
    expect(JSON.stringify(db.everything())).toBe(before);
  });
});

describe('the three small reads', () => {
  it('readCheckDoc gives a check\'s document whatever its state; readAppliedCheck only one finished and applied', async () => {
    const db = await claimed();
    expect(await readCheckDoc(db, CHECK_ID)).toMatchObject({ checkId: CHECK_ID, state: 'running' });
    expect(await readAppliedCheck(db, CHECK_ID)).toBe(null);
    for (const id of ['', null, undefined, 'no-such-check']) {
      expect(await readCheckDoc(db, id)).toBe(null);
      expect(await readAppliedCheck(db, id)).toBe(null);
    }
    db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), state: 'done', applied: false });
    expect(await readAppliedCheck(db, CHECK_ID)).toBe(null);
    db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), state: 'done', applied: true });
    expect(await readAppliedCheck(db, CHECK_ID)).toMatchObject({ checkId: CHECK_ID, applied: true });
    // a document at the id that is not a check is not read as one
    db.put(`ideaChecks/${CHECK_ID}`, { ...docOf(db), schema: 'something/else' });
    expect(await readCheckDoc(db, CHECK_ID)).toBe(null);
    expect(await readAppliedCheck(db, CHECK_ID)).toBe(null);
  });

  it('readRunningChecks lists every check still running, in one query, and nothing that is not a check', async () => {
    const two = planOfNight({ planId: 'plan-2', userId: 'player-two' });
    const db = await claimed(seedOf({ more: { [`ideaPlans/${two.planId}`]: two } }));
    await claimCheck(db, { ...CLAIM, planId: 'plan-2', userId: 'player-two', runId: 'run-b', nowIso: iso(MORNING + 1_000) });
    const done = checkIdOf({ planId: 'plan-3', night: NIGHT });
    db.put(`ideaChecks/${done}`, { schema: CHECK_RUN_SCHEMA_ID, checkId: done, planId: 'plan-3', userId: 'p3', night: NIGHT, state: 'done', applied: true });
    db.put('ideaChecks/odd', { state: 'running', note: 'not a check' });
    const before = db.log.queries.length;
    const list = await readRunningChecks(db);
    expect(list.sort((a, b) => (a.planId < b.planId ? -1 : 1))).toEqual([
      { checkId: CHECK_ID, planId: PLAN_ID, userId: UID, night: NIGHT, claimAt: NOW },
      { checkId: checkIdOf({ planId: 'plan-2', night: NIGHT }), planId: 'plan-2', userId: 'player-two', night: NIGHT, claimAt: iso(MORNING + 1_000) },
    ]);
    // one query, on one field alone: it needs no index of its own
    expect(db.log.queries.slice(before)).toEqual([{ collection: 'ideaChecks', where: [['state', '==', 'running']], orderBy: null, limit: null, select: null }]);
  });
});

describe('the update\'s id', () => {
  it('one check, one update: the update\'s id is made from the check\'s', async () => {
    const db = checkDbOf();
    await runAt(db);
    expect(db.peek(`ideaUpdates/${updateIdOf(CHECK_ID)}`)).toMatchObject({ checkId: CHECK_ID, updateId: updateIdOf(CHECK_ID) });
    expect(Object.keys(db.everything()).filter((k) => k.startsWith('ideaUpdates/'))).toEqual([`ideaUpdates/${updateIdOf(CHECK_ID)}`]);
  });
});
