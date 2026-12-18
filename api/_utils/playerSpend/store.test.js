// api/_utils/playerSpend/store.test.js
//
// The player's ledger in Firestore (beta task 2.3, session 1), on two in-memory doubles:
//   - srFirestore (the Shared Research double the form's own tests run on: atomic, a log of every read and write) and
//   - mandateFakeFirestore (the plan store's race double: versioned documents, a read-set check at commit, retries and
//     a barrier between a transaction's reads and its commit).
// The core rows run on both: what each function reads and writes, and in what order; that every refusal writes nothing;
// every state of the master switch, and a stop on the very next call; a second player kept apart; the cap; the reader.
// The races run on the second: two reservations at the total, two at the line and the reserve, a double tap, a
// reservation beside a settlement, a stop between a reservation's reads and its commit, and a settlement that arrives
// late beside the sweep that charged it in full, in both orders.
// Every transaction here runs through strict(): the server SDK's rule that no read follows a write, which neither double
// enforces. So every row also proves store.js reads everything before it writes, and two rows show what a caller that
// breaks the calling rule gets.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { reservePlayerSpend, settlePlayerSpend, releasePlayerSpend, readPlayerSpendMonth, ledgerRefOf, opRefOf } from './store.js';
import { planReserve, emptyMonthOf } from './ledger.js';
import { STALE_AFTER_MS, OPEN_MAX } from './limits.js';
import { incurredChargeNanos } from './money.js';
import {
  SET, UID, MODEL, RUNNING, DEC, DEC_FIRST, NOV_LAST, STEP, at, usd, N, argsOf, setOf, usageOf, priced, ledgerWith, lineLimit, reserveLimit,
} from './__fixtures__/spendFixtures.js';

const SWITCH = 'playerSpendConfig/switch';
const LEDGER = `playerSpend/${UID}`;
const opPath = (opId, uid = UID) => `playerSpend/${uid}/ops/${opId}`;

const DOUBLES = {
  srFirestore: (seed = {}) => {
    const env = makeSrFirestore(seed);
    return {
      db: env.db,
      raw: env,
      get: (p) => env.doc(p),
      put: async (p, d) => { env.store.set(p, structuredClone(d)); },
      drop: async (p) => { env.store.delete(p); },
      snapshot: () => JSON.stringify([...env.store.entries()].sort(([a], [b]) => (a < b ? -1 : 1))),
    };
  },
  mandateFakeDb: (seed = {}) => {
    const db = makeMandateFakeDb(seed);
    return {
      db,
      raw: db,
      get: (p) => db._get(p),
      put: async (p, d) => { await db.doc(p).set(d); },
      drop: async (p) => { await db.doc(p).delete(); },
      snapshot: () => JSON.stringify([...db._store.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, e]) => [p, e.version, e.data])),
    };
  },
};

/** The server SDK's rule, which neither double enforces: in one transaction, no read after a write. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function strict(tx) {
  let wrote = false;
  return new Proxy(tx, {
    get(target, key) {
      const value = target[key];
      if (typeof value !== 'function') return value;
      return (...args) => {
        if (key === 'get' && wrote) throw new Error(READ_AFTER_WRITE);
        if (['set', 'update', 'create', 'delete'].includes(key)) wrote = true;
        return value.apply(target, args);
      };
    },
  });
}

const reserve = (env, over = {}, options) => env.db.runTransaction((tx) => reservePlayerSpend(strict(tx), env.db, argsOf(over), options));
const settle = (env, opId, { attempts = [usageOf()], searches = [0.005], nowIso = at(DEC, 20_000), uid = UID } = {}) => env.db.runTransaction((tx) => settlePlayerSpend(strict(tx), env.db, { uid, opId, nowIso, attempts, searches }));
const release = (env, opId, { nowIso = at(DEC, 20_000), uid = UID } = {}) => env.db.runTransaction((tx) => releasePlayerSpend(strict(tx), env.db, { uid, opId, nowIso, modelCalls: 0, searches: 0 }));

/** The caller's transaction, every call it receives written down: `get <path>`, `set <path>`, … */
function logged(tx, calls, { failGet = null } = {}) {
  return new Proxy(tx, {
    get(target, key) {
      const value = target[key];
      if (typeof value !== 'function') return value;
      return (...args) => {
        calls.push(`${String(key)} ${args[0]?.path}`);
        if (key === 'get' && failGet && args[0]?.path === failGet) return Promise.reject(new Error('UNAVAILABLE: the read failed'));
        return value.apply(target, args);
      };
    },
  });
}
const readsBeforeWrites = (calls) => {
  const firstWrite = calls.findIndex((c) => !c.startsWith('get '));
  return firstWrite === -1 || calls.slice(firstWrite).every((c) => !c.startsWith('get '));
};

afterEach(() => { vi.restoreAllMocks(); });

describe.each(Object.keys(DOUBLES))('on %s', (kind) => {
  const envOf = (seed) => DOUBLES[kind](seed);

  describe('what each function reads and writes', () => {
    it('a reservation reads the switch, the ledger and the operation, then creates the operation and sets the ledger, as planned', async () => {
      const env = envOf();
      const calls = [];
      const result = await env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls), env.db, argsOf()));
      expect(calls).toEqual([`get ${SWITCH}`, `get ${LEDGER}`, `get ${opPath('op-1')}`, `create ${opPath('op-1')}`, `set ${LEDGER}`]);
      const plan = planReserve({ ledger: null, op: null, staleOps: {}, switchState: RUNNING }, argsOf());
      expect(result).toEqual(plan.result);
      expect(env.get(LEDGER)).toEqual(plan.ledger);
      expect(env.get(opPath('op-1'))).toEqual(plan.opDoc);
    });
    it('a reservation that sweeps a stale one reads it first, then updates it, creates its own and sets the ledger once', async () => {
      const env = envOf();
      await reserve(env, { opId: 'lost' });
      const calls = [];
      await env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls), env.db, argsOf({ opId: 'next', nowIso: at(DEC, STALE_AFTER_MS) })));
      expect(calls).toEqual([`get ${SWITCH}`, `get ${LEDGER}`, `get ${opPath('next')}`, `get ${opPath('lost')}`, `update ${opPath('lost')}`, `create ${opPath('next')}`, `set ${LEDGER}`]);
      expect(env.get(opPath('lost'))).toMatchObject({ state: 'settled', closedBy: 'stale_sweep', chargeUsd: usd(STEP) });
    });
    it('a settlement and a release each read the ledger and the operation, then update the operation and set the ledger', async () => {
      const env = envOf();
      await reserve(env, { opId: 'a' });
      await reserve(env, { opId: 'b' });
      for (const [fn, opId, extra] of [[settlePlayerSpend, 'a', { attempts: [usageOf()], searches: [0.004] }], [releasePlayerSpend, 'b', { modelCalls: 0, searches: 0 }]]) {
        const calls = [];
        await env.db.runTransaction((tx) => fn(logged(strict(tx), calls), env.db, { uid: UID, opId, nowIso: at(DEC, 9_000), ...extra }));
        expect(calls).toEqual([`get ${LEDGER}`, `get ${opPath(opId)}`, `update ${opPath(opId)}`, `set ${LEDGER}`]);
        expect(readsBeforeWrites(calls)).toBe(true);
      }
      expect(env.get(opPath('a'))).toMatchObject({ state: 'settled', chargeUsd: usd(priced(usageOf()) + incurredChargeNanos(0.004)) });
      expect(env.get(opPath('b'))).toMatchObject({ state: 'released', chargeUsd: 0 });
      expect(env.get(LEDGER).current).toMatchObject({ reservedUsd: 0, settledUsd: usd(priced(usageOf()) + incurredChargeNanos(0.004)) });
    });
    it('settling and releasing never read the switch: what a call cost is always recorded, a stop or not', async () => {
      const env = envOf();
      await reserve(env, { opId: 'a' });
      await reserve(env, { opId: 'b' });
      await env.put(SWITCH, { paidCalls: 'stopped' });
      expect((await settle(env, 'a')).ok).toBe(true);
      expect((await release(env, 'b')).ok).toBe(true);
      expect(env.get(LEDGER).current.reservedUsd).toBe(0);
    });
  });

  describe('the calling rule: one ledger call in a transaction, after the caller\'s reads and before its writes', () => {
    it('the wrapper itself (session 2, the go\'s proof): a plain read after a plain write fails; a read before it does not', async () => {
      const env = envOf();
      const ref = ledgerRefOf(env.db, 'someone-else');
      await expect(env.db.runTransaction(async (tx) => { const t = strict(tx); t.set(ref, { n: 1 }); await t.get(ref); })).rejects.toThrow(READ_AFTER_WRITE);
      await expect(env.db.runTransaction(async (tx) => { const t = strict(tx); t.update(opRefOf(env.db, UID, 'x'), { n: 1 }); await t.get(ref); })).rejects.toThrow(READ_AFTER_WRITE);
      await expect(env.db.runTransaction(async (tx) => { const t = strict(tx); await t.get(ref); t.set(ref, { n: 1 }); return 'ok'; })).resolves.toBe('ok');
    });
    it('a caller that writes before its ledger call fails on the server\'s rule, and nothing is written', async () => {
      const env = envOf();
      const before = env.snapshot();
      await expect(env.db.runTransaction(async (tx) => {
        const t = strict(tx);
        t.set(ledgerRefOf(env.db, 'someone-else'), { note: 'the caller wrote first' });
        return reservePlayerSpend(t, env.db, argsOf());
      })).rejects.toThrow(READ_AFTER_WRITE);
      expect(env.snapshot()).toBe(before);
    });
    it('two ledger calls in one transaction fail the same way: the second reads after the first wrote', async () => {
      const env = envOf();
      await reserve(env, { opId: 'a' });
      const before = env.snapshot();
      await expect(env.db.runTransaction(async (tx) => {
        const t = strict(tx);
        await reservePlayerSpend(t, env.db, argsOf({ opId: 'b' }));
        return settlePlayerSpend(t, env.db, { uid: UID, opId: 'a', nowIso: DEC, attempts: [usageOf()], searches: [] });
      })).rejects.toThrow(READ_AFTER_WRITE);
      expect(env.snapshot()).toBe(before);
    });
  });

  describe('every refusal writes nothing', () => {
    const none = async () => {};
    const refusals = {
      'the switch stopped': [async (env) => env.put(SWITCH, { paidCalls: 'stopped' }), (env) => reserve(env, { opId: 'n' })],
      'the month full': [none, (env) => reserve(env, { opId: 'n' }, { limits: setOf({ totalUsd: usd(STEP) }) })],
      'the line and the reserve full': [
        async (env) => env.put(LEDGER, ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit - STEP + 1, reserveLimit - STEP + 1] })),
        (env) => reserve(env, { opId: 'n' }),
      ],
      'a clock behind the month': [none, (env) => reserve(env, { opId: 'n', nowIso: NOV_LAST })],
      'a model the table does not price': [none, (env) => reserve(env, { opId: 'n', model: { ...MODEL, id: 'claude-nobody', maxInputTokens: 10, maxOutputTokens: 10, attempts: 1 } })],
      'a cache use the table does not price': [none, (env) => reserve(env, { opId: 'n', model: { ...MODEL, cacheTtl: '1h' } })],
      'the open list full': [async (env) => {
        for (let i = 0; i < OPEN_MAX; i += 1) await reserve(env, { opId: `o${i}`, searches: 0, model: { ...MODEL, attempts: 1 }, nowIso: at(DEC, i) });
      }, (env) => reserve(env, { opId: 'n', nowIso: at(DEC, OPEN_MAX) })],
      'another call under a used id': [none, (env) => reserve(env, { opId: 'a', searches: 0 })],
      'a closed reservation asked again': [none, (env) => reserve(env, { opId: 'a', nowIso: DEC_FIRST })],
      'a ledger that is not as written': [async (env) => env.put(LEDGER, { ...env.get(LEDGER), uid: 'u2' }), (env) => reserve(env, { opId: 'n' })],
      'a settlement of a reservation never made': [none, (env) => settle(env, 'never')],
      'a settlement of a closed reservation with another charge': [none, (env) => settle(env, 'a', { searches: [0.009] })],
    };
    for (const [name, [setup, run]] of Object.entries(refusals)) {
      it(name, async () => {
        const env = envOf();
        await reserve(env, { opId: 'a', nowIso: DEC_FIRST });
        await settle(env, 'a', { nowIso: at(DEC_FIRST, 1000) });
        await setup(env);
        const before = env.snapshot();
        const logs = [];
        vi.spyOn(console, 'error').mockImplementation((line) => { logs.push(line); });
        vi.spyOn(console, 'warn').mockImplementation((line) => { logs.push(line); });
        const result = await run(env);
        expect(result.ok, JSON.stringify(result)).toBe(false);
        expect(env.snapshot()).toBe(before);
        expect(env.get(opPath('n'))).toBeUndefined();
        // Logged once, with its code (or the state-invalid error), and with no dollar figure.
        expect(logs, JSON.stringify(logs)).toHaveLength(1);
        expect(logs[0]).toMatch(result.code === 'spend_state_invalid' ? /^\[PlayerSpend\] PLAYER_SPEND_STATE_INVALID / : new RegExp(`^\\[PlayerSpend\\] PLAYER_SPEND_REFUSED \\w+ ${result.code} ${UID} `));
        expect(logs[0]).not.toMatch(/\d\.\d|\$|usd/i);
        vi.restoreAllMocks();
      });
    }
  });

  describe('the master switch: every state of its document, read on every reservation', () => {
    const states = [
      ['missing', undefined, true],
      ['running', { paidCalls: 'running' }, true],
      ['running, with a note', { paidCalls: 'running', by: 'founder' }, true],
      ['stopped', { paidCalls: 'stopped' }, false],
      ['a typo', { paidCalls: 'Stopped' }, false],
      ['the wrong type', { paidCalls: false }, false],
      ['empty', {}, false],
      ['null', null, false],
    ];
    for (const [name, doc, runs] of states) {
      it(`${name}: ${runs ? 'admitted' : 'refused, nothing written, and the log tells a stop from a malformed document'}`, async () => {
        const env = envOf(doc === undefined ? {} : { [SWITCH]: doc });
        const logs = [];
        vi.spyOn(console, 'warn').mockImplementation((line) => { logs.push(line); });
        const result = await reserve(env);
        vi.restoreAllMocks();
        if (runs) expect(result).toMatchObject({ ok: true });
        else {
          const state = name === 'stopped' ? 'stopped' : 'malformed';
          expect(result).toEqual({ ok: false, code: 'paid_calls_stopped', switch: state });
          expect(env.get(LEDGER)).toBeUndefined();
          expect(env.get(opPath('op-1'))).toBeUndefined();
          expect(logs).toEqual([`[PlayerSpend] PLAYER_SPEND_REFUSED reservePlayerSpend paid_calls_stopped ${UID} op-1 (switch ${state}); nothing written`]);
        }
      });
    }
    it('a stop takes effect on the very next reservation, and a restart on the one after: nothing is remembered', async () => {
      const env = envOf();
      const outcome = async (opId) => (await reserve(env, { opId, searches: 0 })).ok;
      expect(await outcome('a')).toBe(true);
      await env.put(SWITCH, { paidCalls: 'stopped' });
      expect(await outcome('b')).toBe(false);
      await env.put(SWITCH, { paidCalls: 'running' });
      expect(await outcome('c')).toBe(true);
      await env.put(SWITCH, { paidCalls: 'stopped' });
      expect(await outcome('d')).toBe(false);
      await env.drop(SWITCH);
      expect(await outcome('e')).toBe(true);
      await env.put(SWITCH, { paidCalls: 'nonsense' });
      expect(await outcome('f')).toBe(false);
    });
    it('a failed read of the switch fails the reservation, and nothing is written', async () => {
      const env = envOf();
      const calls = [];
      await expect(env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls, { failGet: SWITCH }), env.db, argsOf()))).rejects.toThrow('UNAVAILABLE');
      expect(env.get(LEDGER)).toBeUndefined();
      expect(env.get(opPath('op-1'))).toBeUndefined();
      // The three first reads go out together; the switch's failure fails them all, and nothing is written.
      expect(calls).toEqual([`get ${SWITCH}`, `get ${LEDGER}`, `get ${opPath('op-1')}`]);
    });
    it('a failed read after good ones fails the same way: no state of the switch is remembered to fall back on', async () => {
      const env = envOf();
      expect(await reserve(env, { opId: 'a', searches: 0 })).toMatchObject({ ok: true });
      const before = env.snapshot();
      await expect(env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), [], { failGet: SWITCH }), env.db, argsOf({ opId: 'b' })))).rejects.toThrow('UNAVAILABLE');
      expect(env.snapshot()).toBe(before);
      expect(env.get(opPath('b'))).toBeUndefined();
    });
  });

  describe('a second player\'s calls never touch the first player\'s month', () => {
    it('another player reserves, settles and is refused on documents of their own alone', async () => {
      const env = envOf();
      await reserve(env, { opId: 'a' });
      const mine = JSON.stringify([env.get(LEDGER), env.get(opPath('a'))]);
      const calls = [];
      await env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls), env.db, argsOf({ uid: 'u2', opId: 'a' })));
      expect(calls.every((c) => !c.includes(`playerSpend/${UID}`))).toBe(true);
      expect(env.get('playerSpend/u2/ops/a')).toMatchObject({ uid: 'u2', state: 'reserved' });
      expect((await settle(env, 'a', { uid: 'u2' })).ok).toBe(true);
      expect(await settle(env, 'b', { uid: 'u2' })).toEqual({ ok: false, code: 'reservation_not_found', opId: 'b' });
      expect(JSON.stringify([env.get(LEDGER), env.get(opPath('a'))])).toBe(mine);
    });
    it('the paths are built from the caller\'s id: a malformed id never reaches a document', async () => {
      const env = envOf();
      const calls = [];
      const inTx = (fn, args) => env.db.runTransaction((tx) => fn(logged(strict(tx), calls), env.db, args));
      for (const uid of ['', 'a/b', '..', '__x__', 'u1/ops/a', undefined, 42]) {
        await expect(inTx(reservePlayerSpend, argsOf({ uid }))).rejects.toThrow(/uid/);
        const closing = { uid, opId: 'a', nowIso: DEC, attempts: [null], searches: [], modelCalls: 0 };
        await expect(inTx(settlePlayerSpend, closing)).rejects.toThrow(/uid/);
        await expect(inTx(releasePlayerSpend, { ...closing, searches: 0 })).rejects.toThrow(/uid/);
      }
      for (const opId of ['', 'a/b', '__x__', '..', undefined]) {
        await expect(inTx(reservePlayerSpend, argsOf({ opId }))).rejects.toThrow(/opId/);
        await expect(inTx(settlePlayerSpend, { uid: UID, opId, nowIso: DEC, attempts: [null], searches: [] })).rejects.toThrow(/opId/);
      }
      expect(calls, 'not one read or write was made at a path built from a malformed id').toEqual([]);
      expect(ledgerRefOf(env.db, 'u9').path).toBe('playerSpend/u9');
      expect(ledgerRefOf(env.db, 'Ab9').path, 'the id exactly as given, its case kept').toBe('playerSpend/Ab9');
      expect(opRefOf(env.db, 'u9', 'x').path).toBe('playerSpend/u9/ops/x');
    });
  });

  describe('a test account stops cleanly at the cap', () => {
    it('nearly full: the next paid step is refused and nothing is written; the next month it runs', async () => {
      const env = envOf({ [LEDGER]: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit - STEP + 1, reserveLimit - STEP + 1] }) });
      const before = env.snapshot();
      expect(await reserve(env)).toEqual({ ok: false, code: 'month_limit', why: 'line' });
      expect(env.snapshot()).toBe(before);
      expect(await reserve(env, { nowIso: '2027-01-01T05:00:00.000Z' })).toMatchObject({ ok: true, month: '2027-01' });
      expect(env.get(LEDGER).lastMonth.month).toBe('2026-12');
    });
  });

  describe(`the open list: at most ${OPEN_MAX} reservations open, stale ones settled first, never admitted silently`, () => {
    const oneAttempt = { searches: 0, model: { ...MODEL, attempts: 1 } };
    const fill = async (env, ageOfFirst) => {
      for (let i = 0; i < OPEN_MAX; i += 1) {
        const r = await reserve(env, { ...oneAttempt, opId: `o${i}`, nowIso: at(DEC, i === 0 ? 0 : ageOfFirst + i) });
        expect(r.ok, JSON.stringify(r)).toBe(true);
      }
      expect(Object.keys(env.get(LEDGER).open)).toHaveLength(OPEN_MAX);
    };
    it('full of reservations that are not stale: the next is refused as open_full, and nothing is written', async () => {
      const env = envOf();
      await fill(env, 1000);
      const before = env.snapshot();
      expect(await reserve(env, { opId: 'one-more', nowIso: at(DEC, STALE_AFTER_MS - 1) })).toEqual({ ok: false, code: 'open_full' });
      expect(env.snapshot()).toBe(before);
      expect(env.get(opPath('one-more'))).toBeUndefined();
    });
    it('full, but one is stale: it is settled at its maximum first, then the new one is admitted, in one transaction', async () => {
      const env = envOf();
      await fill(env, 1000);
      const calls = [];
      const result = await env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls), env.db, argsOf({ opId: 'one-more', nowIso: at(DEC, STALE_AFTER_MS) })));
      expect(result).toMatchObject({ ok: true, opId: 'one-more', staleSettled: 1 });
      expect(calls.filter((c) => c.includes('/ops/o0'))).toEqual([`get ${opPath('o0')}`, `update ${opPath('o0')}`]);
      expect(readsBeforeWrites(calls)).toBe(true);
      const swept = env.get(opPath('o0'));
      expect(swept).toMatchObject({ state: 'settled', closedBy: 'stale_sweep' });
      expect(swept.chargeUsd).toBe(swept.maxUsd);
      const open = Object.keys(env.get(LEDGER).open);
      expect(open).toHaveLength(OPEN_MAX);
      expect(open).not.toContain('o0');
      expect(open).toContain('one-more');
      expect(env.get(opPath('o1')).state).toBe('reserved');
    });
    it('two stale at once: both are read, both settled at their maximum, in the one reservation', async () => {
      const env = envOf();
      await reserve(env, { opId: 'l1' });
      await reserve(env, { opId: 'l2', nowIso: at(DEC, 1000) });
      const calls = [];
      const result = await env.db.runTransaction((tx) => reservePlayerSpend(logged(strict(tx), calls), env.db, argsOf({ opId: 'n', nowIso: at(DEC, STALE_AFTER_MS + 1000) })));
      expect(result).toMatchObject({ ok: true, staleSettled: 2 });
      expect(calls.filter((c) => /\/ops\/l[12]$/.test(c)).sort()).toEqual([`get ${opPath('l1')}`, `get ${opPath('l2')}`, `update ${opPath('l1')}`, `update ${opPath('l2')}`]);
      for (const id of ['l1', 'l2']) expect(env.get(opPath(id))).toMatchObject({ state: 'settled', closedBy: 'stale_sweep', chargeUsd: usd(STEP) });
      expect(Object.keys(env.get(LEDGER).open)).toEqual(['n']);
    });
  });

  describe('the reader for us', () => {
    it('one player\'s month by line, rebuilt from its operations, agreeing with the ledger', async () => {
      const env = envOf();
      await reserve(env, { opId: 'a', sessionId: 's1' });
      await settle(env, 'a');
      await reserve(env, { opId: 'b', sessionId: 's2', nowIso: at(DEC, 1000) });
      await reserve(env, { uid: 'u2', opId: 'z' });
      const view = await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-12' });
      // session 2: the refusal counts (none kept yet: both codes at 0)
      expect(view).toMatchObject({ uid: UID, month: '2026-12', ledgerAgrees: true, refusals: { month_limit: 0, paid_calls_stopped: 0 }, limitUsd: SET.totalUsd, limitUsdInForce: SET.totalUsd });
      expect(view.refusalsNote).toMatch(/^counted, best-effort/);
      expect(view.totals).toMatchObject({ reservations: 2, settledSteps: 1, openSteps: 1, forms: 2, reservedUsd: usd(STEP), settledUsd: usd(priced(usageOf()) + incurredChargeNanos(0.005)) });
      expect(view.open).toEqual([{ opId: 'b', line: 'research_forms', reservedAt: at(DEC, 1000) }]);
      expect((await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-11' })).totals.reservations).toBe(0);
      expect((await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-12', limits: setOf({ totalUsd: usd(STEP) }) })).limitUsdInForce).toBe(usd(STEP));
      await expect(readPlayerSpendMonth(env.db, { uid: UID, month: '2026-13' })).rejects.toThrow(/YYYY-MM/);
    });
    it('the refusal counts (session 2, the founder\'s answer 1): the player\'s month\'s, by code; another month or player has its own', async () => {
      const env = envOf({
        [`playerSpendRefusals/2026-12_${UID}`]: { v: 1, uid: UID, month: '2026-12', counts: { month_limit: 3, paid_calls_stopped: 1 }, updatedAt: at(DEC, 0) },
        'playerSpendRefusals/2026-12_u2': { v: 1, uid: 'u2', month: '2026-12', counts: { month_limit: 7 }, updatedAt: at(DEC, 0) },
      });
      expect((await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-12' })).refusals).toEqual({ month_limit: 3, paid_calls_stopped: 1 });
      expect((await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-11' })).refusals).toEqual({ month_limit: 0, paid_calls_stopped: 0 });
      expect((await readPlayerSpendMonth(env.db, { uid: 'u2', month: '2026-12' })).refusals).toEqual({ month_limit: 7, paid_calls_stopped: 0 });
    });
  });
});

describe('the races, on the barrier between a transaction\'s reads and its commit (mandateFakeFirestore)', () => {
  const envOf = (seed) => DOUBLES.mandateFakeDb(seed);
  it('two reservations at the month\'s total: the second commits first; the first retries, reads it and is refused', async () => {
    const limits = setOf({ totalUsd: usd(2 * STEP - 1) });
    const env = envOf();
    let inner = null;
    env.raw.setBarrier(async () => { inner = await reserve(env, { opId: 'b' }, { limits }); });
    expect(await reserve(env, { opId: 'a' }, { limits })).toEqual({ ok: false, code: 'month_limit', why: 'total' });
    expect(inner).toMatchObject({ ok: true, opId: 'b' });
    expect(env.get(opPath('a'))).toBeUndefined();
    expect(Object.keys(env.get(LEDGER).open)).toEqual(['b']);
    expect(N(env.get(LEDGER).current.reservedUsd)).toBe(STEP);
  });
  it('two reservations at the line and the reserve, the total with room: one is made, the other refused', async () => {
    const env = envOf({ [LEDGER]: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit - STEP, reserveLimit - STEP] }) });
    let inner = null;
    env.raw.setBarrier(async () => { inner = await reserve(env, { opId: 'b' }); });
    expect(await reserve(env, { opId: 'a' })).toEqual({ ok: false, code: 'month_limit', why: 'line' });
    expect(inner).toMatchObject({ ok: true, fromReserve: true });
    expect(N(env.get(LEDGER).current.reservedUsd)).toBe(STEP);
    expect(N(SET.totalUsd) - N(env.get(LEDGER).current.reservedUsd) - N(env.get(LEDGER).current.settledUsd)).toBeGreaterThan(STEP);
  });
  it('a double tap: the same reservation twice; the first retries and answers the second\'s; one operation, set aside once', async () => {
    const env = envOf();
    let inner = null;
    env.raw.setBarrier(async () => { inner = await reserve(env); });
    expect(await reserve(env)).toEqual({ ok: true, idempotentReplay: true, opId: 'op-1', month: '2026-12', line: 'research_forms' });
    expect(inner.idempotentReplay).toBe(false);
    expect(env.raw._versionOf(opPath('op-1'))).toBe(1);
    expect(N(env.get(LEDGER).current.reservedUsd)).toBe(STEP);
  });
  it('a reservation beside a settlement: whichever commits second retries, and the month adds up', async () => {
    const env = envOf();
    await reserve(env, { opId: 'a' });
    env.raw.setBarrier(async () => { await settle(env, 'a'); });
    expect((await reserve(env, { opId: 'b' })).ok).toBe(true);
    const view = await readPlayerSpendMonth(env.db, { uid: UID, month: '2026-12' });
    expect(view.ledgerAgrees).toBe(true);
    expect(view.totals).toMatchObject({ reservations: 2, reservedUsd: usd(STEP), settledUsd: usd(priced(usageOf()) + incurredChargeNanos(0.005)) });
  });
  // On this double the reservation retries and reads the stop. On the server, the reservation's read of the switch holds
  // the stop's write back until the reservation commits, so the stop lands just after it. Either way, no reservation
  // commits after a stop it did not read.
  it('a stop written between a reservation\'s reads and its commit: no reservation commits past it (here: it retries, reads the stop, writes nothing)', async () => {
    const env = envOf();
    env.raw.setBarrier(async () => { await env.put(SWITCH, { paidCalls: 'stopped' }); });
    expect(await reserve(env)).toEqual({ ok: false, code: 'paid_calls_stopped', switch: 'stopped' });
    expect(env.get(LEDGER)).toBeUndefined();
    expect(env.get(opPath('op-1'))).toBeUndefined();
  });
  it('a late settlement beside the sweep, the sweep first: the settlement retries, is answered, and charges nothing twice', async () => {
    const env = envOf();
    await reserve(env, { opId: 'lost' });
    env.raw.setBarrier(async () => { await reserve(env, { opId: 'next', nowIso: at(DEC, STALE_AFTER_MS) }); });
    expect(await settle(env, 'lost', { nowIso: at(DEC, STALE_AFTER_MS + 1) })).toEqual({ ok: true, idempotentReplay: false, closedEarlier: 'stale_sweep', opId: 'lost', month: '2026-12' });
    expect(env.get(opPath('lost'))).toMatchObject({ closedBy: 'stale_sweep', chargeUsd: usd(STEP) });
    expect(env.get(LEDGER).current).toMatchObject({ settledUsd: usd(STEP), reservedUsd: usd(STEP) });
  });
  it('a late settlement beside the sweep, the settlement first: the sweep retries, finds it closed, and sweeps nothing', async () => {
    const env = envOf();
    await reserve(env, { opId: 'lost' });
    env.raw.setBarrier(async () => { await settle(env, 'lost', { nowIso: at(DEC, STALE_AFTER_MS + 1) }); });
    expect(await reserve(env, { opId: 'next', nowIso: at(DEC, STALE_AFTER_MS + 2) })).toMatchObject({ ok: true, staleSettled: 0 });
    const charge = priced(usageOf()) + incurredChargeNanos(0.005);
    expect(env.get(opPath('lost'))).toMatchObject({ closedBy: 'settle', chargeUsd: usd(charge) });
    expect(env.get(LEDGER).current).toMatchObject({ settledUsd: usd(charge), reservedUsd: usd(STEP), flags: { staleAtMaximum: 0 } });
  });
  it('the month rolls over beside a settlement of last month\'s reservation, and both months add up', async () => {
    const env = envOf();
    await reserve(env, { opId: 'nov', nowIso: at(NOV_LAST, -60_000) });
    env.raw.setBarrier(async () => { await settle(env, 'nov', { nowIso: at(NOV_LAST, 1) }); });
    expect((await reserve(env, { opId: 'dec', nowIso: DEC_FIRST })).ok).toBe(true);
    const ledger = env.get(LEDGER);
    expect(ledger.lastMonth).toMatchObject({ month: '2026-11', reservedUsd: 0, settledUsd: usd(priced(usageOf()) + incurredChargeNanos(0.005)) });
    expect(ledger.current).toMatchObject({ month: '2026-12', reservedUsd: usd(STEP), settledUsd: 0 });
    expect(emptyMonthOf('2026-12', SET).limitUsd).toBe(ledger.current.limitUsd);
  });
});
