// api/_utils/playerSpend/refusals.test.js
//
// The count of refused steps (beta task 2.3, session 2; the founder's answer 1 to session 1's questions): ONE separate
// best-effort write, outside any transaction, one call with no retry of our own and a short deadline, adding one to a
// count by code and month. It never throws, and its failure is logged only. On a small double that keeps a merge and an increment as
// Firestore does, and on one that records the write exactly as it is sent.

import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  PLAYER_SPEND_REFUSALS_COLLECTION, COUNTED_REFUSAL_CODES, REFUSAL_COUNT_DEADLINE_MS, REFUSAL_COUNT_VERSION, refusalCountRefOf,
  countPlayerSpendRefusal, refusalCountsOf,
} from './refusals.js';

const DEC = '2026-12-17T15:00:00.000Z';
const NOV_LAST = '2026-12-01T04:59:59.999Z'; // 30 Nov, 11:59:59.999 PM Eastern
/** An increment as the route hands it in (firebase-admin's FieldValue.increment), as a plain marker the doubles read. */
const increment = (n) => ({ increment: n });

/** A database of plain documents that applies a merge with increments as Firestore does; `set` may be held or fail. */
function countsDb({ hold = null, fail = null } = {}) {
  const docs = new Map();
  const writes = [];
  const apply = (prior, patch) => {
    const out = { ...(prior ?? {}) };
    for (const [k, v] of Object.entries(patch)) {
      if (v && typeof v === 'object' && Object.keys(v).length === 1 && Number.isInteger(v.increment)) out[k] = (Number.isInteger(out[k]) ? out[k] : 0) + v.increment;
      else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = apply(out[k], v);
      else out[k] = v;
    }
    return out;
  };
  const db = {
    collection: (c) => ({
      doc: (id) => ({
        path: `${c}/${id}`,
        set: async (data, opts) => {
          writes.push({ path: `${c}/${id}`, data, opts });
          if (hold) await hold;
          if (fail) throw fail;
          docs.set(`${c}/${id}`, opts?.merge ? apply(docs.get(`${c}/${id}`), data) : data);
        },
      }),
    }),
  };
  return { db, docs, writes };
}

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the count of refused steps', () => {
  it('its place: one document a player and month, server only; the codes counted: no room and a stopped switch', () => {
    expect(PLAYER_SPEND_REFUSALS_COLLECTION).toBe('playerSpendRefusals');
    expect(refusalCountRefOf(countsDb().db, 'u1', '2026-12').path).toBe('playerSpendRefusals/2026-12_u1');
    expect(COUNTED_REFUSAL_CODES).toEqual(['month_limit', 'paid_calls_stopped']);
    expect(Object.isFrozen(COUNTED_REFUSAL_CODES)).toBe(true);
    expect(REFUSAL_COUNT_DEADLINE_MS).toBe(1_500);
  });

  it('ONE write: a merge adding one to the code\'s count in the player\'s Eastern month, nothing else', async () => {
    const { db, writes } = countsDb();
    expect(await countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: DEC, increment })).toBe(true);
    expect(writes).toEqual([{
      path: 'playerSpendRefusals/2026-12_u1',
      data: { v: REFUSAL_COUNT_VERSION, uid: 'u1', month: '2026-12', counts: { month_limit: { increment: 1 } }, updatedAt: DEC },
      opts: { merge: true },
    }]);
    // the last moment of November, Eastern, counts in November
    await countPlayerSpendRefusal(db, { uid: 'u1', code: 'paid_calls_stopped', nowIso: NOV_LAST, increment });
    expect(writes[1].path).toBe('playerSpendRefusals/2026-11_u1');
  });

  it('counts add up by code, apart for each player and month, and the reader shows them', async () => {
    const { db, docs } = countsDb();
    for (const code of ['month_limit', 'month_limit', 'paid_calls_stopped']) await countPlayerSpendRefusal(db, { uid: 'u1', code, nowIso: DEC, increment });
    await countPlayerSpendRefusal(db, { uid: 'u2', code: 'month_limit', nowIso: DEC, increment });
    await countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: NOV_LAST, increment });
    expect(refusalCountsOf(docs.get('playerSpendRefusals/2026-12_u1'))).toEqual({ month_limit: 2, paid_calls_stopped: 1 });
    expect(refusalCountsOf(docs.get('playerSpendRefusals/2026-12_u2'))).toEqual({ month_limit: 1, paid_calls_stopped: 0 });
    expect(refusalCountsOf(docs.get('playerSpendRefusals/2026-11_u1'))).toEqual({ month_limit: 1, paid_calls_stopped: 0 });
  });

  it('a write that fails: false, one log line, never a throw', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db, writes } = countsDb({ fail: new Error('UNAVAILABLE: the write failed') });
    await expect(countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: DEC, increment })).resolves.toBe(false);
    expect(writes).toHaveLength(1); // one call, no retry of our own (the SDK's own transport resend is below this double)
    expect(err.mock.calls.map((c) => c[0])).toEqual(['[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_FAILED month_limit u1: UNAVAILABLE: the write failed']);
  });

  it('a write not confirmed by its deadline: false at the deadline, logged; its late failure logged too; one call', async () => {
    vi.useFakeTimers();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    let release;
    const hold = new Promise((r) => { release = r; });
    const { db, writes } = countsDb({ hold, fail: new Error('DEADLINE_EXCEEDED') });
    const out = countPlayerSpendRefusal(db, { uid: 'u1', code: 'paid_calls_stopped', nowIso: DEC, increment, deadlineMs: 50 });
    await vi.advanceTimersByTimeAsync(49);
    expect(err).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(out).resolves.toBe(false);
    expect(err.mock.calls.map((c) => c[0])).toEqual(['[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_UNCONFIRMED paid_calls_stopped u1 after 50 ms']);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(err.mock.calls.map((c) => c[0])[1]).toBe('[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_FAILED paid_calls_stopped u1 (late): DEADLINE_EXCEEDED');
    expect(writes).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a confirmed write clears its deadline: no timer is left behind', async () => {
    vi.useFakeTimers();
    const { db } = countsDb();
    await expect(countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: DEC, increment })).resolves.toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['another code (the open list full)', { code: 'open_full' }],
    ['a fault code', { code: 'spend_state_invalid' }],
    ['no player id', { uid: '' }],
    ['a path in the id', { uid: 'u1/ops' }],
    ['no time', { nowIso: 'yesterday' }],
    ['no increment handed in', { increment: null }],
  ])('%s: nothing written, false, one log line, never a throw', async (_, over) => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db, writes } = countsDb();
    await expect(countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: DEC, increment, ...over })).resolves.toBe(false);
    expect(writes).toEqual([]);
    expect(err).toHaveBeenCalledTimes(1);
    expect(err.mock.calls[0][0]).toMatch(/^\[PlayerSpend\] PLAYER_SPEND_REFUSAL_COUNT_FAILED /);
  });

  it('a database that throws when touched: false, never a throw', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const db = new Proxy({}, { get() { throw new Error('test: touched'); } });
    await expect(countPlayerSpendRefusal(db, { uid: 'u1', code: 'month_limit', nowIso: DEC, increment })).resolves.toBe(false);
  });

  it('the reader: none, zero for each code; a count that is not a whole positive number, zero', () => {
    expect(refusalCountsOf(null)).toEqual({ month_limit: 0, paid_calls_stopped: 0 });
    expect(refusalCountsOf({ counts: null })).toEqual({ month_limit: 0, paid_calls_stopped: 0 });
    expect(refusalCountsOf({ counts: { month_limit: 2.5, paid_calls_stopped: -1, open_full: 4 } })).toEqual({ month_limit: 0, paid_calls_stopped: 0 });
    expect(refusalCountsOf({ counts: { month_limit: 3, paid_calls_stopped: '2' } })).toEqual({ month_limit: 3, paid_calls_stopped: 0 });
  });
});
