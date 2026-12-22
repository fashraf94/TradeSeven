// api/_utils/setupScan/case.test.js
//
// Beta task 5.2, session 1 — THE KEPT SETUP ROW: what the signal night puts on it, the schedule, the close check, the
// independence mark (R-14, settled by Astra on 21 Dec 2026) with every edge, and that nothing is written twice.

import { describe, it, expect } from 'vitest';
import { caseOf, stateOf, withEnding, withFillCheck } from './case.js';
import { rowOf } from './row.js';
import { scheduleOf } from './schedule.js';
import { breakoutBars, COMPUTED_AT, historyFrom, keptBars, nightsTo, notStorable, pullbackBars, sessionsAfter } from './__fixtures__/scanBars.js';

const S = '2026-06-24';
const rowFor = (bars, { session = S, symbol = 'AAPL', reconstruction = true } = {}) => rowOf({ session, symbol, history: historyFrom(symbol, bars), nights: nightsTo(session), computedAt: COMPUTED_AT, reconstruction });
const setup = (session = S, extra = {}) => rowFor(pullbackBars(session), { session, ...extra });
const newCase = (row = setup(), prior = null) => caseOf({ row, prior });
const checked = (result, extra = {}) => ({ session: '2026-06-25', price: 100.65, source: 'daily_open_proxy', failed: [], why: null, tie: null, computedAt: COMPUTED_AT, result, ...extra });

describe('the schedule: the book\'s own sessions', () => {
  it('the last setup whose outcome may be read: entry 21 Aug, due 4 Sep, sale 8 Sep (Labor Day between)', () => {
    const s = scheduleOf('2026-08-20');
    expect([s.entrySession, s.dueSession, s.saleSessionIfDue]).toEqual(['2026-08-21', '2026-09-04', '2026-09-08']);
    expect(s.holding).toHaveLength(11); // the entry session and the ten after it
    expect([s.holding[0], s.holding[10]]).toEqual([s.entrySession, s.dueSession]);
  });
  it('over a weekend and the 3 July close', () => {
    expect(scheduleOf(S).holding).toEqual(['2026-06-25', '2026-06-26', '2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02', '2026-07-06', '2026-07-07', '2026-07-08', '2026-07-09', '2026-07-10']);
    expect(scheduleOf(S).saleSessionIfDue).toBe('2026-07-13');
  });
  it('a schedule past the end of the calendar is none, never a guess', () => {
    expect(scheduleOf('2027-12-30')).toBe(null);
    expect(scheduleOf('2027-12-10')).not.toBe(null);
  });
});

describe('the case on its signal night', () => {
  it('its fields: the row\'s id, levels, checks and versions; the schedule; nothing the next session brings', () => {
    const row = setup();
    const c = newCase(row);
    expect(Object.keys(c)).toEqual([
      'schemaVersion', 'id', 'symbol', 'signalSession', 'group', 'sectorId', 'sectorFund', 'scan', 'pattern', 'patternsSatisfied', 'checks', 'levels', 'levelsWhy',
      'entrySession', 'dueSession', 'saleSessionIfDue', 'closeCheck', 'stopBand', 'independence', 'earnings', 'createdAt', 'reconstruction',
      'followed', 'notFollowedWhy', 'fillCheck', 'ending',
    ]);
    expect([c.schemaVersion, c.id, c.group, c.signalSession, c.createdAt, c.reconstruction]).toEqual([1, row.id, S, S, row.computedAt, row.reconstruction]);
    expect(row.computedAt).not.toBe(S);
    for (const reconstruction of [true, false]) expect(newCase(setup(S, { reconstruction })).reconstruction).toBe(reconstruction);
    expect(c.levels).toEqual(row.levels);
    expect(c.checks).toEqual(row.entry.checks);
    expect(c.scan).toEqual(row.scan);
    expect(c.closeCheck).toEqual({ passed: true, failed: [], tie: null });
    expect(c.stopBand).toMatchObject({ side: 'inside' });
    expect([c.followed, c.notFollowedWhy, c.fillCheck, c.ending, stateOf(c)]).toEqual([null, null, null, null, 'awaiting_fill_check']);
    expect(notStorable(c)).toEqual([]);
  });
  it('is its own copy: changing the case never changes the row', () => {
    const row = setup();
    const before = JSON.stringify(row);
    const c = newCase(row);
    c.levels.stop = 1; c.checks[0].result = 'x'; c.scan.ruleSet.id = 'x'; c.patternsSatisfied.push('x');
    expect(JSON.stringify(row)).toBe(before);
  });
  it('a breakout alone: kept, with no levels, not followed, and why (R-6)', () => {
    const c = newCase(rowFor(breakoutBars(S)));
    expect([c.pattern, c.levels, c.levelsWhy, c.stopBand]).toEqual(['breakout', null, 'no_levels_rule_for_breakout', null]);
    expect(c.closeCheck).toEqual({ passed: null, failed: ['no_levels'], tie: null });
    expect([c.followed, c.notFollowedWhy, stateOf(c)]).toEqual([false, 'no_levels', 'not_followed']);
    expect(c.independence).toEqual({ counts: false, eligible: false, first: null, through: null });
  });
  it('a setup that fails the close check: kept with the check, not followed', () => {
    // both patterns: the 20-session high is behind it
    const both = newCase(rowFor(breakoutBars(S, { patch: (b) => { b[2].low = 97.51; } })));
    expect([both.closeCheck.failed, both.followed, both.notFollowedWhy]).toEqual([['no_target'], false, 'close_check']);
    // a pullback with the high only 1.5 away: reward under risk
    const near = newCase(rowFor(keptBars(S, { patch: (b) => { b[2].low = 97.51; } })));
    expect([near.closeCheck.failed, near.followed, stateOf(near)]).toEqual([['under_1_to_1'], false, 'not_followed']);
  });
  it('a plan at exactly 1 to 1 that floating point would turn away is eligible, counts and waits for its fill', () => {
    // low 40, range 0.4, so the stop is 39.9; close 42.2, target 44.5: both sides 2.3
    const c = newCase({ ...setup(), levels: { ...setup().levels, close: 42.2, low: 40, atr: 0.4, high: 44.5, stop: 39.9, risk: 42.2 - 39.9, target: 44.5, reward: 44.5 - 42.2, ratio: (44.5 - 42.2) / (42.2 - 39.9) } });
    expect(c.levels.ratio).toBeLessThan(1);
    expect(c.closeCheck).toEqual({ passed: true, failed: [], tie: { at: ['one_to_one'], agrees: false } });
    expect([c.independence.eligible, c.independence.counts, c.followed, c.notFollowedWhy]).toEqual([true, true, null, null]);
  });
  it('the earnings fields: null, each with why; a live night\'s loss is said', () => {
    expect(newCase().earnings).toEqual({ scheduled_as_of: null, scheduled_why: 'unknown_for_past_nights', actual_release: null, actual_why: 'not_read' });
    expect(newCase(setup(S, { reconstruction: false })).earnings).toMatchObject({ scheduled_as_of: null, scheduled_why: 'not_read_and_lost_for_good' });
  });
  it('a row that is no setup has no case', () => {
    expect(() => newCase(rowFor(keptBars(S)))).toThrow('is not a setup');
    expect(() => newCase(rowFor([]))).toThrow('is not a setup');
  });
});

describe('independent cases (R-14): the first eligible counts, a later one not when it enters on or before the first\'s sale session', () => {
  // the first: signal 24 Jun, entry 25 Jun, due 10 Jul, sale 13 Jul
  const first = newCase();
  const later = (session, prior = first) => newCase(setup(session), prior).independence;
  it('the first counts, through its scheduled sale session', () => {
    expect(first.independence).toEqual({ counts: true, eligible: true, first: null, through: '2026-07-13' });
  });
  it.each([
    ['2026-06-25', false], // entry 26 Jun, inside
    ['2026-07-09', false], // entry 10 Jul, the due session
    ['2026-07-10', false], // entry 13 Jul: ON the sale session, so not independent
    ['2026-07-13', true], // entry 14 Jul: the session after
  ])('a setup found on %s counts: %s', (session, counts) => {
    expect(later(session)).toEqual(counts ? { counts: true, eligible: true, first: null, through: scheduleOf(session).saleSessionIfDue } : { counts: false, eligible: true, first: first.id, through: '2026-07-13' });
  });
  it.each([
    ['a failed fill', () => withFillCheck(first, checked('failed', { failed: ['under_1_to_1'] }))],
    ['a fill that could not be judged', () => withFillCheck(first, checked('not_judged', { price: null, source: null, why: 'split' }))],
    ['an early stop', () => withEnding(withFillCheck(first, checked('passed')), { kind: 'stop', session: '2026-06-26' })],
    ['a broken case', () => withEnding(withFillCheck(first, checked('passed')), { kind: 'broken', session: '2026-06-26', why: 'split' })],
  ])('%s of the first shortens nothing: entries through its scheduled sale session still do not count', (_n, ended) => {
    for (const session of ['2026-06-29', '2026-07-10']) expect(later(session, ended())).toEqual({ counts: false, eligible: true, first: first.id, through: '2026-07-13' });
    expect(later('2026-07-13', ended()).counts).toBe(true);
  });
  it('an ineligible case covers nothing, whether or not it is covered itself', () => {
    const breakout = newCase(rowFor(breakoutBars(S)));
    expect(breakout.independence.counts).toBe(false);
    const covered = newCase(rowFor(breakoutBars('2026-07-01'), { session: '2026-07-01' }), first);
    expect(covered.independence).toEqual({ counts: false, eligible: false, first: first.id, through: '2026-07-13' });
  });
  it('a covered case neither extends the cover nor starts one: its own sale session is a fortnight later, and the next setup counts all the same', () => {
    const second = newCase(setup('2026-07-10'), first);
    expect([second.independence.counts, second.independence.through, second.saleSessionIfDue]).toEqual([false, '2026-07-13', '2026-07-28']);
    // even handed the covered case, the cover is still the first's
    expect(later('2026-07-13', second).counts).toBe(true);
    expect(later('2026-07-13', first).counts).toBe(true);
  });
  it('nights read out of order are refused, never marked wrongly', () => {
    expect(() => later('2026-06-23')).toThrow('read in order');
    expect(() => later(S)).toThrow('read in order');
  });
});

describe('the stop band is a reading of the signal close, on every night', () => {
  it('a reserved night has it too: it spends no outcome evidence', () => {
    expect(newCase(setup('2026-10-14')).stopBand).toEqual(newCase().stopBand);
    expect(newCase().stopBand.side).toBe('inside');
  });
  it('a setup whose schedule runs off the calendar is kept, not followed and covers nothing', () => {
    const c = newCase(setup('2027-12-30'));
    expect([c.entrySession, c.saleSessionIfDue, c.notFollowedWhy, stateOf(c)]).toEqual([null, null, 'calendar_unsupported', 'not_followed']);
    expect(c.independence).toEqual({ counts: false, eligible: false, first: null, through: null });
    expect(notStorable(c)).toEqual([]);
  });
});

describe('added once each, never written over', () => {
  it('the fill check: followed only when it passed, and a failed one is not "could not be judged"', () => {
    const c = newCase();
    const passed = withFillCheck(c, checked('passed'));
    const failed = withFillCheck(c, checked('failed', { failed: ['under_1_to_1'] }));
    const unknown = withFillCheck(c, checked('not_judged', { price: null, source: null, why: 'split' }));
    expect([passed, failed, unknown].map((x) => [x.followed, x.notFollowedWhy, stateOf(x)])).toEqual([[true, null, 'open'], [false, 'fill_check', 'not_followed'], [false, 'fill_check_not_judged', 'not_followed']]);
    expect(c.fillCheck).toBe(null); // the case handed in is untouched
    for (const x of [passed, failed, unknown]) expect(() => withFillCheck(x, checked('passed'))).toThrow('already has its fill check');
  });
  it('a case not followed from its first night takes no fill check', () => {
    expect(() => withFillCheck(newCase(rowFor(breakoutBars(S))), checked('passed'))).toThrow('not waiting for one');
  });
  it('the ending: only on an open case, once', () => {
    const open = withFillCheck(newCase(), checked('passed'));
    const ended = withEnding(open, { kind: 'stop' });
    expect(stateOf(ended)).toBe('ended');
    expect(open.ending).toBe(null);
    for (const x of [ended, newCase(), withFillCheck(newCase(), checked('failed'))]) expect(() => withEnding(x, { kind: 'time_limit' })).toThrow('takes no ending');
  });
  it('no ending is no ending: an unsettled case is never closed by a null', () => {
    const open = withFillCheck(newCase(), checked('passed'));
    for (const none of [null, undefined, {}]) expect(() => withEnding(open, none)).toThrow('was handed no ending');
  });
  it('one setup a stock and night: the id is the row\'s', () => {
    expect(sessionsAfter(S, 1)).toEqual(['2026-06-25']);
    expect(newCase().id).toBe('2026-06-24_AAPL_tf1');
  });
});
