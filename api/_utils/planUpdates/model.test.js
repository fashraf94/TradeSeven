// api/_utils/planUpdates/model.test.js
//
// The panel's codes are copies where another task owns the list (the folder's pure files load no other task's model).
// Each copy is held equal to its owner here, so a result, a state or a reason added there reddens this file until the
// panel says what it does with it.

import { describe, it, expect } from 'vitest';
import { EVENT_DETAIL_SHAPES, EVENT_ID_VARIANT_FIELD, EVENT_KINDS } from '../ideaEvents/model.js';
import { CHECK_RESULTS as CHECKS_RESULTS, PLAN_HEALTH_STATES } from '../planChecks/model.js';
import { WAKE_REASONS as WAKES_REASONS } from '../planWakes/model.js';
import { ROW } from '../directionPlans/lines.js';
import { ANSWER_LINES, LINES_STATUS, MARK_LINES } from './lines.js';
import {
  ANSWERS, CHECK_RESULTS, CHECK_STATES, EARLIER_MAX, FUND_LEFT_OUT, HEAD_CODES, HEAD_WITH_PARTS, HEALTH_STATES, KEEP_FIRST_STATES, LINES_STATUSES, MARKS,
  NO_PATTERN_WHY, PANEL_OPS, PANEL_VERSION, PART_NOT_APPLICABLE, PART_OPEN, PRICE_WITHHELD, REQUEST_STATES, SCAN_STATES, UPDATE_NOT_FOUND, WAKE_BY_MOVE, WAKE_ON_DATE,
  WAKE_REASONS,
} from './model.js';

describe('the copies are their owners\' lists', () => {
  it('a check\'s results, a plan\'s health states and a wake\'s reasons', () => {
    expect([...CHECK_RESULTS]).toEqual([...CHECKS_RESULTS]);
    expect([...HEALTH_STATES]).toEqual([...PLAN_HEALTH_STATES]);
    expect([...WAKE_REASONS]).toEqual([...WAKES_REASONS]);
    expect(WAKE_REASONS).toContain(WAKE_ON_DATE);
    expect(WAKE_REASONS).toContain(WAKE_BY_MOVE);
    // every health state has the board's own words
    for (const s of HEALTH_STATES) expect(typeof ROW.health[s], s).toBe('string');
  });
  it('the answers and the marks are the event record\'s own, and only an answer\'s id holds its answer', () => {
    expect(EVENT_KINDS).toEqual(expect.arrayContaining(['player_marked', 'update_answered']));
    expect(Object.values(ANSWERS)).toEqual([...EVENT_DETAIL_SHAPES.update_answered.answer]);
    expect([...MARKS]).toEqual([...EVENT_DETAIL_SHAPES.player_marked.mark]);
    expect(EVENT_ID_VARIANT_FIELD).toEqual({ update_answered: 'answer' });
    // every result a check can have is one an answer's entry can name
    expect([...EVENT_DETAIL_SHAPES.update_answered.outcome]).toEqual([...CHECK_RESULTS]);
    expect([...EVENT_DETAIL_SHAPES.player_marked.outcome]).toEqual([...CHECK_RESULTS]);
  });
});

describe('the panel\'s own codes', () => {
  it('are these, in this order', () => {
    expect(PANEL_VERSION).toBe('update-panel/1');
    expect(CHECK_STATES).toEqual(['not_checked', 'quiet', 'read_through', 'strained', 'gap', 'ended']);
    expect(HEAD_CODES).toEqual(['not_checked', 'silent', 'ended', 'wrong_if', 'quiet', 'quiet_open', 'read_through', 'read_through_open', 'strained', 'strained_open', 'data_gap', 'data_gap_open', 'unreadable']);
    expect(PANEL_OPS).toEqual(['keep', 'again', 'mark', 'stop']);
    expect(ANSWERS).toEqual({ keep: 'keep', again: 'check_again', stop: 'stop' });
    expect(REQUEST_STATES).toEqual(['sent', 'open', 'too_soon', 'off', 'ended']);
    expect(PRICE_WITHHELD).toEqual(['split_since', 'split_not_known', 'no_price', 'starts_later', 'not_read']);
    expect(FUND_LEFT_OUT).toEqual(['no_fund', 'no_price']);
    expect(SCAN_STATES).toEqual(['read', 'no_pattern', 'not_read']);
    expect(NO_PATTERN_WHY).toEqual(['no_archetype', 'no_family']);
    expect(PART_OPEN).toEqual({ premise: ['not_shown', 'unconfirmed'], link: ['not_supported'] });
    expect(PART_NOT_APPLICABLE).toBe('not_applicable');
    expect(EARLIER_MAX).toBe(5);
    expect(UPDATE_NOT_FOUND).toBe('update_not_found');
  });
  it('every result that leaves a plan followed has a head with and without an open part; the one that ends it has its own', () => {
    expect([...HEAD_WITH_PARTS].sort()).toEqual(CHECK_RESULTS.filter((r) => r !== 'wrong_if').sort());
    for (const r of HEAD_WITH_PARTS) { expect(HEAD_CODES).toContain(r); expect(HEAD_CODES).toContain(`${r}_open`); }
    expect(HEAD_CODES).toContain('wrong_if');
  });
  it('Keep is first after a quiet check, a read-through and a data gap, and never on a strained plan (part B; answer 15)', () => {
    expect(KEEP_FIRST_STATES).toEqual(['quiet', 'read_through', 'gap']);
    for (const s of KEEP_FIRST_STATES) expect(CHECK_STATES).toContain(s);
    expect(KEEP_FIRST_STATES).not.toContain('strained');
  });
});

describe('the folder\'s own lines: a draft, one for each mark and each answer', () => {
  it('each mark and each answer has one line, a sentence with no figure and no name', () => {
    expect(LINES_STATUSES).toEqual(['draft', 'approved']);
    expect(LINES_STATUSES).toContain(LINES_STATUS);
    expect(Object.keys(MARK_LINES)).toEqual([...MARKS]);
    expect(Object.keys(ANSWER_LINES)).toEqual(Object.values(ANSWERS));
    for (const line of [...Object.values(MARK_LINES), ...Object.values(ANSWER_LINES)]) {
      expect(line).toMatch(/^You [a-z ]+\.$/);
      expect(line.length).toBeLessThanOrEqual(80);
    }
    // "Check again" never promises a time of day: the request is answered at the next check (answer 7)
    expect(ANSWER_LINES.check_again).toMatch(/at the next check\.$/);
    expect(ANSWER_LINES.check_again).not.toMatch(/\bnow\b|tonight/i);
  });
});
