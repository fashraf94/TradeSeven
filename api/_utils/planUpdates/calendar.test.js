// api/_utils/planUpdates/calendar.test.js
//
// Part B: one plan's calendar. The days shown and their edges, each kind of day, where a company's report dates come from,
// which are expected, and the one claim it makes about the future, that a check is set to follow a report: held equal to
// the nightly job's own decision over a grid of plans.

import { describe, it, expect } from 'vitest';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';
import { getMacroEventsInWindow } from '../macroCalendar.js';
import { planOfNight } from '../planChecks/__fixtures__/checkNight.js';
import { EARNINGS_UNKNOWN_SYMBOLS, earningsUnknownReasonOf } from '../planWakes/earnings.js';
import { sessionAheadOf } from '../planWakes/model.js';
import { decideNight } from '../planWakes/rules.js';
import { STOCK_INDUSTRIES } from '../rankingConfig.js';
import { nextCheckOf } from '../sharedResearch/formSchedule.js';
import { calendarOf, checkedCompaniesOf, companiesOf, daysShownOf, isCovered, monthsFrom } from './calendar.js';
import { CLOSED_DAYS } from './holidays.js';
import { CALENDAR_KINDS, CALENDAR_PLAN_CODES, CHECK_RESULTS, ECONOMY_CODES, NOT_COVERED_SYMBOLS, NO_DATE_WHY, REPORTS_BY, RESEARCH_AHEAD_SESSIONS } from './model.js';

const TODAY = '2026-12-28'; // a Monday
const PEERS = [
  { symbol: 'NUE', name: 'Nucor', relation: 'supplier', why: 'It sells the steel.', findingId: 'f-1' },
  { symbol: 'CAT', name: 'Caterpillar', relation: 'competitor', from: 'map', linkId: 'link-1', otherLinkIds: [], research: null },
  { symbol: 'TSCO', name: 'Tractor Supply', relation: 'customer', from: 'map', linkId: 'link-2', otherLinkIds: [], research: { relation: 'customer', why: 'It sells the machines.', findingId: 'f-2' } },
];
/** DE's followed plan with three related companies, its research finished on `madeOn` with these report dates. */
function planOf({ createdAt = '2026-12-22T15:00:00.000Z', madeAt = '2026-12-22T14:00:00.000Z', peers = PEERS, within = [], read = 'ok', nextCheck = '2026-12-30', ...over } = {}) {
  const plan = { ...planOfNight(), createdAt };
  plan.research.updatedAt = madeAt;
  plan.research.fields.peers = { ...plan.research.fields.peers, items: structuredClone(peers) };
  plan.research.fields.nextCheck = { ...plan.research.fields.nextCheck, earningsWithin15: within, earningsRead: read, firstCheckSessions: 5 };
  plan.nextCheck = { ...plan.nextCheck, date: nextCheck };
  return { ...plan, ...over };
}
const docOf = (symbol, reports = [], { night = '2026-12-24', from = '2026-12-17', through = '2027-03-29' } = {}) => [symbol, {
  symbol, night, readAt: `${night}T12:00:00.000Z`, from, through,
  reports: reports.map((r) => (typeof r === 'string' ? { date: r, timing: null, period: null } : { timing: null, period: null, ...r })),
}];
const storedOf = (...docs) => new Map(docs);
const ALL = storedOf(docOf('DE', [{ date: '2027-02-18', timing: 'BeforeMarket' }]), docOf('NUE', [{ date: '2027-01-26', timing: 'AfterMarket' }]), docOf('CAT', ['2027-01-29']), docOf('TSCO', ['2027-01-28']));
const calendar = (over = {}) => calendarOf({ plan: planOf(), updates: [], lastCheck: null, testDay: null, nextDay: '2026-12-30', endedDay: null, stored: ALL, todayEt: TODAY, jobsOn: true, ...over });
const said = (c, kind) => c.days.filter((d) => d.kind === kind).map((d) => [d.day, d.code]);
const reportsIn = (c) => c.days.filter((d) => d.code === 'report');

describe('the days shown: from the first of a month, to the same day three months ahead', () => {
  const shown = (followedDay, todayEt) => daysShownOf({ followedDay, todayEt });
  it.each([
    ['a plan followed today', '2026-12-28', '2026-12-28', '2026-12-01', '2027-03-28'],
    ['followed on the last day of a month', '2027-01-31', '2027-01-31', '2027-01-01', '2027-04-30'],
    ['read on the last day of a longer month: the shorter month\'s last day', '2026-12-22', '2026-11-30', '2026-12-01', '2027-02-28'],
    ['three months old, to the day', '2026-12-22', '2027-03-22', '2026-12-01', '2027-06-22'],
    ['followed in the third month before this one: still its own month', '2026-12-31', '2027-03-01', '2026-12-01', '2027-06-01'],
    ['older than that: the third month before this one', '2026-12-31', '2027-04-01', '2027-01-01', '2027-07-01'],
    ['a year old', '2026-12-22', '2027-12-15', '2027-09-01', '2027-12-31'],
    ['at the market calendar\'s end', '2027-12-20', '2027-12-31', '2027-12-01', '2027-12-31'],
    ['past it: what lies behind is still shown', '2027-12-20', '2028-02-10', '2027-12-01', '2027-12-31'],
    ['a follow day that cannot be read', null, '2027-04-15', '2027-01-01', '2027-07-15'],
  ])('%s', (_what, followed, today, from, to) => {
    expect(shown(followed, today)).toEqual({ from, to });
  });
  it('with nothing left on the market calendar there is no calendar', () => {
    expect(shown('2027-12-20', '2028-04-01')).toBeNull();
    expect(calendar({ todayEt: '2028-04-01', nextDay: null })).toBeNull();
  });
  it.each([['2026-12-31', 2, '2027-02-28'], ['2027-11-30', 3, '2028-02-29'], ['2027-01-15', -3, '2026-10-15'], ['2027-03-31', -1, '2027-02-28'], ['2026-12-05', 1, '2027-01-05'], ['2027-05-31', 0, '2027-05-31']])('%s and %s months is %s', (day, n, out) => {
    expect(monthsFrom(day, n)).toBe(out);
  });
});

describe('the whole answer', () => {
  it('a plan followed on Dec 22 with three related companies, read on Dec 28', () => {
    const row = (day, kind, code, more = {}) => ({ day, kind, code, symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false, ...more });
    expect(calendar()).toEqual({
      from: '2026-12-01', to: '2027-03-28',
      reports: { by: 'nightly', readOn: '2026-12-24', through: '2027-03-29' },
      days: [
        row('2026-12-04', 'economy', 'jobs_report'), row('2026-12-09', 'economy', 'fed_decision'), row('2026-12-10', 'economy', 'consumer_prices'),
        row('2026-12-22', 'plan', 'followed'), row('2026-12-25', 'closed', 'christmas'), row('2026-12-30', 'plan', 'next_check'),
        row('2027-01-01', 'closed', 'new_year'), row('2027-01-08', 'economy', 'jobs_report'),
        ...getMacroEventsInWindow({ fromDate: '2027-01-09', toDate: '2027-01-31' }).filter((e) => e.category === 'CPI').map((e) => row(e.date, 'economy', 'consumer_prices')),
        row('2027-01-18', 'closed', 'mlk_day'),
        row('2027-01-26', 'around', 'report', { symbol: 'NUE', name: 'Nucor', relation: 'supplier', timing: 'after', expected: true, afterCheck: true }),
        row('2027-01-27', 'economy', 'fed_decision'),
        row('2027-01-28', 'around', 'report', { symbol: 'TSCO', name: 'Tractor Supply', relation: 'customer', expected: true, afterCheck: true }),
        // known only from the peer map: never marked
        row('2027-01-29', 'around', 'report', { symbol: 'CAT', name: 'Caterpillar', relation: 'competitor', expected: true, afterCheck: false }),
        row('2027-02-05', 'economy', 'jobs_report'),
        ...getMacroEventsInWindow({ fromDate: '2027-02-06', toDate: '2027-02-14' }).filter((e) => e.category === 'CPI').map((e) => row(e.date, 'economy', 'consumer_prices')),
        row('2027-02-15', 'closed', 'presidents_day'),
        row('2027-02-18', 'company', 'report', { symbol: 'DE', name: 'Deere & Company', timing: 'before', expected: true, afterCheck: true }),
        row('2027-03-05', 'economy', 'jobs_report'),
        ...getMacroEventsInWindow({ fromDate: '2027-03-06', toDate: '2027-03-28' }).filter((e) => ['CPI', 'FOMC'].includes(e.category)).map((e) => row(e.date, 'economy', ECONOMY_CODES[e.category])),
        row('2027-03-26', 'closed', 'good_friday'),
      ],
      noDate: [],
    });
  });
  it('every code it can send is one the model names', () => {
    const kinds = new Set(calendar().days.map((d) => d.kind));
    expect([...kinds].sort()).toEqual([...CALENDAR_KINDS].sort());
    for (const d of calendar().days) {
      if (d.kind === 'plan') expect(CALENDAR_PLAN_CODES).toContain(d.code);
      if (d.kind === 'economy') expect(Object.values(ECONOMY_CODES)).toContain(d.code);
      if (d.kind === 'closed') expect(d.code).toBe(CLOSED_DAYS[d.day]);
    }
  });
});

describe('the plan\'s own days', () => {
  const updateOf = (night, result) => ({ night, result, at: `${night}T13:00:00.000Z` });
  it('each stored check\'s night with its result, and the last check when it stored no update; one row a night', () => {
    const updates = [updateOf('2027-01-14', 'read_through'), updateOf('2027-01-07', 'quiet')];
    const at = (lastCheck) => said(calendar({ updates, lastCheck, todayEt: '2027-01-20', nextDay: null }), 'plan');
    expect(at(null)).toEqual([['2026-12-22', 'followed'], ['2027-01-07', 'check_quiet'], ['2027-01-14', 'check_read_through']]);
    // a strained plan's quiet check stores no update: the plan's own last check says it ran
    expect(at({ night: '2027-01-19', result: 'quiet' })).toEqual([['2026-12-22', 'followed'], ['2027-01-07', 'check_quiet'], ['2027-01-14', 'check_read_through'], ['2027-01-19', 'check_quiet']]);
    expect(at({ night: '2027-01-14', result: 'read_through' })).toHaveLength(3);
  });
  it.each(CHECK_RESULTS)('a check that was %s has its own code; a result that is none is not said', (result) => {
    expect(said(calendar({ updates: [updateOf('2026-12-23', result)] }), 'plan')).toContainEqual(['2026-12-23', `check_${result}`]);
    expect(said(calendar({ updates: [{ night: '2026-12-23', result: `${result}?` }, { night: 'soon', result }, null] }), 'plan')).toEqual([['2026-12-22', 'followed'], ['2026-12-30', 'next_check']]);
  });
  it('the next check only when the panel says a day: none while checks are off, none once it has passed', () => {
    expect(said(calendar(), 'plan')).toContainEqual(['2026-12-30', 'next_check']);
    expect(said(calendar({ nextDay: null }), 'plan')).toEqual([['2026-12-22', 'followed']]);
  });
  it('the test\'s own day; on a plan that has ended, only when it came first; and the day it ended', () => {
    const at = (testDay, endedDay) => said(calendar({ testDay, endedDay, nextDay: null }), 'plan').slice(1);
    expect(at('2027-02-26', null)).toEqual([['2027-02-26', 'test_day']]);
    expect(at('2027-02-26', '2027-01-15')).toEqual([['2027-01-15', 'ended']]);
    expect(at('2027-01-14', '2027-01-15')).toEqual([['2027-01-14', 'test_day'], ['2027-01-15', 'ended']]);
    expect(at('2027-01-15', '2027-01-15')).toEqual([['2027-01-15', 'test_day'], ['2027-01-15', 'ended']]);
  });
  it('the follow day is the Eastern one: 11 PM on the 31st is January in UTC, and December\'s calendar', () => {
    const c = calendar({ plan: planOf({ createdAt: '2027-01-01T04:00:00.000Z' }), todayEt: '2026-12-31' });
    expect(c.from).toBe('2026-12-01');
    expect(said(c, 'plan')[0]).toEqual(['2026-12-30', 'next_check']);
    expect(said(c, 'plan')[1]).toEqual(['2026-12-31', 'followed']);
  });
  it('a plan older than the calendar shows no follow day, and one whose follow day cannot be read shows none either', () => {
    expect(said(calendar({ todayEt: '2027-05-10', nextDay: null }), 'plan')).toEqual([]);
    expect(said(calendar({ plan: planOf({ }), nextDay: null }), 'plan')).toHaveLength(1);
    expect(said(calendar({ plan: { ...planOf(), createdAt: null }, nextDay: null }), 'plan')).toEqual([]);
  });
});

describe('a company\'s reports', () => {
  it('two in the window are two rows; two on one day are one, its time of day said only when they agree', () => {
    const at = (...reports) => reportsIn(calendar({ stored: storedOf(docOf('DE', reports)) })).map((d) => [d.day, d.timing]);
    expect(at({ date: '2026-12-02' }, { date: '2027-02-18', timing: 'BeforeMarket' })).toEqual([['2026-12-02', null], ['2027-02-18', 'before']]);
    expect(at({ date: '2027-02-18', timing: 'BeforeMarket', period: '2026-10-31' }, { date: '2027-02-18', timing: 'BeforeMarket', period: '2026-09-30' })).toEqual([['2027-02-18', 'before']]);
    expect(at({ date: '2027-02-18', timing: 'BeforeMarket' }, { date: '2027-02-18', timing: 'AfterMarket' })).toEqual([['2027-02-18', null]]);
    expect(at({ date: '2027-02-18', timing: 'BeforeMarket' }, { date: '2027-02-18', timing: null })).toEqual([['2027-02-18', null]]);
    // a word this build does not know is not guessed at
    expect(at({ date: '2027-02-18', timing: 'DuringMarket' })).toEqual([['2027-02-18', null]]);
    expect(at({ date: '2027-02-18', timing: 'constructor' })).toEqual([['2027-02-18', null]]);
  });
  it('a report outside the days shown is left out, on both sides; one on the first and one on the last day stand', () => {
    const c = calendar({ stored: storedOf(docOf('DE', ['2026-11-30', '2026-12-01', '2027-03-28', '2027-03-29'], { through: '2027-03-30' })) });
    expect(reportsIn(c).map((d) => d.day)).toEqual(['2026-12-01', '2027-03-28']);
  });
  it('expected: later than the 15th market day after today, and not that day itself', () => {
    const fifteenth = sessionAheadOf(TODAY, 15).date;
    const sixteenth = sessionAheadOf(TODAY, 16).date;
    expect([fifteenth, sixteenth]).toEqual(['2027-01-20', '2027-01-21']);
    const c = calendar({ stored: storedOf(docOf('DE', [fifteenth, sixteenth, '2026-12-10'])) });
    expect(reportsIn(c).map((d) => [d.day, d.expected])).toEqual([['2026-12-10', false], [fifteenth, false], [sixteenth, true]]);
    // with fewer than 15 market days left on the calendar, none of them is far
    const end = calendar({ todayEt: '2027-12-20', nextDay: null, stored: storedOf(docOf('DE', ['2027-12-31'], { night: '2027-12-17', through: '2027-12-31' })) });
    expect(reportsIn(end).map((d) => [d.day, d.expected])).toEqual([['2027-12-31', false]]);
  });
  it('each related company once, never the plan\'s own stock, and a broken entry is passed over', () => {
    const peers = [{ symbol: 'NUE', name: 'Nucor', relation: 'supplier' }, { symbol: 'NUE', name: 'Nucor again', relation: 'customer' }, { symbol: 'DE', name: 'Deere', relation: 'customer' }, null, 'CAT', { name: 'No symbol' }, { symbol: 'CAT' }];
    expect(companiesOf(planOf({ peers }))).toEqual([
      { symbol: 'DE', name: 'Deere & Company', relation: null, kind: 'company' }, { symbol: 'NUE', name: 'Nucor', relation: 'supplier', kind: 'around' }, { symbol: 'CAT', name: null, relation: null, kind: 'around' },
    ]);
    expect(companiesOf({ choice: { symbol: null }, research: null })).toEqual([]);
  });
});

describe('where the dates come from', () => {
  const RESEARCH = { within: [{ symbol: 'NUE', date: '2027-01-05' }, { symbol: 'DE', date: '2027-01-12' }] };
  const NONE = storedOf(['DE', null], ['NUE', null], ['CAT', null], ['TSCO', null]);
  it('before the nightly job\'s first read: the plan\'s own research, said so, as of the day it was finished and as far as it reached', () => {
    const c = calendar({ plan: planOf(RESEARCH), stored: NONE });
    expect(c.reports).toEqual({ by: 'research', readOn: '2026-12-22', through: sessionAheadOf('2026-12-22', 15).date });
    expect(reportsIn(c).map((d) => [d.day, d.symbol, d.timing, d.expected])).toEqual([['2027-01-05', 'NUE', null, false], ['2027-01-12', 'DE', null, false]]);
    expect(c.noDate).toEqual([{ symbol: 'CAT', name: 'Caterpillar', relation: 'competitor', why: 'none' }, { symbol: 'TSCO', name: 'Tractor Supply', relation: 'customer', why: 'none' }]);
    expect(RESEARCH_AHEAD_SESSIONS).toBe(FORM_EARNINGS_LOOKAHEAD_SESSIONS);
  });
  it('the day the research was finished is the Eastern one', () => {
    const c = calendar({ plan: planOf({ ...RESEARCH, madeAt: '2026-12-23T03:00:00.000Z' }), stored: NONE });
    expect(c.reports.readOn).toBe('2026-12-22');
  });
  it('research whose read of the calendar failed says nothing: those companies were not read', () => {
    for (const plan of [planOf({ ...RESEARCH, read: 'failed' }), planOf({ ...RESEARCH, read: null }), planOf({ ...RESEARCH, madeAt: null })]) {
      const c = calendar({ plan, stored: NONE });
      expect(c.reports).toEqual({ by: null, readOn: null, through: null });
      expect(reportsIn(c)).toEqual([]);
      expect(c.noDate.map((n) => n.why)).toEqual(['not_read', 'not_read', 'not_read', 'not_read']);
    }
  });
  it('some of each: "both", with the oldest read\'s day and the nearest end', () => {
    const c = calendar({ plan: planOf(RESEARCH), stored: storedOf(docOf('DE', ['2027-02-18']), ['NUE', null], ['CAT', null], docOf('TSCO', [], { night: '2026-12-23', through: '2027-03-26' })) });
    expect(c.reports).toEqual({ by: 'both', readOn: '2026-12-22', through: sessionAheadOf('2026-12-22', 15).date });
    expect(reportsIn(c).map((d) => [d.day, d.symbol])).toEqual([['2027-01-05', 'NUE'], ['2027-02-18', 'DE']]);
  });
  describe('a document read for another player\'s plan before this research was finished', () => {
    const plan = planOf(RESEARCH); // finished on Dec 22: DE on Jan 12, and its 15 market days end on Jan 14
    const old = (reports, night = '2026-12-21', more = {}) => storedOf(docOf('DE', reports, { night, ...more }), ['NUE', null], ['CAT', null], ['TSCO', null]);
    const daysOf = (stored, more = {}) => reportsIn(calendar({ plan, stored, ...more })).filter((d) => d.symbol === 'DE').map((d) => d.day);
    it('the research has the word for the days it covers, and the document for every day before and after them, until the next night', () => {
      const reports = ['2026-12-10', '2026-12-22', '2026-12-23', '2027-01-07', '2027-01-14', '2027-01-15', '2027-02-18'];
      expect(sessionAheadOf('2026-12-22', 15).date).toBe('2027-01-14');
      const together = ['2026-12-10', '2026-12-22', '2027-01-12', '2027-01-15', '2027-02-18'];
      expect(daysOf(old(reports))).toEqual(together);
      expect(daysOf(old(reports, '2026-12-22'))).toEqual(reports);
      // also once the days the research covers have passed: a date it overruled never comes back
      for (const todayEt of ['2027-01-14', '2027-01-15', '2027-02-10']) expect(daysOf(old(reports), { todayEt, nextDay: null }), todayEt).toEqual(together);
    });
    it('a day both of them have is one report, with the time of day the document gives it', () => {
      const of = (...reports) => reportsIn(calendar({ plan, stored: old(reports) })).filter((d) => d.symbol === 'DE').map((d) => [d.day, d.timing]);
      expect(of({ date: '2027-01-12', timing: 'BeforeMarket' })).toEqual([['2027-01-12', 'before']]);
      expect(of({ date: '2027-01-11', timing: 'BeforeMarket' })).toEqual([['2027-01-12', null]]);
    });
    it('both are said to have been used: as of the older one\'s night, and as far as the further one reaches', () => {
      const alone = (doc, more = {}) => calendar({ plan: planOf({ ...RESEARCH, peers: [] }), stored: storedOf(doc), ...more });
      expect(alone(docOf('DE', [], { night: '2026-12-21', through: '2027-03-24' })).reports).toEqual({ by: 'both', readOn: '2026-12-21', through: '2027-03-24' });
      expect(alone(docOf('DE', [], { night: '2026-09-21', through: '2026-12-18' })).reports).toEqual({ by: 'both', readOn: '2026-09-21', through: '2027-01-14' });
      expect(alone(docOf('DE', [], { night: '2026-12-22', through: '2027-03-25' })).reports).toEqual({ by: 'nightly', readOn: '2026-12-22', through: '2027-03-25' });
      // once neither reaches today, a company with nothing listed is one whose dates are not read any more
      const listedNone = (todayEt) => alone(docOf('DE', [], { night: '2026-09-21', through: '2026-12-18' }), { plan: planOf({ within: [], peers: [] }), todayEt, nextDay: null });
      expect(listedNone('2027-01-14').noDate.map((n) => n.why)).toEqual(['none']);
      expect([listedNone('2027-01-15').reports, listedNone('2027-01-15').noDate.map((n) => n.why)]).toEqual([{ by: 'both', readOn: '2026-09-21', through: '2027-01-14' }, ['not_read']]);
    });
    it('a company whose only date lies past what the research covers is not one with no date', () => {
      const c = calendar({ plan: planOf({ within: [] }), stored: old(['2027-02-18']) });
      expect(reportsIn(c).map((d) => [d.day, d.symbol])).toEqual([['2027-02-18', 'DE']]);
      expect(c.noDate.map((n) => n.symbol)).toEqual(['NUE', 'CAT', 'TSCO']);
    });
  });
  it('a read that no longer reaches today is "not read" for a company with no date; a date it gave stays', () => {
    const c = calendar({ plan: planOf(RESEARCH), stored: NONE, todayEt: '2027-01-20', nextDay: null });
    expect(c.reports.through).toBe('2027-01-14');
    expect(reportsIn(c).map((d) => d.symbol)).toEqual(['NUE', 'DE']);
    expect(c.noDate.map((n) => [n.symbol, n.why])).toEqual([['CAT', 'not_read'], ['TSCO', 'not_read']]);
    // on the read's own last day it still reaches
    expect(calendar({ plan: planOf(RESEARCH), stored: NONE, todayEt: '2027-01-14', nextDay: null }).noDate.map((n) => n.why)).toEqual(['none', 'none']);
  });
  it('near the market calendar\'s end the research read as far as its first check day, as the form does', () => {
    const made = '2027-12-15';
    const form = nextCheckOf({ todayEt: made, symbols: ['DE'], earnings: { ok: true, dates: { DE: ['2027-12-21', '2027-12-28'] } } });
    const plan = planOf({ createdAt: `${made}T18:00:00.000Z`, madeAt: `${made}T17:00:00.000Z`, within: form.earningsWithin15, peers: [], nextCheck: form.date });
    const c = calendar({ plan, stored: storedOf(['DE', null]), todayEt: made, nextDay: form.date });
    expect(form.earningsWithin15).toEqual([{ symbol: 'DE', date: '2027-12-21' }]);
    expect(c.reports).toEqual({ by: 'research', readOn: made, through: sessionAheadOf(made, 5).date });
    expect(c.to).toBe('2027-12-31');
  });
  it('a company with none on any day shown is listed with why, the plan\'s own stock first; one that reported lately is not', () => {
    const c = calendar({ stored: storedOf(docOf('DE', []), docOf('NUE', ['2026-12-02']), ['CAT', null], docOf('TSCO', ['2026-11-20'])), plan: planOf({ read: 'failed' }) });
    expect(c.noDate).toEqual([
      { symbol: 'DE', name: 'Deere & Company', relation: null, why: 'none' }, { symbol: 'CAT', name: 'Caterpillar', relation: 'competitor', why: 'not_read' }, { symbol: 'TSCO', name: 'Tractor Supply', relation: 'customer', why: 'none' },
    ]);
    for (const n of c.noDate) expect(NO_DATE_WHY).toContain(n.why);
    expect(REPORTS_BY).toContain(c.reports.by);
  });
  it('a stock the vendor\'s calendar cannot be asked for says so, and a date its research found is not trusted to be its own', () => {
    const peers = [{ symbol: 'GEF-B', name: 'Greif', relation: 'supplier' }, { symbol: 'BRK.B', name: 'Berkshire', relation: 'customer' }];
    const c = calendar({ plan: planOf({ peers, within: [{ symbol: 'GEF-B', date: '2027-01-05' }] }), stored: storedOf(['DE', null], ['GEF-B', null], ['BRK.B', null]) });
    expect(reportsIn(c)).toEqual([]);
    expect(c.noDate.map((n) => [n.symbol, n.why])).toEqual([['DE', 'none'], ['GEF-B', 'not_covered'], ['BRK.B', 'not_covered']]);
    expect(c.reports.by).toBe('research');
  });
  it('the stocks it cannot be asked for are the nightly job\'s own, over the game\'s list and the share classes', () => {
    expect([...NOT_COVERED_SYMBOLS]).toEqual([...EARNINGS_UNKNOWN_SYMBOLS]);
    const symbols = [...Object.keys(STOCK_INDUSTRIES), ...EARNINGS_UNKNOWN_SYMBOLS, 'BRK-B', 'BRK.B', 'BF.B', 'BF-B', 'A', 'HEI', 'GEF'];
    expect(symbols.length).toBeGreaterThan(200);
    for (const s of symbols) expect(isCovered(s), s).toBe(earningsUnknownReasonOf(s) === null);
  });
});

describe('the economy: three kinds and no other', () => {
  it('over both years: each of the macro calendar\'s Fed decisions, jobs reports and consumer prices, and nothing else', () => {
    for (const todayEt of ['2026-12-28', '2027-03-15', '2027-06-30', '2027-10-05']) {
      const c = calendar({ todayEt, nextDay: null, plan: planOf({ createdAt: '2026-12-22T15:00:00.000Z' }) });
      const wanted = getMacroEventsInWindow({ fromDate: c.from, toDate: c.to }).filter((e) => ['FOMC', 'NFP', 'CPI'].includes(e.category));
      expect(c.days.filter((d) => d.kind === 'economy').map((d) => [d.day, d.code]).sort()).toEqual(wanted.map((e) => [e.date, ECONOMY_CODES[e.category]]).sort());
      expect(wanted.length).toBeGreaterThan(6);
    }
  });
  it('every Fed entry of the macro calendar is a rate decision, so its code can say so', () => {
    const fed = getMacroEventsInWindow({ fromDate: '2026-01-01', toDate: '2027-12-31' }).filter((e) => e.category === 'FOMC');
    // seven decisions in 2027: the Fed's October meeting announces none (macroCalendar.js says so beside its list)
    expect(fed.filter((e) => e.date.startsWith('2027'))).toHaveLength(7);
    expect(fed.filter((e) => !/^FOMC rate decision/.test(e.event))).toEqual([]);
  });
  it('January 2027 has its Fed day and its consumer prices: the 2027 lists are in', () => {
    const codes = calendar().days.filter((d) => d.kind === 'economy' && d.day.startsWith('2027-01')).map((d) => d.code).sort();
    expect(codes).toEqual(['consumer_prices', 'fed_decision', 'jobs_report']);
  });
});

describe('days in order', () => {
  it('two things on one day keep one fixed order: the plan, its stock, the companies around it, the economy, a closed day', () => {
    const day = '2027-01-27'; // the Fed's day
    const stored = storedOf(docOf('DE', [day]), docOf('NUE', [day]), docOf('CAT', [day]), docOf('TSCO', [day]));
    const on = (over) => calendar({ stored, ...over }).days.filter((d) => d.day === day).map((d) => [d.kind, d.code, d.symbol]);
    const expected = [['plan', 'test_day', null], ['plan', 'next_check', null], ['company', 'report', 'DE'], ['around', 'report', 'CAT'], ['around', 'report', 'NUE'], ['around', 'report', 'TSCO'], ['economy', 'fed_decision', null]];
    expect(on({ testDay: day, nextDay: day })).toEqual(expected);
    // whatever order the plan holds its companies in
    expect(on({ testDay: day, nextDay: day, plan: planOf({ peers: [...PEERS].reverse() }) })).toEqual(expected);
  });
});

describe('a check is set to follow a report', () => {
  const marks = (over) => reportsIn(calendar(over)).map((d) => [d.symbol, d.afterCheck]);
  const NEAR = storedOf(docOf('DE', ['2026-12-10', TODAY, '2026-12-29']), docOf('NUE', ['2026-12-27', '2027-01-26']), docOf('CAT', ['2027-01-29']));
  it('only for a day ahead (ruling 3\'s words): not for one that has passed, and not for today\'s, although tonight\'s job reads it', () => {
    expect(reportsIn(calendar({ stored: NEAR })).filter((d) => d.symbol !== 'CAT').map((d) => [d.day, d.afterCheck])).toEqual([['2026-12-10', false], ['2026-12-27', false], [TODAY, false], ['2026-12-29', true], ['2027-01-26', true]]);
  });
  it('never while either job is off, and only a plain yes counts', () => {
    for (const jobsOn of [false, undefined, null, 'true', 1]) expect(marks({ jobsOn }).filter(([, m]) => m)).toEqual([]);
    expect(marks({ jobsOn: true }).filter(([, m]) => m)).toHaveLength(3);
  });
  it('never for a company known only from the peer map; one its research found too is marked', () => {
    expect(Object.fromEntries(marks())).toEqual({ DE: true, NUE: true, CAT: false, TSCO: true });
  });
  it('never on a plan that has ended', () => {
    expect(marks({ plan: planOf({ status: 'ended' }), endedDay: '2026-12-28', nextDay: null }).filter(([, m]) => m)).toEqual([]);
  });
});

// ── held equal to the nightly job's own decision ────────────────────────────
describe('which companies\' reports set a check: the nightly job\'s own answer, over a grid of plans', () => {
  const NIGHT = '2027-01-20'; // the report's day: every company of the plan reports on it
  const MAP = { linkIds: ['link-1', 'link-2', 'link-3'], dueLinkIds: [] };
  const NO_MAP = { linkIds: [], dueLinkIds: [] };
  const item = (symbol, over = {}) => ({ symbol, name: symbol, relation: 'supplier', ...over });
  const map = (symbol, over = {}) => item(symbol, { from: 'map', linkId: 'link-1', otherLinkIds: [], research: null, ...over });
  /** What can differ, one value at a time: how it changes the plan. */
  const CHANGES = {
    status: [(p) => { p.status = 'ended'; }, (p) => { p.status = 'paused'; }, (p) => { p.status = undefined; }],
    made: [(p) => { p.createdAt = null; }, (p) => { p.createdAt = 'yesterday'; }, (p) => { p.createdAt = '2026-12-22'; }, (p) => { p.createdAt = '2026-12-26T15:00:00.000Z'; }, (p) => { p.createdAt = '2026-12-22T15:00Z'; }, (p) => { p.createdAt = '2025-12-20T15:00:00.000Z'; }, (p) => { p.createdAt = '2027-01-20T23:00:00.000Z'; }],
    stock: [(p) => { p.choice.symbol = null; }, (p) => { p.choice.symbol = ' '; }, (p) => { p.choice.symbol = 'GEF-B'; }, (p) => { p.choice.symbol = 'BRK.B'; }, (p) => { p.choice.symbol = 'NUE'; }],
    check: [
      (p) => { p.nextCheck.date = '2027-01-19'; }, (p) => { p.nextCheck.date = NIGHT; }, (p) => { p.nextCheck.date = '2027-02-20'; }, (p) => { p.nextCheck.date = '2028-01-05'; }, (p) => { p.nextCheck.date = '2025-12-30'; }, (p) => { p.nextCheck.date = '2025-12-27'; },
      (p) => { p.nextCheck.date = '2027-02-30'; }, (p) => { p.nextCheck.date = 'soon'; }, (p) => { p.nextCheck.date = null; }, (p) => { p.nextCheck = null; }, (p) => { p.nextCheck.date = '2027-12-31'; },
    ],
    // a check that ran: `answered` says the check date's own wake was closed by it
    last: [
      (p) => { p.lastCheck = { night: '2026-12-30', result: 'quiet' }; },
      (p) => { p.lastCheck = { night: '2027-01-14', result: 'quiet' }; p.nextCheck.date = '2027-01-14'; p.answered = true; },
      (p) => { p.lastCheck = { night: '2027-01-19', result: 'quiet' }; p.nextCheck.date = '2027-01-16'; p.answered = true; }, // a Saturday, answered on the next market day
    ],
    peers: [
      (p) => { p.research.fields.peers = null; }, (p) => { p.research.fields.peers.items = null; }, (p) => { p.research.fields.peers.items = []; }, (p) => { p.research = null; }, (p) => { p.research.fields.peers.items = [item('NUE'), null]; },
      (p) => { p.research.fields.peers.items = [item('NUE'), item('')]; }, (p) => { p.research.fields.peers.items = [map('CAT')]; }, (p) => { p.research.fields.peers.items = [map('CAT', { linkId: null })]; },
      (p) => { p.research.fields.peers.items = [map('CAT', { linkId: null, otherLinkIds: ['link-3'] })]; }, (p) => { p.research.fields.peers.items = [map('CAT', { linkId: null, research: { why: 'x' } })]; }, (p) => { p.research.fields.peers.items = [map('CAT', { research: 'x' })]; },
      (p) => { p.research.fields.peers.items = [item('HEI-A'), item('BF.B'), item('DE')]; },
    ],
    known: [
      (p) => { p.known = null; }, (p) => { p.known = undefined; }, (p) => { p.known = 'x'; }, (p) => { p.known = {}; }, (p) => { p.known = [null, { kind: 'fact' }]; }, (p) => { p.known = [{ kind: 'peer', symbol: 'CAT', source: { from: 'form' } }]; },
      (p) => { p.known = [{ kind: 'peer', symbol: 'CAT', source: { from: 'map', linkId: 'link-1' } }]; }, (p) => { p.known = [{ kind: 'peer', symbol: 'CAT', source: { from: 'map' } }]; }, (p) => { p.known = [{ kind: 'peer', source: { from: 'form' } }]; }, (p) => { p.known = [{ kind: 'peer', symbol: 'UNP' }]; },
    ],
  };
  const SYMBOLS = ['DE', 'NUE', 'CAT', 'TSCO', 'GEF-B', 'BRK.B', 'HEI-A', 'BF.B', 'UNP'];
  /**
   * For each plan, by its id, the symbols whose report on NIGHT the job answers with an open wake: one night's decision over
   * all of them. The stocks the job does not ask for read as they do there.
   */
  function openedBy(plans, peerMap) {
    const run = (night, some, wakes, reports) => decideNight({
      night, nowIso: `${night}T23:59:00.000Z`, plans: some, admission: { [BASE.userId]: 'invited' },
      earnings: { state: 'complete', bySymbol: Object.fromEntries(SYMBOLS.map((s) => [s, earningsUnknownReasonOf(s) === null ? { state: 'read', reports: reports ? [{ date: NIGHT, timing: 'AfterMarket', period: '2026-12-31' }] : [] } : { state: 'unknown', reason: earningsUnknownReasonOf(s) }])) },
      requests: [], peerMap, wakes,
    });
    // the wake a check date opened, closed by the check that answered it; none for a plan the job did not judge then either
    const answered = plans.filter((p) => p.answered === true);
    const wakes = [...new Set(answered.map((p) => p.lastCheck.night))].flatMap((night) => run(night, answered.filter((p) => p.lastCheck.night === night), [], false).writes
      .filter((w) => w.op === 'create' && w.doc.reason === 'check_date').map((w) => ({ ...w.doc, state: 'closed', closed: { night } })));
    const r = run(NIGHT, plans, wakes, true);
    if (!r.ok) throw new Error(`calendar.test.js: the night was refused (${r.code})`);
    const opened = new Map(plans.map((p) => [p.planId, []]));
    for (const w of r.writes) if (w.op === 'create' && w.doc.state === 'open' && ['earnings_own', 'earnings_peer'].includes(w.doc.reason)) opened.get(w.planId).push(w.doc.key.symbol);
    return { opened: new Map([...opened].map(([id, symbols]) => [id, symbols.sort()])), closed: wakes.length };
  }
  const BASE = planOf({ nextCheck: '2027-01-27' }); // made once: the form's own functions are the slow part
  const build = (changes, planId) => { const p = { ...structuredClone(BASE), planId }; for (const c of changes) { try { c(p); } catch { return null; } } return p; };
  const names = Object.keys(CHANGES);
  const singles = names.flatMap((n) => CHANGES[n].map((c, i) => [`${n} ${i}`, [c]]));
  const pairs = names.flatMap((a, i) => names.slice(i + 1).flatMap((b) => CHANGES[a].flatMap((c, x) => CHANGES[b].map((d, y) => [`${a} ${x}, ${b} ${y}`, [c, d]]))));

  it('the plan as it is: its stock and the companies its research found', () => {
    const plan = build([], 'as-it-is');
    expect([...checkedCompaniesOf(plan)].sort()).toEqual(['DE', 'NUE', 'TSCO']);
    expect(openedBy([plan], NO_MAP).opened.get('as-it-is')).toEqual(['DE', 'NUE', 'TSCO']);
    // a live link adds the peer map's own company at the job, and never here
    expect(openedBy([plan], MAP).opened.get('as-it-is')).toEqual(['CAT', 'DE', 'NUE', 'TSCO']);
  });
  it('each change alone, and every two together', { timeout: 60_000 }, () => {
    // a second change with nothing to change (the first took the field away) makes no plan
    const plans = [...singles, ...pairs].map(([what, changes]) => build(changes, what)).filter((p) => p !== null);
    const { opened, closed } = openedBy(plans, NO_MAP);
    const live = openedBy(plans, MAP).opened;
    const wrong = [];
    let marked = 0;
    for (const plan of plans) {
      const mine = [...checkedCompaniesOf(plan)].sort();
      const job = opened.get(plan.planId);
      if (JSON.stringify(mine) !== JSON.stringify(job)) wrong.push(`${plan.planId}: here ${mine.join(' ') || 'none'}, the job ${job.join(' ') || 'none'}`);
      if (mine.some((s) => !live.get(plan.planId).includes(s))) wrong.push(`${plan.planId}: marked here, and not by the job with every link live`);
      if (mine.length > 0) marked += 1;
    }
    expect(wrong).toEqual([]);
    // both arms were walked, and so were the plans whose check date was answered and never moved on
    expect(plans.length).toBeGreaterThan(900);
    expect(closed).toBeGreaterThan(50);
    expect(marked).toBeGreaterThan(200);
    expect(plans.length - marked).toBeGreaterThan(200);
  });
});
