// api/_utils/planChecks/model.test.js
//
// The check's names, limits and ids (model.js, beta task 3.2). The five results are the names the event record
// already reserves for `check_ran`: the two lists are held equal here, so session 2 opens the kind with no rename.

import { describe, it, expect } from 'vitest';
import * as M from './model.js';
import { RESERVED_EVENT_KINDS, RESERVED_EVENT_BY } from '../ideaEvents/model.js';
import { STRAINED_INTERVAL_SESSIONS } from '../planWakes/intervals.js';

describe('the names', () => {
  it('the five results are the event record\'s reserved outcomes of `check_ran`, name for name', () => {
    expect([...M.CHECK_RESULTS]).toEqual([...RESERVED_EVENT_KINDS.check_ran.outcome]);
    expect([...M.CHECK_RESULTS]).toEqual(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
    expect(RESERVED_EVENT_BY).toContain('monitor');
  });
  it('the order when two apply (ruling 7): every result once, the strongest first', () => {
    expect([...M.CHECK_RESULT_ORDER]).toEqual(['wrong_if', 'strained', 'data_gap', 'read_through', 'quiet']);
    expect([...M.CHECK_RESULT_ORDER].sort()).toEqual([...M.CHECK_RESULTS].sort());
  });
  it('the health words and the code ending (ruling 14)', () => {
    expect([...M.PLAN_HEALTH_STATES]).toEqual(['not_checked', 'holding', 'strained', 'broken']);
    expect([M.ENDED_BY_CODE, M.ENDED_REASON_PRICE]).toEqual(['code', 'wrong_if_price']);
    expect([M.PLAN_CHECK_RULE_VERSION, M.CHECK_SCHEMA_ID, M.UPDATE_SCHEMA_ID]).toEqual(['plan-check/1', 'fantasytrades.check/1', 'fantasytrades.update/1']);
  });
  it('the limits, as ruled', () => {
    expect({
      calm: M.CALM_CHECKS_TO_HOLDING, paidRow: M.STRAINED_PAID_EVERY_CHECK, gapForward: M.GAP_FORWARD_MAX, toStepOne: M.STEP_ONE_MAX_ITEMS, toStepTwo: M.STEP_TWO_MAX_ITEMS,
      bodyMin: M.BODY_MIN_CHARS, bodyMax: M.BODY_MAX_CHARS, title: M.TITLE_MAX_CHARS, quote: M.QUOTE_MAX_CHARS, line: M.LINE_MAX_CHARS, known: M.KNOWN_MONITOR_MAX, market: M.MARKET_SYMBOL,
    }).toEqual({ calm: 5, paidRow: 3, gapForward: 3, toStepOne: 20, toStepTwo: 3, bodyMin: 200, bodyMax: 8000, title: 300, quote: 200, line: 240, known: 12, market: 'SPY' });
    // a strained plan is checked at the next session by the wakes' own table: the "five in a row" are five market days
    expect(STRAINED_INTERVAL_SESSIONS).toBe(1);
    expect([...M.WAKE_REASONS]).toEqual(['check_date', 'earnings_own', 'earnings_peer', 'request', 'unusual_move']);
  });
});

describe('the ids', () => {
  it('one plan and one night have one check id; another plan or another night has another', () => {
    const id = M.checkIdOf({ planId: 'plan-1', night: '2027-02-11' });
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    expect(M.checkIdOf({ planId: 'plan-1', night: '2027-02-11' })).toBe(id);
    expect(M.checkIdOf({ planId: 'plan-2', night: '2027-02-11' })).not.toBe(id);
    expect(M.checkIdOf({ planId: 'plan-1', night: '2027-02-12' })).not.toBe(id);
    // an id is never made from a plan with no id or a night that is not a day
    for (const bad of [{ planId: '', night: '2027-02-11' }, { planId: 'plan-1', night: '-02-11' }, { planId: 'plan-1' }, { night: '2027-02-11' }]) expect(() => M.checkIdOf(bad)).toThrow(TypeError);
    expect(M.updateIdOf(id)).not.toBe(id);
    expect(M.updateIdOf(id)).toBe(M.updateIdOf(id));
  });
  it('a report is named by symbol, period and day', () => {
    expect(M.reportIdOf({ symbol: 'DE', period: '2027-01-31', date: '2027-02-11' })).toBe('DE|2027-01-31|2027-02-11');
    expect(M.reportIdOf({ symbol: 'DE', period: null, date: '2027-02-11' })).toBe('DE||2027-02-11');
  });
  it('what is kept of removed words: why, how long, a hash, and never the words', () => {
    const kept = M.removedOf('forbidden', 'You should sell now.');
    expect(kept).toEqual({ code: 'forbidden', length: 20, hash: M.sha256('You should sell now.') });
    expect(JSON.stringify(kept)).not.toContain('sell');
  });
  it('the small readers', () => {
    expect(['2027-02-11', '2027-2-11', '2027-13-41', null, 20270211].map(M.isIsoDay)).toEqual([true, false, false, false, false]);
    expect(['a', ' ', '', null, 3].map(M.hasText)).toEqual([true, false, false, false, false]);
    expect([{}, [], null, 'a'].map(M.isObject)).toEqual([true, false, false, false]);
    expect([1, 0, -1, NaN, Infinity, '1'].map(M.isPos)).toEqual([true, false, false, false, false, false]);
  });
});
