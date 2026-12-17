// api/_utils/playerSpend/ledger.test.js
//
// The player's ledger, its pure plans (beta task 2.3, session 1). Every amount is derived from limits.js and the price
// table; the figures themselves are pinned only in limits.pin.test.js. The plans run here on a small pure world that
// applies what each plan says to write, as store.js does inside a transaction (store.test.js runs them in Firestore
// doubles, races included).
//   - a reservation: the most the call can cost, exactly; no dollar figure in any answer; the switch first, then a
//     replay, then the money; every refusal writes nothing;
//   - the line, the reserve and the total: line first, then the reserve, never another line; the total on its own;
//     exactly the limit is allowed;
//   - a settlement: the difference released exactly, thirteen calls exact, never rounded down, an unknown part charged
//     at its maximum, a part above its set-aside recorded as it is and flagged;
//   - a release only where no model call and no search was made;
//   - a settlement that never arrives: charged in full by the next reservation, the late settlement answered;
//   - the open list full; the Eastern month and a clock behind it; a lowered limit mid-month; a ledger that fails closed;
//   - the reader for us.

import { describe, it, expect } from 'vitest';
import {
  planReserve, planSettle, planRelease, staleOpenIdsOf, monthViewOf, emptyMonthOf, limitSetProblem, ledgerProblem,
  callLinesOf, RESERVE_REFUSALS, CHARGE_ABOVE_RESERVATION, PLAYER_SPEND_VERSION,
} from './ledger.js';
import { RESERVE_LINE, SEARCH_SET_ASIDE_USD, STALE_AFTER_MS, OPEN_MAX } from './limits.js';
import { incurredChargeNanos } from './money.js';
import {
  SET, UID, MODEL, RUNNING, DEC, NOV_LAST, DEC_FIRST, ATTEMPT, SET_ASIDE, STEP, at, usd, N, argsOf, setOf, usageOf, priced,
  ledgerWith, lineLimit, reserveLimit,
} from './__fixtures__/spendFixtures.js';

/** A pure world: the ledger and the operations, changed only by what each plan says to write. */
function world({ ledger = null, ops = {} } = {}) {
  const w = { ledger, ops: { ...ops }, writes: 0 };
  const apply = (plan, opId) => {
    if (!plan.ledger) return plan;
    w.writes += 1;
    w.ledger = plan.ledger;
    if (plan.opDoc) w.ops[opId] = plan.opDoc;
    if (plan.opPatch) w.ops[opId] = { ...w.ops[opId], ...plan.opPatch };
    for (const [id, p] of Object.entries(plan.stalePatches ?? {})) w.ops[id] = { ...w.ops[id], ...p };
    return plan;
  };
  w.reserve = (over = {}, { switchState = RUNNING, set } = {}) => {
    const a = argsOf(over);
    const staleOps = Object.fromEntries(staleOpenIdsOf(w.ledger, a.nowIso).map((id) => [id, w.ops[id] ?? null]));
    return apply(planReserve({ ledger: w.ledger, op: w.ops[a.opId] ?? null, staleOps, switchState }, a, set), a.opId);
  };
  w.settle = (opId, { attempts = [usageOf()], searches = [0.005], nowIso = at(DEC, 20_000) } = {}) => apply(planSettle({ ledger: w.ledger, op: w.ops[opId] ?? null }, { uid: UID, opId, nowIso, attempts, searches }), opId);
  w.release = (opId, { nowIso = at(DEC, 20_000), modelCalls = 0, searches = 0 } = {}) => apply(planRelease({ ledger: w.ledger, op: w.ops[opId] ?? null }, { uid: UID, opId, nowIso, modelCalls, searches }), opId);
  w.cur = () => w.ledger.current;
  w.line = (line = 'research_forms') => w.ledger.current.lines[line];
  return w;
}

describe('a reservation sets aside the most the call can cost', () => {
  it('two attempts at their priced ceilings and the search set-aside, exactly, on the line, the month and the open list', () => {
    const w = world();
    const plan = w.reserve();
    expect(plan.result).toEqual({ ok: true, idempotentReplay: false, opId: 'op-1', month: '2026-12', line: 'research_forms', fromReserve: false, staleSettled: 0 });
    expect(N(w.ops['op-1'].maxUsd)).toBe(STEP);
    expect(w.ops['op-1']).toMatchObject({
      v: PLAYER_SPEND_VERSION, uid: UID, opId: 'op-1', sessionId: 's1', line: 'research_forms', purpose: 'form_step', month: '2026-12',
      limitSet: { name: SET.name, version: SET.version, totalUsd: SET.totalUsd },
      model: { ...MODEL, attemptMaxUsd: usd(ATTEMPT) }, searches: { count: 1, setAsideUsd: SEARCH_SET_ASIDE_USD },
      fromLineUsd: usd(STEP), fromReserveUsd: 0, state: 'reserved', reservedAt: DEC, closedBy: null, chargeUsd: null,
    });
    expect(w.cur()).toMatchObject({ month: '2026-12', limitSet: { name: SET.name, version: SET.version }, limitUsd: SET.totalUsd, reservedUsd: usd(STEP), settledUsd: 0 });
    expect(w.line()).toEqual({ limitUsd: SET.lines.research_forms, calls: 1, reservedUsd: usd(STEP), settledUsd: 0, reservedFromReserveUsd: 0, settledFromReserveUsd: 0 });
    expect(w.ledger.open).toEqual({ 'op-1': { line: 'research_forms', month: '2026-12', maxUsd: usd(STEP), fromReserveUsd: 0, reservedAt: DEC } });
    expect(Object.keys(w.cur().lines)).toEqual(callLinesOf(SET));
  });
  it('a step without a search sets aside no search; a retry with one attempt sets aside one', () => {
    const w = world();
    w.reserve({ opId: 'a', searches: 0 });
    w.reserve({ opId: 'b', searches: 0, model: { ...MODEL, attempts: 1 } });
    expect(N(w.ops.a.maxUsd)).toBe(MODEL.attempts * ATTEMPT);
    expect(N(w.ops.b.maxUsd)).toBe(ATTEMPT);
  });
  it('no answer carries a dollar figure: not a reservation, a replay, a refusal, a settlement or a release', () => {
    const w = world();
    const answers = [w.reserve().result, w.reserve().result, w.reserve({ opId: 'x', model: { ...MODEL, id: 'no-such-model' } }).result,
      w.reserve({ opId: 'y' }, { switchState: { running: false, state: 'stopped' } }).result, w.settle('op-1').result];
    w.reserve({ opId: 'r' });
    answers.push(w.release('r').result, w.settle('op-1').result, w.reserve({ opId: 'big' }, { set: setOf({ totalUsd: usd(STEP) }) }).result);
    // No figure at all, in dollars or in whole nano-dollars, at any depth: the only numbers an answer may carry are two
    // counts (stale reservations settled, parts charged at their maximum) and the price table's version.
    const COUNTS = new Set(['staleSettled', 'unknownParts', 'priceTableVersion']);
    const numbersIn = (v, at = '') => (typeof v === 'number' ? [at] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => numbersIn(x, at ? `${at}.${k}` : k)) : []);
    const figuresIn = (v) => (typeof v === 'string' ? (/\d\.\d|\$/.test(v) ? [v] : []) : v && typeof v === 'object' ? Object.values(v).flatMap(figuresIn) : []);
    for (const a of answers) {
      expect(JSON.stringify(a)).not.toMatch(/usd|nano|dollar/i);
      expect(numbersIn(a).filter((k) => !COUNTS.has(k)), JSON.stringify(a)).toEqual([]);
      expect(figuresIn(a), JSON.stringify(a)).toEqual([]);
    }
  });
  it('a model the price table does not know is refused, and nothing is written', () => {
    const w = world();
    expect(w.reserve({ model: { ...MODEL, id: 'claude-unknown' } }).result).toMatchObject({ ok: false, code: 'model_unpriced', modelId: 'claude-unknown' });
    expect(w.writes).toBe(0);
  });
  it('malformed arguments throw before anything is planned', () => {
    const w = world();
    for (const over of [{ uid: '' }, { uid: 'a/b' }, { uid: '__x__' }, { opId: '../x' }, { line: RESERVE_LINE }, { line: 'desks' }, { purpose: '' },
      { sessionId: undefined }, { model: { ...MODEL, attempts: 0 } }, { model: { ...MODEL, maxInputTokens: 0 } }, { searches: -1 }, { searches: 1.5 },
      { nowIso: '2026-12-17T15:00:00' }]) {
      expect(() => w.reserve(over), JSON.stringify(over)).toThrow();
    }
    expect(w.writes).toBe(0);
  });
});

describe('the order of a reservation\'s checks: the switch, then a replay, then the money', () => {
  it('a stopped or malformed switch refuses, writing nothing', () => {
    for (const switchState of [{ running: false, state: 'stopped' }, { running: false, state: 'malformed' }, undefined, null, { running: 'yes', state: 'running' }]) {
      const plan = planReserve({ ledger: null, op: null, staleOps: {}, switchState }, argsOf());
      expect(plan.result, JSON.stringify(switchState)).toMatchObject({ ok: false, code: 'paid_calls_stopped' });
      expect([plan.ledger, plan.opDoc, plan.stalePatches]).toEqual([null, null, {}]);
    }
  });
  it('a stopped switch refuses even the replay of a reservation still open (a stop cannot be stepped round)', () => {
    const w = world();
    w.reserve();
    expect(w.reserve({}, { switchState: { running: false, state: 'stopped' } }).result).toEqual({ ok: false, code: 'paid_calls_stopped', switch: 'stopped' });
  });
  it('a replay of an open reservation answers it again and writes nothing; another call under the id is a conflict', () => {
    const w = world();
    w.reserve();
    const before = JSON.stringify(w.ledger);
    expect(w.reserve().result).toEqual({ ok: true, idempotentReplay: true, opId: 'op-1', month: '2026-12', line: 'research_forms' });
    for (const over of [{ searches: 0 }, { sessionId: 's2' }, { purpose: 'form_read' }, { line: 'monitoring' }, { model: { ...MODEL, attempts: 1 } }, { model: { ...MODEL, maxOutputTokens: 300 } }]) {
      expect(w.reserve(over).result, JSON.stringify(over)).toEqual({ ok: false, code: 'op_id_conflict' });
    }
    expect(JSON.stringify(w.ledger)).toBe(before);
    expect(w.writes).toBe(1);
  });
  it('a closed reservation is never answered as open: a paid call cannot run on money already settled or released', () => {
    const w = world();
    w.reserve({ opId: 'a' });
    w.settle('a');
    w.reserve({ opId: 'b' });
    w.release('b');
    expect(w.reserve({ opId: 'a' }).result).toEqual({ ok: false, code: 'op_already_closed' });
    expect(w.reserve({ opId: 'b' }).result).toEqual({ ok: false, code: 'op_already_closed' });
  });
});

describe('the line, then the reserve, never another line; the month\'s total on its own', () => {
  it('a line whose own room is spent draws on the reserve', () => {
    const w = world({ ledger: ledgerWith({ research_forms: [lineLimit('research_forms') - 1000] }) });
    expect(w.reserve().result).toMatchObject({ ok: true, fromReserve: true });
    expect(w.ops['op-1']).toMatchObject({ fromLineUsd: usd(1000), fromReserveUsd: usd(STEP - 1000) });
    expect(w.line()).toMatchObject({ reservedUsd: usd(STEP), reservedFromReserveUsd: usd(STEP - 1000) });
  });
  it('with the line and the reserve spent, a step is refused though other lines and the total have room', () => {
    const w = world({ ledger: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit - STEP + 1, reserveLimit - STEP + 1] }) });
    expect(w.reserve().result).toEqual({ ok: false, code: 'month_limit', why: 'line' });
    expect(w.writes).toBe(0);
  });
  it('the archetype line has no room of its own: it draws on the reserve only', () => {
    const w = world();
    w.reserve({ line: 'archetype' });
    expect(N(SET.lines.archetype)).toBe(0);
    expect(w.ops['op-1']).toMatchObject({ fromLineUsd: 0, fromReserveUsd: usd(STEP) });
    const full = world({ ledger: ledgerWith({ monitoring: [reserveLimit, reserveLimit] }) });
    expect(full.reserve({ line: 'archetype' }).result).toEqual({ ok: false, code: 'month_limit', why: 'line' });
  });
  it('the total is checked on its own: a set whose total is below its lines refuses on the total while the line has room', () => {
    const lowered = setOf({ totalUsd: usd(2 * STEP - 1) });
    const w = world();
    expect(w.reserve({ opId: 'a' }, { set: lowered }).result.ok).toBe(true);
    expect(w.reserve({ opId: 'b' }, { set: lowered }).result).toEqual({ ok: false, code: 'month_limit', why: 'total' });
    expect(N(w.line().limitUsd) - N(w.line().reservedUsd)).toBeGreaterThan(STEP);
  });
  it('exactly the limit is allowed; one nano-dollar more is refused (the total, the line and the reserve alike)', () => {
    const exact = setOf({ totalUsd: usd(STEP) });
    expect(world().reserve({}, { set: exact }).result.ok).toBe(true);
    expect(world().reserve({}, { set: setOf({ totalUsd: usd(STEP - 1) }) }).result).toEqual({ ok: false, code: 'month_limit', why: 'total' });
    const lineExact = setOf({ lines: { research_forms: usd(STEP - 1000), [RESERVE_LINE]: usd(1000) } });
    expect(world().reserve({}, { set: lineExact }).result.ok).toBe(true);
    const lineShort = setOf({ lines: { research_forms: usd(STEP - 1000), [RESERVE_LINE]: usd(999) } });
    expect(world().reserve({}, { set: lineShort }).result).toEqual({ ok: false, code: 'month_limit', why: 'line' });
  });
  it('a player whose month is nearly full is refused the next paid step and nothing is written; it resumes next month', () => {
    const nearlyFull = ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit - 1, reserveLimit - 1] });
    const w = world({ ledger: nearlyFull });
    const before = JSON.stringify(w.ledger);
    expect(w.reserve().result).toEqual({ ok: false, code: 'month_limit', why: 'line' });
    expect(JSON.stringify(w.ledger)).toBe(before);
    expect(w.ops).toEqual({});
    expect(w.reserve({ nowIso: '2027-01-01T05:00:00.000Z' }).result).toMatchObject({ ok: true, month: '2027-01' });
    expect(w.ledger.lastMonth).toEqual(nearlyFull.current);
  });
});

describe('a settlement records what the call cost and releases the rest', () => {
  it('a reservation at its maximum followed by a small real charge releases the difference exactly', () => {
    const w = world();
    w.reserve();
    const u = usageOf(9_000, 700);
    const charge = priced(u) + incurredChargeNanos(0.0045);
    expect(w.settle('op-1', { attempts: [u], searches: [0.0045] }).result).toEqual({ ok: true, idempotentReplay: false, opId: 'op-1', month: '2026-12', where: 'current', unknownParts: 0 });
    expect(w.ops['op-1']).toMatchObject({ state: 'settled', closedBy: 'settle', chargeUsd: usd(charge), releasedUsd: usd(STEP - charge), modelChargeUsd: usd(priced(u)), attemptsMade: 1, searchesMade: 1, unknownParts: 0, chargeAboveReservation: null });
    expect(w.cur()).toMatchObject({ reservedUsd: 0, settledUsd: usd(charge) });
    expect(w.line()).toMatchObject({ reservedUsd: 0, settledUsd: usd(charge), reservedFromReserveUsd: 0, settledFromReserveUsd: 0 });
    expect(w.ledger.open).toEqual({});
  });
  it('thirteen honest calls never add up to a figure above their sum: the month holds their exact sum', () => {
    const w = world();
    let sum = 0;
    for (let i = 0; i < 13; i += 1) {
      const u = usageOf(4_771 + i * 13, 220 + i);
      w.reserve({ opId: `c${i}`, searches: 0 });
      w.settle(`c${i}`, { attempts: [u], searches: [] });
      sum += priced(u);
    }
    expect(N(w.cur().settledUsd)).toBe(sum);
    expect(N(w.line().settledUsd)).toBe(sum);
    expect(w.cur().reservedUsd).toBe(0);
  });
  it('a charge is never rounded down: a fraction of a nano-dollar is charged as a whole one', () => {
    const w = world();
    w.reserve();
    w.settle('op-1', { attempts: [usageOf()], searches: [0.0050000004] });
    expect(N(w.ops['op-1'].searchChargeUsd)).toBe(5_000_001);
  });
  it('an attempt the price table no longer prices (its model gone since the reservation) is charged at its maximum, never at zero', () => {
    const w = world();
    w.reserve();
    w.ops['op-1'] = { ...w.ops['op-1'], model: { ...w.ops['op-1'].model, id: 'claude-retired-since' } };
    expect(w.settle('op-1', { attempts: [usageOf()], searches: [0.004] }).result).toMatchObject({ ok: true, unknownParts: 1 });
    expect(N(w.ops['op-1'].modelChargeUsd)).toBe(ATTEMPT);
    expect(N(w.ops['op-1'].chargeUsd)).toBe(ATTEMPT + incurredChargeNanos(0.004));
  });
  it('an attempt whose usage cannot be read, and a search that reports no cost, are each charged at their maximum', () => {
    for (const attempt of [null, undefined, {}, { inputTokens: '9000', outputTokens: 10 }, { inputTokens: 0, outputTokens: 10 }, { inputTokens: 10.5, outputTokens: 1 }, { inputTokens: 10, outputTokens: 1, cacheReadTokens: -1 }]) {
      const w = world();
      w.reserve();
      w.settle('op-1', { attempts: [attempt], searches: [0.004] });
      expect(N(w.ops['op-1'].modelChargeUsd), JSON.stringify(attempt)).toBe(ATTEMPT);
      expect(w.ops['op-1'].unknownParts).toBe(1);
    }
    for (const search of [null, undefined, 0, -0.002, Number.NaN, '0.004']) {
      const w = world();
      w.reserve();
      w.settle('op-1', { attempts: [usageOf()], searches: [search] });
      expect(N(w.ops['op-1'].searchChargeUsd), String(search)).toBe(SET_ASIDE);
      expect(w.cur().flags.unknownParts).toBe(1);
    }
  });
  it('a first attempt that failed unseen and a second that answered: the first at its maximum, the second as priced', () => {
    const w = world();
    w.reserve();
    w.settle('op-1', { attempts: [null, usageOf()], searches: [0.004] });
    expect(N(w.ops['op-1'].modelChargeUsd)).toBe(ATTEMPT + priced(usageOf()));
  });
  it('a charge above the set-aside is recorded as it is and flagged, never clamped', () => {
    const w = world();
    w.reserve();
    const over = w.settle('op-1', { attempts: [null, null, null], searches: [null] });
    expect(over.result.flags).toEqual([CHARGE_ABOVE_RESERVATION]);
    expect(N(w.ops['op-1'].chargeUsd)).toBe(3 * ATTEMPT + SET_ASIDE);
    expect(w.ops['op-1'].chargeAboveReservation).toEqual({ modelOverUsd: usd(ATTEMPT), searchOverUsd: 0 });
    expect(w.ops['op-1'].releasedUsd).toBe(0);
    expect(w.cur()).toMatchObject({ reservedUsd: 0, settledUsd: usd(3 * ATTEMPT + SET_ASIDE), flags: { chargeAboveReservation: 1, staleAtMaximum: 0, unknownParts: 4 } });
  });
  it('a search reported above its set-aside is flagged though the whole charge is under the maximum', () => {
    const w = world();
    w.reserve();
    const searchUsd = usd(SET_ASIDE + 7);
    w.settle('op-1', { attempts: [usageOf()], searches: [searchUsd] });
    expect(w.ops['op-1'].chargeAboveReservation).toEqual({ modelOverUsd: 0, searchOverUsd: usd(7) });
    expect(N(w.ops['op-1'].chargeUsd)).toBeLessThan(STEP);
  });
  it('a settlement charges the line\'s part first, then the reserve\'s', () => {
    const w = world({ ledger: ledgerWith({ research_forms: [lineLimit('research_forms') - 1000] }) });
    w.reserve();
    w.settle('op-1', { attempts: [usageOf()], searches: [0.004] });
    const charge = priced(usageOf()) + incurredChargeNanos(0.004);
    expect(w.ops['op-1'].chargeFromReserveUsd).toBe(usd(charge - 1000));
    expect(w.line()).toMatchObject({ settledFromReserveUsd: usd(charge - 1000), reservedFromReserveUsd: 0 });
  });
  it('a replay of the same settlement is answered and writes nothing; a different one is a conflict', () => {
    const w = world();
    w.reserve();
    w.settle('op-1');
    const before = JSON.stringify(w);
    expect(w.settle('op-1').result).toEqual({ ok: true, idempotentReplay: true, opId: 'op-1', month: '2026-12' });
    expect(w.settle('op-1', { searches: [0.006] }).result).toEqual({ ok: false, code: 'op_id_conflict', opId: 'op-1' });
    expect(JSON.stringify(w)).toBe(before);
  });
  it('a settlement of an operation never reserved is refused; a settlement that made nothing must be a release', () => {
    expect(world().settle('nope').result).toEqual({ ok: false, code: 'reservation_not_found', opId: 'nope' });
    const w = world();
    w.reserve();
    expect(() => w.settle('op-1', { attempts: [], searches: [] })).toThrow(/release/);
    expect(() => planSettle({ ledger: w.ledger, op: w.ops['op-1'] }, { uid: UID, opId: 'op-1', nowIso: DEC, searches: [] })).toThrow(/stated/);
  });
});

describe('a release, only where no model call and no search was made', () => {
  it('the caller must say so: modelCalls 0 and searches 0, nothing looser', () => {
    const w = world();
    w.reserve();
    for (const over of [{ modelCalls: undefined }, { searches: undefined }, {}, { modelCalls: 1 }, { searches: 1 }, { modelCalls: '0' }, { modelCalls: null }, { searches: false }]) {
      const args = { uid: UID, opId: 'op-1', nowIso: DEC, modelCalls: 0, searches: 0, ...over };
      if (Object.keys(over).length === 0) { delete args.modelCalls; delete args.searches; }
      expect(() => planRelease({ ledger: w.ledger, op: w.ops['op-1'] }, args), JSON.stringify(over)).toThrow(/no model call and no search/);
    }
    expect(w.ops['op-1'].state).toBe('reserved');
  });
  it('releases the whole maximum; a replay is answered; a settlement after it, and a release after a settlement, are conflicts', () => {
    const w = world();
    w.reserve({ opId: 'a' });
    expect(w.release('a').result).toMatchObject({ ok: true, idempotentReplay: false, unknownParts: 0 });
    expect(w.ops.a).toMatchObject({ state: 'released', closedBy: 'release', chargeUsd: 0, releasedUsd: usd(STEP), attemptsMade: 0, searchesMade: 0 });
    expect(w.cur()).toMatchObject({ reservedUsd: 0, settledUsd: 0 });
    expect(w.release('a').result).toMatchObject({ ok: true, idempotentReplay: true });
    expect(w.settle('a').result).toEqual({ ok: false, code: 'op_id_conflict', opId: 'a' });
    w.reserve({ opId: 'b' });
    w.settle('b');
    expect(w.release('b').result).toEqual({ ok: false, code: 'op_id_conflict', opId: 'b' });
  });
});

describe('a settlement that never arrives stays charged in full', () => {
  it(`the player's next reservation, ${STALE_AFTER_MS / 60_000} minutes on, settles it at its maximum first`, () => {
    const w = world();
    w.reserve({ opId: 'lost' });
    expect(w.reserve({ opId: 'early', nowIso: at(DEC, STALE_AFTER_MS - 1) }).result.staleSettled).toBe(0);
    expect(w.ops.lost.state).toBe('reserved');
    expect(w.reserve({ opId: 'next', nowIso: at(DEC, STALE_AFTER_MS) }).result).toMatchObject({ ok: true, staleSettled: 1 });
    expect(w.ops.lost).toMatchObject({ state: 'settled', closedBy: 'stale_sweep', closedAt: at(DEC, STALE_AFTER_MS), chargeUsd: usd(STEP), releasedUsd: 0, attemptsMade: null, unknownParts: MODEL.attempts + 1 });
    expect(Object.keys(w.ledger.open).sort()).toEqual(['early', 'next']);
    expect(w.cur()).toMatchObject({ reservedUsd: usd(2 * STEP), settledUsd: usd(STEP), flags: { staleAtMaximum: 1, chargeAboveReservation: 0, unknownParts: MODEL.attempts + 1 } });
  });
  it('the late settlement is answered, and nothing is charged twice or written', () => {
    const w = world();
    w.reserve({ opId: 'lost' });
    w.reserve({ opId: 'next', nowIso: at(DEC, STALE_AFTER_MS) });
    const before = JSON.stringify(w);
    expect(w.settle('lost', { nowIso: at(DEC, STALE_AFTER_MS + 1) }).result).toEqual({ ok: true, idempotentReplay: false, closedEarlier: 'stale_sweep', opId: 'lost', month: '2026-12' });
    expect(w.release('lost').result).toMatchObject({ ok: true, closedEarlier: 'stale_sweep' });
    expect(JSON.stringify(w)).toBe(before);
  });
  it('a refused reservation settles nothing: the sweep is part of the reservation it rides on', () => {
    const w = world();
    w.reserve({ opId: 'lost' });
    expect(w.reserve({ opId: 'next', nowIso: at(DEC, STALE_AFTER_MS) }, { switchState: { running: false, state: 'stopped' } }).result.ok).toBe(false);
    expect(w.ops.lost.state).toBe('reserved');
    expect(() => planReserve({ ledger: w.ledger, op: null, staleOps: {}, switchState: RUNNING }, argsOf({ opId: 'n', nowIso: at(DEC, STALE_AFTER_MS) }))).toThrow(/was not read/);
  });
  it('a stale entry whose operation is missing or not open fails closed', () => {
    const w = world();
    w.reserve({ opId: 'lost' });
    const later = argsOf({ opId: 'n', nowIso: at(DEC, STALE_AFTER_MS) });
    for (const stale of [null, { ...w.ops.lost, state: 'settled' }, { ...w.ops.lost, maxUsd: usd(STEP + 1000), model: { ...w.ops.lost.model } }]) {
      expect(planReserve({ ledger: w.ledger, op: null, staleOps: { lost: stale }, switchState: RUNNING }, later).result).toMatchObject({ ok: false, code: 'spend_state_invalid' });
    }
  });
});

describe(`the open list holds at most ${OPEN_MAX}`, () => {
  it('full of reservations not yet stale: the next is refused, never admitted, and nothing is written', () => {
    const w = world();
    for (let i = 0; i < OPEN_MAX; i += 1) w.reserve({ opId: `o${i}`, searches: 0, model: { ...MODEL, attempts: 1 }, nowIso: at(DEC, i) });
    expect(Object.keys(w.ledger.open)).toHaveLength(OPEN_MAX);
    const before = JSON.stringify(w);
    expect(w.reserve({ opId: 'one-more', nowIso: at(DEC, STALE_AFTER_MS - 1) }).result).toEqual({ ok: false, code: 'open_full' });
    expect(JSON.stringify(w)).toBe(before);
  });
  it('full, but stale ones are settled first, which makes room', () => {
    const w = world();
    for (let i = 0; i < OPEN_MAX; i += 1) w.reserve({ opId: `o${i}`, searches: 0, model: { ...MODEL, attempts: 1 }, nowIso: at(DEC, i * 1000) });
    expect(w.reserve({ opId: 'one-more', nowIso: at(DEC, STALE_AFTER_MS + 1000) }).result).toMatchObject({ ok: true, staleSettled: 2 });
    expect(Object.keys(w.ledger.open)).toHaveLength(OPEN_MAX - 1);
  });
});

describe('the month is the Eastern calendar month', () => {
  it('rolls over at midnight Eastern on the 1st, keeping the month before as last month', () => {
    const w = world();
    expect(w.reserve({ opId: 'nov', nowIso: NOV_LAST }).result.month).toBe('2026-11');
    w.settle('nov', { nowIso: at(NOV_LAST, 1) });
    const nov = w.cur();
    expect(w.reserve({ opId: 'dec', nowIso: DEC_FIRST }).result.month).toBe('2026-12');
    expect(w.ledger.lastMonth).toEqual(nov);
    expect(w.cur()).toMatchObject({ month: '2026-12', settledUsd: 0, reservedUsd: usd(STEP) });
  });
  it('a reservation from last month settles into last month, after the month has rolled over', () => {
    const w = world();
    w.reserve({ opId: 'nov', nowIso: at(NOV_LAST, -60_000) });
    w.reserve({ opId: 'dec', nowIso: DEC_FIRST, searches: 0 });
    expect(w.ledger.lastMonth.month).toBe('2026-11');
    expect(w.settle('nov', { nowIso: at(DEC_FIRST, 1000) }).result).toMatchObject({ ok: true, where: 'last', month: '2026-11' });
    expect(w.ledger.lastMonth).toMatchObject({ reservedUsd: 0, settledUsd: usd(priced(usageOf()) + incurredChargeNanos(0.005)) });
    expect(w.cur()).toMatchObject({ month: '2026-12', reservedUsd: usd(MODEL.attempts * ATTEMPT), settledUsd: 0 });
  });
  it('a stale reservation from last month is charged in full into last month by the month\'s first reservation', () => {
    const w = world();
    w.reserve({ opId: 'nov', nowIso: '2026-11-20T15:00:00.000Z' });
    w.reserve({ opId: 'dec', nowIso: DEC });
    expect(w.ops.nov).toMatchObject({ closedBy: 'stale_sweep', chargeUsd: usd(STEP) });
    expect(w.ledger.lastMonth).toMatchObject({ month: '2026-11', reservedUsd: 0, settledUsd: usd(STEP), flags: { staleAtMaximum: 1 } });
    expect(w.cur()).toMatchObject({ month: '2026-12', settledUsd: 0, reservedUsd: usd(STEP) });
  });
  it('an operation older than last month settles on its own record alone: the months are not touched', () => {
    const w = world();
    w.reserve({ opId: 'sep', nowIso: '2026-09-30T15:00:00.000Z' });
    w.ledger = { ...w.ledger, current: emptyMonthOf('2026-11', SET), lastMonth: emptyMonthOf('2026-10', SET) };
    const months = JSON.stringify([w.ledger.current, w.ledger.lastMonth]);
    expect(w.settle('sep', { nowIso: '2026-11-02T15:00:00.000Z' }).result).toMatchObject({ ok: true, where: 'retired', month: '2026-09' });
    expect(JSON.stringify([w.ledger.current, w.ledger.lastMonth])).toBe(months);
    expect(w.ledger.open).toEqual({});
    expect(w.ops.sep).toMatchObject({ state: 'settled', closedBy: 'settle' });
  });
  it('a clock behind the stored month refuses a reservation and writes nothing; a settlement settles against its own month', () => {
    const w = world();
    w.reserve({ opId: 'dec', nowIso: DEC_FIRST });
    expect(w.reserve({ opId: 'behind', nowIso: NOV_LAST }).result).toEqual({ ok: false, code: 'clock_behind_spend_month', month: '2026-11', storedMonth: '2026-12' });
    expect(w.ops.behind).toBeUndefined();
    expect(w.settle('dec', { nowIso: NOV_LAST }).result).toMatchObject({ ok: true, where: 'current', month: '2026-12' });
    expect(w.cur().reservedUsd).toBe(0);
  });
});

describe('a lowered limit mid-month', () => {
  const lowered = () => ({
    name: 'lowered',
    version: 1,
    totalUsd: usd(N(SET.totalUsd) / 2),
    lines: Object.fromEntries(Object.entries(SET.lines).map(([line, v]) => [line, usd(N(v) / 2)])),
  });
  it('applies from the next reservation: a month already above it is refused until it rolls over; nothing settled is rewritten', () => {
    const half = lowered();
    const w = world({ ledger: ledgerWith({ monitoring: [N(half.totalUsd) + 1000, N(half.totalUsd) + 1000 - lineLimit('monitoring')] }) });
    expect(w.reserve({ opId: 'pilot' }).result.ok).toBe(true);
    w.settle('pilot');
    const settledOf = (rec) => JSON.stringify(Object.fromEntries(Object.entries(rec.lines).map(([l, r]) => [l, [r.settledUsd, r.settledFromReserveUsd]])));
    const settled = settledOf(w.cur());
    expect(w.reserve({ opId: 'next' }, { set: half }).result).toEqual({ ok: false, code: 'month_limit', why: 'total' });
    expect(w.ops.next).toBeUndefined();
    expect(w.cur().limitSet).toEqual({ name: SET.name, version: SET.version });
    expect(w.reserve({ opId: 'jan', nowIso: '2027-01-01T05:00:00.000Z' }, { set: half }).result.ok).toBe(true);
    expect(w.cur()).toMatchObject({ month: '2027-01', limitSet: { name: 'lowered', version: 1 }, limitSetsSeen: ['lowered@1'], limitUsd: half.totalUsd });
    expect(settledOf(w.ledger.lastMonth)).toBe(settled);
  });
  it('a month under the new set records both sets, and each operation the set it was reserved under', () => {
    const half = lowered();
    const w = world();
    w.reserve({ opId: 'a', searches: 0 });
    w.reserve({ opId: 'b', searches: 0 }, { set: half });
    expect(w.cur()).toMatchObject({ limitSet: { name: 'lowered', version: 1 }, limitSetsSeen: [`${SET.name}@${SET.version}`, 'lowered@1'], limitUsd: half.totalUsd });
    expect(w.line().limitUsd).toBe(half.lines.research_forms);
    expect(w.ops.a.limitSet).toEqual({ name: SET.name, version: SET.version, totalUsd: SET.totalUsd });
    expect(w.ops.b.limitSet).toEqual({ name: 'lowered', version: 1, totalUsd: half.totalUsd });
  });
  it('the figure stored on the month never beats the set in force', () => {
    const half = lowered();
    const stored = ledgerWith({ monitoring: [N(half.totalUsd), N(half.totalUsd) - lineLimit('monitoring')] });
    expect(world({ ledger: stored }).reserve({}, { set: half }).result).toEqual({ ok: false, code: 'month_limit', why: 'total' });
    const raised = setOf({ name: 'raised', totalUsd: usd(N(SET.totalUsd) * 2), lines: { research_forms: usd(lineLimit('research_forms') * 2) } });
    const full = ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] });
    expect(world({ ledger: full }).reserve().result).toEqual({ ok: false, code: 'month_limit', why: 'line' });
    expect(world({ ledger: full }).reserve({}, { set: raised }).result.ok).toBe(true);
  });
  it('a malformed set is refused by a throw before anything is planned', () => {
    for (const bad of [null, { ...SET, name: 'Pilot' }, { ...SET, version: 0 }, { ...SET, totalUsd: -1 }, { ...SET, totalUsd: 1e-10 },
      { ...SET, lines: { research_forms: 1 } }, { ...SET, lines: { ...SET.lines, research_forms: Number.NaN } }]) {
      expect(limitSetProblem(bad)).not.toBeNull();
      expect(() => world().reserve({}, { set: bad })).toThrow(/limit set is malformed/);
    }
  });
});

describe('a ledger that is not as written fails closed, writing nothing', () => {
  const good = () => { const w = world(); w.reserve({ opId: 'a' }); return w.ledger; };
  const cases = {
    'another player\'s ledger': (l) => ({ ...l, uid: 'u2' }),
    'another version': (l) => ({ ...l, v: 2 }),
    'lines that do not add up': (l) => ({ ...l, current: { ...l.current, reservedUsd: usd(N(l.current.reservedUsd) + 1) } }),
    'a figure that is not a number': (l) => ({ ...l, current: { ...l.current, lines: { ...l.current.lines, monitoring: { ...l.current.lines.monitoring, settledUsd: Number.NaN } } } }),
    'more borrowed than used': (l) => ({ ...l, current: { ...l.current, lines: { ...l.current.lines, research_forms: { ...l.current.lines.research_forms, reservedFromReserveUsd: usd(STEP + 1) } } } }),
    'an open entry with no instant': (l) => ({ ...l, open: { a: { ...l.open.a, reservedAt: 'soon' } } }),
    'last month not before this one': (l) => ({ ...l, lastMonth: l.current }),
    'no last month field': (l) => { const rest = { ...l }; delete rest.lastMonth; return rest; },
  };
  for (const [name, change] of Object.entries(cases)) {
    it(name, () => {
      const ledger = change(good());
      expect(ledgerProblem(ledger, UID)).not.toBeNull();
      const plan = planReserve({ ledger, op: null, staleOps: {}, switchState: RUNNING }, argsOf({ opId: 'b' }));
      expect(plan.result).toMatchObject({ ok: false, code: 'spend_state_invalid' });
      expect(plan.ledger).toBeNull();
    });
  }
  it('a settlement against a ledger that does not hold the operation open fails closed', () => {
    const w = world();
    w.reserve({ opId: 'a' });
    const op = w.ops.a;
    expect(planSettle({ ledger: { ...w.ledger, open: {} }, op }, { uid: UID, opId: 'a', nowIso: DEC, attempts: [null], searches: [] }).result).toMatchObject({ code: 'spend_state_invalid', why: 'open' });
    expect(planSettle({ ledger: null, op }, { uid: UID, opId: 'a', nowIso: DEC, attempts: [null], searches: [] }).result).toMatchObject({ code: 'spend_state_invalid', why: 'no ledger' });
    expect(planSettle({ ledger: w.ledger, op: { ...op, uid: 'u2' } }, { uid: UID, opId: 'a', nowIso: DEC, attempts: [null], searches: [] }).result).toMatchObject({ code: 'spend_state_invalid', why: 'op' });
  });
  it('every refusal code a reservation answers is a listed one', () => {
    const seen = new Set();
    const w = world();
    seen.add(w.reserve({}, { switchState: { running: false, state: 'stopped' } }).result.code);
    seen.add(w.reserve({ model: { ...MODEL, id: 'x' } }).result.code);
    w.reserve({ opId: 'a', nowIso: DEC_FIRST });
    seen.add(w.reserve({ opId: 'a', searches: 0, nowIso: DEC_FIRST }).result.code);
    seen.add(w.reserve({ opId: 'b', nowIso: NOV_LAST }).result.code);
    w.settle('a', { nowIso: DEC_FIRST });
    seen.add(w.reserve({ opId: 'a', nowIso: DEC_FIRST }).result.code);
    seen.add(world({ ledger: { ...ledgerWith({}), uid: 'u2' } }).reserve().result.code);
    seen.add(world().reserve({}, { set: setOf({ totalUsd: 0 }) }).result.code);
    const full = world();
    for (let i = 0; i < OPEN_MAX; i += 1) full.reserve({ opId: `o${i}`, searches: 0, model: { ...MODEL, attempts: 1 } });
    seen.add(full.reserve({ opId: 'x' }).result.code);
    expect([...seen].sort()).toEqual([...RESERVE_REFUSALS].sort());
  });
});

describe('the reader for us: one player\'s month, by line', () => {
  it('what the month really cost, the calls, the forms, the open reservations and the room left unused', () => {
    const w = world({ ledger: ledgerWith({}) });
    w.reserve({ opId: 'a', sessionId: 's1' });
    w.settle('a', { attempts: [usageOf()], searches: [0.004] });
    w.reserve({ opId: 'b', sessionId: 's1', searches: 0 });
    w.settle('b', { attempts: [null, usageOf(8_000, 300)], searches: [] });
    w.reserve({ opId: 'c', sessionId: 's2', nowIso: at(DEC, 60_000) });
    w.reserve({ opId: 'm', sessionId: null, line: 'monitoring', searches: 0, nowIso: at(DEC, 61_000) });
    w.release('m');
    const ops = Object.values(w.ops);
    const view = monthViewOf({ uid: UID, month: '2026-12', ledger: w.ledger, ops: [...ops, { ...ops[0], uid: 'u2' }, { ...ops[0], month: '2026-11' }] });
    const settled = priced(usageOf()) + incurredChargeNanos(0.004) + ATTEMPT + priced(usageOf(8_000, 300));
    expect(view).toMatchObject({ uid: UID, month: '2026-12', limitSet: { name: SET.name, version: SET.version }, limitUsd: SET.totalUsd, reserveLimitUsd: SET.lines[RESERVE_LINE], ledgerAgrees: true, refusals: null });
    expect(view.totals).toEqual({ calls: 4, attemptsMade: 3, searchesMade: 1, reservedUsd: usd(STEP), settledUsd: usd(settled), fromReserveUsd: 0, unknownParts: 1, chargeAboveReservation: 0, staleAtMaximum: 0, forms: 2 });
    expect(view.lines.research_forms).toMatchObject({ calls: 3, forms: 2, settledUsd: usd(settled), reservedUsd: usd(STEP), limitUsd: SET.lines.research_forms });
    expect(view.lines.monitoring).toMatchObject({ calls: 1, forms: 0, settledUsd: 0, reservedUsd: 0 });
    expect(view.lines.film_room).toMatchObject({ calls: 0, settledUsd: 0 });
    expect(view.open).toEqual([{ opId: 'c', line: 'research_forms', reservedAt: at(DEC, 60_000) }]);
    expect(view.unusedUsd).toBe(usd(N(SET.totalUsd) - settled - STEP));
  });
  it('a month the ledger no longer holds is rebuilt from its operations alone, under the set they were reserved under', () => {
    const w = world();
    w.reserve({ opId: 'sep', nowIso: '2026-09-15T15:00:00.000Z' });
    w.settle('sep', { nowIso: '2026-09-15T15:01:00.000Z' });
    const view = monthViewOf({ uid: UID, month: '2026-09', ledger: { ...w.ledger, current: emptyMonthOf('2026-11', SET), lastMonth: emptyMonthOf('2026-10', SET) }, ops: Object.values(w.ops) });
    expect(view).toMatchObject({ limitSet: { name: SET.name, version: SET.version, totalUsd: SET.totalUsd }, limitUsd: SET.totalUsd, ledgerAgrees: null, refusals: null });
    expect(view.totals.calls).toBe(1);
  });
  it('a ledger that disagrees with its operations is shown as disagreeing', () => {
    const w = world();
    w.reserve({ opId: 'a' });
    expect(monthViewOf({ uid: UID, month: '2026-12', ledger: w.ledger, ops: [] }).ledgerAgrees).toBe(false);
  });
});
