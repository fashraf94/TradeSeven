// api/_utils/playerSpend/room.test.js
//
// THE LEDGER'S ROOM READER (plans from a direction, session 1; the rulings of 22 Dec 2026, section 4: "The room reader
// in the ledger only reads. Its two answers come from the ledger's own arithmetic, never a second copy.").
//   - planRoom (ledger.js) answers exactly as planReserve admits, on every ledger tried here: the same month, the same
//     room, the same maximum, the same rule. The rows compare the two, they do not work the answer out again.
//   - readPlayerSpendRoom (store.js) reads the switch and the ledger, and writes nothing, in or out of a transaction.
//   - what a run asks for (directionPlans/money.js): one largest second-pass step as reserved and its allowance, for
//     each form; the same and the first look, for a start.
// No figure of the limit is typed here (limits.pin.test.js): every amount is read from the set or from a reservation.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { planRoom, planReserve, ROOM_ASKS_MAX, ROOM_TIMES_MAX } from './ledger.js';
import { readPlayerSpendRoom, reservePlayerSpend, ledgerRefOf } from './store.js';
import { STALE_AFTER_MS } from './limits.js';
import { formReservationOf, FORM_SPEND_LINE } from '../sharedResearch/formSpend.js';
import { runFormsAskOf, runStartAskOf, RUN_FORM_STEP_KIND, RUN_FORM_OTHER_STEPS_CENTS, RUN_FIRST_LOOK_CENTS } from '../directionPlans/money.js';
import { SET, UID, MODEL, RUNNING, DEC, NOV_LAST, STEP, at, usd, N, argsOf, ledgerWith, lineLimit, reserveLimit } from './__fixtures__/spendFixtures.js';

const LINE = 'research_forms';
const ONE = { model: MODEL, searches: 1, times: 1, plusUsd: 0 };
const roomArgs = (asks = [ONE], over = {}) => ({ uid: UID, line: LINE, nowIso: DEC, asks, ...over });
/** A ledger whose research line has `room` nano-dollars left, counting the reserve. */
const withRoom = (room) => {
  const spent = lineLimit(LINE) + reserveLimit - room;
  return ledgerWith({ [LINE]: [spent, Math.max(0, spent - lineLimit(LINE))] });
};
const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
const CENT = N(usd(lineLimit(LINE))) / Math.round(usd(lineLimit(LINE)) * 100);

afterEach(() => { vi.restoreAllMocks(); });

describe('planRoom answers as planReserve admits', () => {
  it('one reservation, across the edge of the room, nano-dollar by nano-dollar', () => {
    for (const room of [0, 1, STEP - 1, STEP, STEP + 1, 2 * STEP, lineLimit(LINE) + reserveLimit]) {
      const ledger = withRoom(room);
      const reserved = planReserve({ ledger, op: null, switchState: RUNNING }, argsOf()).result;
      const answer = planRoom({ ledger, switchState: RUNNING }, roomArgs());
      expect(answer.ok, String(room)).toBe(true);
      expect(answer.covers, String(room)).toEqual([reserved.ok]);
      if (!reserved.ok) expect(reserved.code).toBe('month_limit');
      expect(answer.covers[0]).toBe(room >= STEP);
    }
  });

  it('the line used up but the reserve not; the reserve used up; another line\'s spending eating the total: each as a reservation meets it', () => {
    const other = Object.keys(SET.lines).find((l) => l !== LINE && l !== 'reserve' && lineLimit(l) > 0);
    const ledgers = [
      ledgerWith({ [LINE]: [lineLimit(LINE), 0] }),
      ledgerWith({ [LINE]: [lineLimit(LINE) + reserveLimit, reserveLimit] }),
      ledgerWith({ [LINE]: [lineLimit(LINE) + reserveLimit - STEP + 1, reserveLimit - STEP + 1] }),
      ledgerWith({ [other]: [lineLimit(other) + reserveLimit, reserveLimit] }),
      ledgerWith({ [other]: [lineLimit(other), 0], [LINE]: [lineLimit(LINE) - STEP, 0] }),
    ];
    const answers = ledgers.map((ledger) => {
      const reserved = planReserve({ ledger, op: null, switchState: RUNNING }, argsOf()).result.ok;
      expect(planRoom({ ledger, switchState: RUNNING }, roomArgs()).covers).toEqual([reserved]);
      return reserved;
    });
    // the rows do meet both answers
    expect(new Set(answers)).toEqual(new Set([true, false]));
  });

  it('with reservations open: what is held open is not room, for the answer as for a reservation', () => {
    let ledger = null;
    let n = 0;
    for (;;) {
      const next = planReserve({ ledger, op: null, switchState: RUNNING }, argsOf({ opId: `op-${n}` }));
      const answer = planRoom({ ledger, switchState: RUNNING }, roomArgs());
      expect(answer.covers, `after ${n}`).toEqual([next.result.ok]);
      if (!next.result.ok) { expect(next.result.code).toBe('month_limit'); break; }
      ledger = next.ledger;
      n += 1;
      expect(n).toBeLessThan(50);
    }
    expect(n).toBe(Math.floor((lineLimit(LINE) + reserveLimit) / STEP));
  });

  it('an open reservation old enough for the sweep: the sweep charges what it already holds, so the answer is the same before and after it', () => {
    let ledger = null;
    const ops = {};
    for (let n = 0; ; n += 1) {
      const next = planReserve({ ledger, op: null, switchState: RUNNING }, argsOf({ opId: `op-${n}` }));
      if (!next.result.ok) break;
      ledger = next.ledger;
      ops[`op-${n}`] = next.opDoc;
    }
    const late = at(DEC, STALE_AFTER_MS + 1);
    const before = planRoom({ ledger, switchState: RUNNING }, roomArgs([ONE], { nowIso: late }));
    const swept = planReserve({ ledger, op: null, staleOps: ops, switchState: RUNNING }, argsOf({ opId: 'op-late', nowIso: late }));
    expect(swept.result).toMatchObject({ ok: false, code: 'month_limit' });
    expect(before.covers).toEqual([false]);
  });

  it('a new Eastern month: last month\'s spending is not this month\'s', () => {
    const november = ledgerWith({ [LINE]: [lineLimit(LINE) + reserveLimit, reserveLimit] }, { month: '2026-11' });
    expect(planRoom({ ledger: november, switchState: RUNNING }, roomArgs([ONE], { nowIso: NOV_LAST })).covers).toEqual([false]);
    expect(planRoom({ ledger: november, switchState: RUNNING }, roomArgs()).covers).toEqual([true]);
    expect(planRoom({ ledger: november, switchState: RUNNING }, roomArgs())).toEqual({ ok: true, month: '2026-12', covers: [true] });
  });

  it('several amounts in one read, each on its own: `times` reservations, each with its allowance beside it, as ONE amount', () => {
    const plusUsd = usd(3 * CENT);
    const each = STEP + 3 * CENT;
    for (const times of [1, 2, 3]) {
      const asks = [{ ...ONE, times, plusUsd }];
      expect(planRoom({ ledger: withRoom(times * each), switchState: RUNNING }, roomArgs(asks)).covers, String(times)).toEqual([true]);
      expect(planRoom({ ledger: withRoom(times * each - 1), switchState: RUNNING }, roomArgs(asks)).covers, String(times)).toEqual([false]);
    }
    // three asks, one room: two forms fit, three do not, one does
    const asks = [1, 2, 3].map((times) => ({ ...ONE, times, plusUsd }));
    expect(planRoom({ ledger: withRoom(2 * each), switchState: RUNNING }, roomArgs(asks)).covers).toEqual([true, true, false]);
    // an amount is covered whole or not at all: the answer for `times` is never the answer for one, said `times` times
    expect(planRoom({ ledger: withRoom(each), switchState: RUNNING }, roomArgs(asks)).covers).toEqual([true, false, false]);
  });

  it('an answer only: ok, the month and a yes or no for each amount; no dollar figure, nothing to write, the ledger untouched', () => {
    const ledger = deepFreeze(withRoom(2 * STEP));
    const answer = planRoom({ ledger, switchState: RUNNING }, roomArgs([ONE, { ...ONE, times: 3 }]));
    expect(answer).toEqual({ ok: true, month: '2026-12', covers: [true, false] });
    expect(JSON.stringify(answer)).not.toMatch(/Usd|nanos|\d\.\d/);
    // a player with no ledger yet has the whole month
    expect(planRoom({ ledger: null, switchState: RUNNING }, roomArgs())).toEqual({ ok: true, month: '2026-12', covers: [true] });
  });

  it('refused, never answered: the switch stopped, a ledger not as written, a month ahead of the clock, a model the table does not price; each as a reservation is', () => {
    const cases = [
      [{ ledger: null, switchState: { running: false, state: 'stopped' } }, roomArgs(), 'paid_calls_stopped'],
      [{ ledger: null, switchState: null }, roomArgs(), 'paid_calls_stopped'],
      [{ ledger: { ...withRoom(STEP), uid: 'someone-else' }, switchState: RUNNING }, roomArgs(), 'spend_state_invalid'],
      [{ ledger: ledgerWith({}, { month: '2027-01' }), switchState: RUNNING }, roomArgs(), 'clock_behind_spend_month'],
      [{ ledger: null, switchState: RUNNING }, roomArgs([{ ...ONE, model: { ...MODEL, id: 'a-model-no-table-prices' } }]), 'model_unpriced'],
      [{ ledger: null, switchState: RUNNING }, roomArgs([{ ...ONE, model: { ...MODEL, cacheTtl: '1h' } }]), 'pricing_unsupported'],
    ];
    for (const [read, args, code] of cases) {
      const answer = planRoom(read, args);
      expect([answer.ok, answer.code], code).toEqual([false, code]);
      expect(Object.hasOwn(answer, 'covers')).toBe(false);
      const ask = args.asks[0];
      const reserved = planReserve({ ...read, op: null }, argsOf({ model: ask.model, searches: ask.searches })).result;
      expect([reserved.ok, reserved.code], code).toEqual([false, code]);
    }
  });

  it('a malformed ask is the caller\'s mistake: thrown, as a malformed reservation is', () => {
    const bad = [
      roomArgs([]), roomArgs(Array(ROOM_ASKS_MAX + 1).fill(ONE)), roomArgs('one'),
      roomArgs([{ ...ONE, times: 0 }]), roomArgs([{ ...ONE, times: ROOM_TIMES_MAX + 1 }]), roomArgs([{ ...ONE, times: 1.5 }]),
      roomArgs([{ ...ONE, plusUsd: -1 }]), roomArgs([{ ...ONE, plusUsd: '1' }]), roomArgs([{ ...ONE, plusUsd: undefined }]),
      roomArgs([{ ...ONE, searches: -1 }]), roomArgs([{ ...ONE, model: null }]), roomArgs([null]),
      roomArgs([ONE], { line: 'reserve' }), roomArgs([ONE], { line: 'no_such_line' }), roomArgs([ONE], { uid: 'a/b' }), roomArgs([ONE], { nowIso: 'today' }),
    ];
    for (const args of bad) expect(() => planRoom({ ledger: null, switchState: RUNNING }, args), JSON.stringify(args).slice(0, 120)).toThrow();
    expect(planRoom({ ledger: null, switchState: RUNNING }, roomArgs(Array(ROOM_ASKS_MAX).fill({ ...ONE, times: ROOM_TIMES_MAX }))).ok).toBe(true);
  });
});

describe('readPlayerSpendRoom reads, and never writes', () => {
  const quiet = () => ({ warn: vi.spyOn(console, 'warn').mockImplementation(() => {}), error: vi.spyOn(console, 'error').mockImplementation(() => {}) });
  const plainly = { get: (ref) => ref.get() };

  it('outside a transaction and inside one: the switch and the ledger read, no operation read, nothing written; the answer is planRoom\'s', async () => {
    const env = makeSrFirestore({ [`playerSpend/${UID}`]: withRoom(2 * STEP) });
    const asks = [ONE, { ...ONE, times: 3 }];
    const before = JSON.stringify([...env.store.entries()]);
    const out = await readPlayerSpendRoom(plainly, env.db, roomArgs(asks));
    expect(out).toEqual(planRoom({ ledger: env.doc(`playerSpend/${UID}`), switchState: RUNNING }, roomArgs(asks)));
    expect(out.covers).toEqual([true, false]);
    const inTx = await env.db.runTransaction((tx) => readPlayerSpendRoom(tx, env.db, roomArgs(asks)));
    expect(inTx).toEqual(out);
    expect(env.writes).toEqual([]);
    expect(JSON.stringify([...env.store.entries()])).toBe(before);
    expect(env.reads.map((r) => r.path ?? r).filter((p) => String(p).includes('/ops/'))).toEqual([]);
  });

  it('a reservation made in the same transaction, after the read, meets the room the read answered', async () => {
    const env = makeSrFirestore({ [`playerSpend/${UID}`]: withRoom(STEP) });
    const out = await env.db.runTransaction(async (tx) => {
      const room = await readPlayerSpendRoom(tx, env.db, roomArgs());
      const reserved = await reservePlayerSpend(tx, env.db, argsOf());
      return { room, reserved };
    }).catch((err) => ({ thrown: err.message }));
    // the calling rule is one ledger call a transaction; this double does not hold it, so the pair runs, and agrees
    if (!out.thrown) expect([out.room.covers[0], out.reserved.ok]).toEqual([true, true]);
    const after = await readPlayerSpendRoom(plainly, env.db, roomArgs());
    expect(after.covers).toEqual([false]);
  });

  it('the switch stopped: refused and logged as every refusal is, with no figure; a ledger not as written the same', async () => {
    const { warn, error } = quiet();
    const stopped = makeSrFirestore({ 'playerSpendConfig/switch': { paidCalls: 'stopped' } });
    expect(await readPlayerSpendRoom(plainly, stopped.db, roomArgs())).toMatchObject({ ok: false, code: 'paid_calls_stopped' });
    const broken = makeSrFirestore({ [`playerSpend/${UID}`]: { v: 99 } });
    expect(await readPlayerSpendRoom(plainly, broken.db, roomArgs())).toMatchObject({ ok: false, code: 'spend_state_invalid' });
    expect(stopped.writes).toEqual([]);
    expect(broken.writes).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
    for (const call of [...warn.mock.calls, ...error.mock.calls]) expect(String(call[0])).toMatch(/readPlayerSpendRoom .*nothing written$/);
    for (const call of [...warn.mock.calls, ...error.mock.calls]) expect(String(call[0])).not.toMatch(/\d\.\d/);
    await expect(readPlayerSpendRoom(plainly, stopped.db, roomArgs([ONE], { uid: '' }))).rejects.toThrow(/uid/);
    expect(ledgerRefOf(stopped.db, UID).path).toBe(`playerSpend/${UID}`);
  });
});

describe('what a run asks the month for', () => {
  const maxOf = (kind) => {
    const { model, searches } = formReservationOf(kind);
    return N(planReserve({ ledger: null, op: null, switchState: RUNNING }, argsOf({ model, searches, purpose: `form_${kind}` })).opDoc.maxUsd);
  };

  it('the second pass\'s largest step as reserved is `fill`: no step a chosen form can take reserves more', () => {
    expect(RUN_FORM_STEP_KIND).toBe('fill');
    for (const kind of ['fill', 'retry']) expect(maxOf(kind), kind).toBeLessThanOrEqual(maxOf('fill'));
    expect(maxOf('retry')).toBeLessThan(maxOf('fill'));
  });

  it('a form: that step as the ledger reserves it, and the allowance for its other steps; `n` forms as one amount', () => {
    const { model, searches } = formReservationOf('fill');
    for (const n of [1, 2, 3]) {
      const ask = runFormsAskOf(n);
      expect(ask).toEqual({ model, searches, times: n, plusUsd: RUN_FORM_OTHER_STEPS_CENTS / 100 });
      const amount = n * (maxOf('fill') + RUN_FORM_OTHER_STEPS_CENTS * CENT);
      expect(planRoom({ ledger: withRoom(amount), switchState: RUNNING }, roomArgs([ask], { line: FORM_SPEND_LINE })).covers, String(n)).toEqual([true]);
      expect(planRoom({ ledger: withRoom(amount - 1), switchState: RUNNING }, roomArgs([ask], { line: FORM_SPEND_LINE })).covers, String(n)).toEqual([false]);
    }
  });

  it('a start: one form and the first look', () => {
    const ask = runStartAskOf();
    expect(ask).toEqual({ ...runFormsAskOf(1), plusUsd: (RUN_FORM_OTHER_STEPS_CENTS + RUN_FIRST_LOOK_CENTS) / 100 });
    const amount = maxOf('fill') + (RUN_FORM_OTHER_STEPS_CENTS + RUN_FIRST_LOOK_CENTS) * CENT;
    expect(planRoom({ ledger: withRoom(amount), switchState: RUNNING }, roomArgs([ask], { line: FORM_SPEND_LINE })).covers).toEqual([true]);
    expect(planRoom({ ledger: withRoom(amount - 1), switchState: RUNNING }, roomArgs([ask], { line: FORM_SPEND_LINE })).covers).toEqual([false]);
  });

  it('a fresh month covers three forms, and a start', () => {
    expect(planRoom({ ledger: null, switchState: RUNNING }, roomArgs([runFormsAskOf(3), runStartAskOf()], { line: FORM_SPEND_LINE })).covers).toEqual([true, true]);
    expect(FORM_SPEND_LINE).toBe(LINE);
  });
});
