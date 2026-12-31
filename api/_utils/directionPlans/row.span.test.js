// api/_utils/directionPlans/row.span.test.js
//
// HOW LONG TO FOLLOW A PLAN: THE TABLE OF PLANS (the build page of 30 Dec 2026, section 7, and the go of that evening, section 4).
//   "A table of plans: each kind of test (a day, a price, a figure, news), with a report that very day and the next one 91 days
//    off, a report inside 15 market days, one inside 98 days, none found, and a read that failed; and the exact line each gets."
//   "The day turns: the day itself, the day after, and a plan to choose from whose day passes while it is on the list."
//   "A plan made before this build, and a followed plan with no stored row."
//   The go, point 1: "a report of the chosen company on day 20 of the 31 is used and no second request is made; the same day for
//    a related company alone is not used, and the longer read is asked."
//
// EACH ROW IS ONE FINISHING STEP, put together as the route puts it together (api/forge/shared-research.js): the answers of the
// two reads the form makes (31 days ahead: its own companies, then the map's), what the form keeps of them (only what falls in
// its 15 market days, by the form's own function), the days of the chosen company in those answers (ownReportDaysOf), whether
// the longer read is asked (longerReadNeededOf), and the row the step stores (planRowOf). The route's own rows, with the real
// step and a counted request, are in api/forge/shared-research.planSpan.route.test.js.
//
// The form finishes on Wednesday 23 Dec 2026. The tickers are ones the repository's tests already use; every sentence,
// figure and report day about them is made up.

import { describe, it, expect } from 'vitest';
import { SPAN_REPORT_READ_DAYS, chooseRowOf, followedRowOf, longerReadNeededOf, monthsAfter, ownReportDaysOf, planRowOf, spanOf } from './row.js';
import { ROW } from './lines.js';
import { earningsWithinOf, sessionAfter } from '../sharedResearch/formSchedule.js';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';

const NOW = '2026-12-23T15:00:00.000Z'; // 10:00 AM Eastern
const NOW_MS = Date.parse(NOW);
const DAY = '2026-12-23';
const [CHOSEN, PEER, MAP_PEER] = ['ETN', 'GEV', 'MSFT'];
/** The calendar day `n` days after the day the form finished, worked out here and not by the code under test. */
const after = (n, from = DAY) => new Date(Date.parse(`${from}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const urlOf = (n) => `https://site${n}.example.com/story`;
const findings = [1, 2, 3, 4, 5].map((n) => ({ findingId: `f${n}`, fact: `Fact ${n}.`, source: { recordKind: 'retrieval', url: urlOf(n) }, asOf: null }));
const urls = new Map([[urlOf(1), '2026-12-20T00:00:00.000Z']]);
const NIGHT = { night: '2026-12-22', facts: { swing: { ok: true, value: 0.0184 }, swingRank: { ok: true, value: 71.4, of: 498 }, liquidityTier: { ok: true, tier: 'deep' } } };

/** The four kinds of test. Only a test with a day holds a day to count to. */
const TESTS = {
  'a day': { state: 'filled', text: 'Eaton has not raised its outlook by January 12, 2027.', check: 'date', value: { date: '2027-01-12' }, findingIds: ['f5'] },
  'a price': { state: 'filled', text: 'The close falls 12 percent below the last close.', check: 'price', value: { percent: 12, direction: 'below', close: 400, level: 352 }, findingIds: ['f5'] },
  'a figure': { state: 'filled', text: 'Orders for switchgear fall below 20 billion dollars.', check: 'figure', value: { figure: '20' }, findingIds: ['f5'] },
  news: { state: 'filled', text: 'A large customer says it will build its own switchgear.', check: 'news', findingIds: ['f5'] },
};
const NO_DAY = ['a price', 'a figure', 'news'];

const listed = (dates) => ({ ok: true, dates });
const NONE = listed({});
const FAILED = { ok: false, reason: 'http_500' };
/** The last day the form itself keeps a report for: its 15th market day ahead. */
const KEPT_TO = sessionAfter(DAY, FORM_EARNINGS_LOOKAHEAD_SESSIONS);

/**
 * One finishing step. `own`: the answer of the form's read of its own companies (the chosen one and its related company), 31 days
 * ahead; `map`: the answer of its read of the map's company; `longer`: what the longer read would answer, if it is asked.
 */
function finishOf({ test, own = NONE, map = null, longer = NONE, formOver = {} }) {
  const kept = earningsWithinOf({ todayEt: DAY, lookahead: KEPT_TO, symbols: [CHOSEN, PEER], earnings: own });
  const form = {
    state: 'complete',
    input: { read: 'sentence', text: 'Data centers are running short of power.' },
    premise: { state: 'shown', findingId: 'f1' },
    choice: { symbol: CHOSEN, name: 'Eaton', by: 'agent', fromContext: false },
    candidates: [{ symbol: CHOSEN, name: 'Eaton', sells: 'Eaton sells switchgear to the firms that build data centers.', findingId: 'f2', linkFindingId: 'f3' }],
    fields: {
      question: { state: 'filled', text: 'Will orders for switchgear keep rising?', findingIds: [] },
      fact: { state: 'filled', findingId: 'f4' },
      wrongIf: TESTS[test],
      peers: { state: 'filled', items: [{ symbol: PEER, findingId: 'f1' }] },
      nextCheck: { state: 'filled', date: '2026-12-30', earningsWithin15: kept, earningsRead: own.ok === true ? 'ok' : 'failed' },
    },
    ...formOver,
  };
  const held = ownReportDaysOf([{ symbols: [CHOSEN, PEER], answer: own }, { symbols: map === null ? [] : [MAP_PEER], answer: map }], CHOSEN);
  const asked = longerReadNeededOf(form, DAY, held);
  const row = planRowOf({ form, findings, urls, night: NIGHT, nowIso: NOW, reports: { held, longer: asked ? longer : null } });
  return { asked, row, form, kept };
}
/** What a card and the top of the page say of how long to follow the plan, read on `todayEt`: the plan to choose, and the same plan followed. */
const plan = (over = {}) => ({
  planId: 's-1', rev: 2, status: 'following', ended: null, choice: { symbol: CHOSEN, name: 'Eaton' }, nextCheck: { date: '2026-12-30' },
  health: { state: 'not_checked', at: null, reason: null }, story: [], ...over,
});
const chooseAt = (row, todayEt) => chooseRowOf({ sessionId: 's-1', row, nowMs: Date.parse(`${todayEt}T15:00:00.000Z`), todayEt });
const followedAt = (row, todayEt, over = {}) => followedRowOf({ plan: plan(over), row, nowMs: Date.parse(`${todayEt}T15:00:00.000Z`), todayEt });

// ── the table ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const [EXPECTED, LATEST] = ['That is when new numbers come out.', 'Companies usually report every three months.'];
const THREE_MONTHS = { span: { end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' }, line: 'Follow until its next report, or Mar 23 at the latest.', why: LATEST };
const reportOn = (end, days, mon, group = 'medium') => ({ span: { end, from: 'next_report', days, group }, report: { inSpan: true, why: null }, line: `Follow until its next report, expected ${mon}.`, why: EXPECTED });

/**
 * What the step holds, for a plan whose test has no day. `asked`: is the longer read asked. `kept`: how many of the chosen company's
 * report days the form itself keeps. `dayTest`: for the same step with a test that has its day (12 Jan 2027), whether a report of the
 * company falls inside the plan's time, as the row stores it for code (the rule of before this build, unchanged).
 */
const STEPS = [
  // The page's five.
  ['a report that very day, and the next one 91 days off', { own: listed({ [CHOSEN]: [DAY] }), longer: listed({ [CHOSEN]: [DAY, after(91)] }) },
    { asked: true, kept: 0, ...reportOn('2027-03-24', 91, 'Mar 24', 'longer'), dayTest: { inSpan: false, why: null } }],
  ['a report inside 15 market days', { own: listed({ [CHOSEN]: [after(13)] }) },
    { asked: false, kept: 1, ...reportOn('2027-01-05', 13, 'Jan 5'), dayTest: { inSpan: true, why: null } }],
  ['a report inside 98 days, past the 31 the form read', { longer: listed({ [CHOSEN]: [after(57)] }) },
    { asked: true, kept: 0, ...reportOn('2027-02-18', 57, 'Feb 18'), dayTest: { inSpan: false, why: null } }],
  ['none found', { longer: NONE },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['a read that failed: the longer one', { longer: FAILED },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'read_failed' }, dayTest: { inSpan: false, why: null } }],
  // The go's point 1: the whole 31 days the step holds in its hands, and only the chosen company's own rows.
  ['the chosen company reports on day 20 of the 31', { own: listed({ [CHOSEN]: [after(20)] }) },
    { asked: false, kept: 1, ...reportOn('2027-01-12', 20, 'Jan 12'), dayTest: { inSpan: true, why: null } }],
  ['the chosen company reports on day 28 of the 31, past the 15 market days the form keeps', { own: listed({ [CHOSEN]: [after(28)] }) },
    { asked: false, kept: 0, ...reportOn('2027-01-20', 28, 'Jan 20'), dayTest: { inSpan: false, why: null } }],
  ['a related company alone reports on day 20 of the 31', { own: listed({ [PEER]: [after(20)] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['the map\'s company alone reports on day 20 of the 31', { map: listed({ [MAP_PEER]: [after(20)] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['the longer read lists a related company\'s day and none of the company\'s own', { longer: listed({ [PEER]: [after(40)] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  // A read that failed, the other ways: "A read that failed, or that did not ask for that symbol, counts as holding none".
  ['the form\'s own read failed, and the longer read finds the report', { own: FAILED, longer: listed({ [CHOSEN]: [after(57)] }) },
    { asked: true, kept: 0, ...reportOn('2027-02-18', 57, 'Feb 18'), dayTest: { inSpan: null, why: 'read_failed' } }],
  ['both reads failed', { own: FAILED, longer: FAILED },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'read_failed' }, dayTest: { inSpan: null, why: 'read_failed' } }],
  // The edges of the longer read.
  ['a report 93 days off, past three months: a "Longer" plan', { longer: listed({ [CHOSEN]: [after(93)] }) },
    { asked: true, kept: 0, ...reportOn('2027-03-26', 93, 'Mar 26', 'longer'), dayTest: { inSpan: false, why: null } }],
  ['a report on the last day asked for, 98 days off', { longer: listed({ [CHOSEN]: [after(SPAN_REPORT_READ_DAYS)] }) },
    { asked: true, kept: 0, ...reportOn('2027-03-31', 98, 'Mar 31', 'longer'), dayTest: { inSpan: false, why: null } }],
  ['a report that very day and no other', { own: listed({ [CHOSEN]: [DAY] }), longer: listed({ [CHOSEN]: [DAY] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['two reports of the company: the earlier one is the end', { longer: listed({ [CHOSEN]: [after(95), after(57)] }) },
    { asked: true, kept: 0, ...reportOn('2027-02-18', 57, 'Feb 18'), dayTest: { inSpan: false, why: null } }],
  // A day the source lists that is no day to count to (the review of 30 Dec 2026, A-4 and B-1): one on no calendar, which no
  // line could write, and one past the 98 days the step asks for. The plan then has its three months.
  ['a day on no calendar (February 30) and no other: no day known', { longer: listed({ [CHOSEN]: ['2027-02-30'] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['a day on no calendar beside a real one: the real one is the end', { longer: listed({ [CHOSEN]: ['2027-02-30', after(70)] }) },
    { asked: true, kept: 0, ...reportOn('2027-03-03', 70, 'Mar 3'), dayTest: { inSpan: false, why: null } }],
  ['a day past the 98 the step asks for (day 99) is not taken', { longer: listed({ [CHOSEN]: [after(99)] }) },
    { asked: true, kept: 0, ...THREE_MONTHS, report: { inSpan: null, why: 'none_listed' }, dayTest: { inSpan: false, why: null } }],
  ['a far day in the form\'s own answer (day 150) hides no nearer report: the longer read is asked and finds it', { own: listed({ [CHOSEN]: [after(150)] }), longer: listed({ [CHOSEN]: [after(57), after(150)] }) },
    { asked: true, kept: 0, ...reportOn('2027-02-18', 57, 'Feb 18'), dayTest: { inSpan: false, why: null } }],
  ['a day the form\'s own answer lists past its 31 days and inside the 98 (day 45) is taken, and no longer read is asked', { own: listed({ [CHOSEN]: [after(45)] }) },
    { asked: false, kept: 0, ...reportOn('2027-02-06', 45, 'Feb 6'), dayTest: { inSpan: false, why: null } }],
];

describe('the days of the table are the days it names', () => {
  it('worked out here: the 15th market day, day 13, 20, 28, 31, 45, 57, 70, 91, 93, 98, 99 and 150, and three months on', () => {
    expect([45, 70, 99, 150].map((n) => after(n))).toEqual(['2027-02-06', '2027-03-03', '2027-04-01', '2027-05-22']);
    expect(KEPT_TO).toBe('2027-01-15');
    expect([13, 20, 28, 31, 57, 91, 93, 98].map((n) => after(n))).toEqual(['2027-01-05', '2027-01-12', '2027-01-20', '2027-01-23', '2027-02-18', '2027-03-24', '2027-03-26', '2027-03-31']);
    expect([monthsAfter(DAY, 3), after(90)]).toEqual(['2027-03-23', '2027-03-23']);
    expect(SPAN_REPORT_READ_DAYS).toBe(98);
  });
});

describe.each(NO_DAY)('the table of plans: a test that is %s', (test) => {
  it.each(STEPS)('%s', (_what, step, want) => {
    const { asked, row, kept } = finishOf({ test, ...step });
    expect([asked, kept.filter((e) => e.symbol === CHOSEN).length]).toEqual([want.asked, want.kept]);
    // what is stored: the end's day and where it comes from, and for code whether a report falls inside. Never a line.
    expect([row.span, row.risk.report]).toEqual([want.span, want.report]);
    expect(JSON.stringify(row)).not.toMatch(/Follow until|planned time|new numbers|usually report/);
    // what a player reads: the card's line, the sentence the page alone adds, the lane, the same for a plan to choose and one followed
    const view = { group: want.span.group, words: want.line, why: want.why };
    expect([chooseAt(row, DAY).span, followedAt(row, DAY).span]).toEqual([view, view]);
    // and the line under the test, which this build leaves as it was: the report only when the form itself kept it, else the next check
    expect(row.answerBy).toEqual(want.kept ? { kind: 'report', date: want.span.end } : { kind: 'check', date: '2026-12-30' });
  });
});

describe('the table of plans: a test that has its day, 12 Jan 2027', () => {
  it.each(STEPS)('%s: the test\'s day is the end, whatever is known of reports, and no longer read is asked', (_what, step, want) => {
    const { asked, row } = finishOf({ test: 'a day', ...step });
    expect(asked).toBe(false);
    expect([row.span, row.risk.report]).toEqual([{ end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' }, want.dayTest]);
    const view = { group: 'medium', words: 'Follow until Jan 12, when its test ends.', why: null };
    expect([chooseAt(row, DAY).span, followedAt(row, DAY).span]).toEqual([view, view]);
    expect(row.answerBy).toEqual({ kind: 'test', date: '2027-01-12' });
  });
  it('a day more than three months off is a "Longer" plan, and a day that has passed by the time the form finishes is no day to count to', () => {
    const dated = (date) => ({ ...TESTS['a day'], value: { date } });
    const withTest = (date, step = {}) => {
      const made = finishOf({ test: 'a day', ...step });
      const form = { ...made.form, fields: { ...made.form.fields, wrongIf: dated(date) } };
      const held = [];
      const asked = longerReadNeededOf(form, DAY, held);
      return { asked, row: planRowOf({ form, findings, urls, night: NIGHT, nowIso: NOW, reports: { held, longer: asked ? (step.longer ?? NONE) : null } }) };
    };
    expect(withTest('2027-03-23')).toMatchObject({ asked: false, row: { span: { end: '2027-03-23', from: 'wrong_if_date', days: 90, group: 'medium' } } });
    expect(withTest('2027-03-24')).toMatchObject({ asked: false, row: { span: { end: '2027-03-24', from: 'wrong_if_date', days: 91, group: 'longer' } } });
    // the day itself, and a day before it: the test holds no day ahead, so the step goes on to the company's report, and asks for it
    for (const passed of [DAY, '2026-12-22']) {
      expect(withTest(passed, { longer: listed({ [CHOSEN]: [after(57)] }) }), passed).toMatchObject({ asked: true, row: { span: { end: '2027-02-18', from: 'next_report' } } });
      expect(withTest(passed), passed).toMatchObject({ asked: true, row: { span: { end: '2027-03-23', from: 'three_months' } } });
    }
  });
});

describe('when the longer read is asked', () => {
  const formOf = (test, over = {}) => ({ ...finishOf({ test }).form, ...over });
  it('only for a form that finished complete, with a chosen company, on a real day', () => {
    expect(longerReadNeededOf(formOf('a price'), DAY, [])).toBe(true);
    for (const state of ['needs_input', 'filling', 'not_finished', undefined]) expect(longerReadNeededOf(formOf('a price', { state }), DAY, []), String(state)).toBe(false);
    expect(longerReadNeededOf(formOf('a price', { choice: null }), DAY, [])).toBe(false);
    expect(longerReadNeededOf(formOf('a price', { choice: { symbol: '' } }), DAY, [])).toBe(false);
    for (const day of [null, '', 'today', '2026-13-01']) expect(longerReadNeededOf(formOf('a price'), day, []), String(day)).toBe(false);
    for (const form of [null, undefined, {}]) expect(longerReadNeededOf(form, DAY, [])).toBe(false);
  });
  it('a held report the day after is enough; one that very day, or before it, is not', () => {
    expect([[after(1)], [DAY], ['2026-12-22'], [], null, undefined, ['soon']].map((held) => longerReadNeededOf(formOf('a price'), DAY, held))).toEqual([false, true, true, true, true, true, true]);
  });
  it('a day on no calendar, or one past the 98 days, is no report to count to: the longer read is still asked', () => {
    expect([['2027-02-30'], [after(99)], [after(98)], ['2027-02-28']].map((held) => longerReadNeededOf(formOf('a price'), DAY, held))).toEqual([true, true, false, false]);
    // the same for a day the form itself keeps
    const keeps = (date) => {
      const form = formOf('a price');
      return { ...form, fields: { ...form.fields, nextCheck: { ...form.fields.nextCheck, earningsWithin15: [{ symbol: CHOSEN, date }] } } };
    };
    expect([longerReadNeededOf(keeps('2027-02-30'), DAY, []), longerReadNeededOf(keeps('2027-01-05'), DAY, [])]).toEqual([true, false]);
    // and no line ever says "null" for a day: the form keeps February 30, the longer read lists none, the plan has its three months
    const row = planRowOf({ form: keeps('2027-02-30'), findings, urls, night: NIGHT, nowIso: NOW, reports: { held: [], longer: NONE } });
    expect(row.span).toEqual(THREE_MONTHS.span);
    expect(JSON.stringify([chooseAt(row, DAY), followedAt(row, '2027-03-24')])).not.toMatch(/null\.|ended null|expected null/);
  });
  it('the days the step holds are the chosen company\'s own, from reads that worked and asked for it', () => {
    const days = [after(20), after(5)];
    expect(ownReportDaysOf([{ symbols: [CHOSEN, PEER], answer: listed({ [CHOSEN]: days, [PEER]: [after(3)] }) }], CHOSEN)).toEqual([after(5), after(20)]);
    // a read that failed, one that did not ask for the company, and one with no answer hold none, whatever they carry
    expect(ownReportDaysOf([{ symbols: [CHOSEN], answer: { ok: false, dates: { [CHOSEN]: days } } }], CHOSEN)).toEqual([]);
    expect(ownReportDaysOf([{ symbols: [PEER], answer: listed({ [CHOSEN]: days }) }], CHOSEN)).toEqual([]);
    expect(ownReportDaysOf([{ symbols: null, answer: listed({ [CHOSEN]: days }) }, { symbols: [CHOSEN], answer: null }, null], CHOSEN)).toEqual([]);
    // two reads that both list the company: each day once, in order; what is no day is left out
    expect(ownReportDaysOf([{ symbols: [CHOSEN], answer: listed({ [CHOSEN]: [after(20), 'soon', null, 20270112] }) }, { symbols: [CHOSEN, MAP_PEER], answer: listed({ [CHOSEN]: [after(20), after(9)] }) }], CHOSEN)).toEqual([after(9), after(20)]);
    // a name every object has is no company, and days an answer only inherits are not the company's own rows (the review of
    // 30 Dec 2026, E-3: without the second line here nothing needed the check that the rows are the answer's own)
    expect(ownReportDaysOf([{ symbols: ['constructor', 'toString'], answer: listed({}) }], 'constructor')).toEqual([]);
    expect(ownReportDaysOf([{ symbols: [CHOSEN], answer: listed(Object.create({ [CHOSEN]: days })) }], CHOSEN)).toEqual([]);
    for (const symbol of [null, '', undefined]) expect(ownReportDaysOf([{ symbols: [symbol], answer: listed({ [symbol]: days }) }], symbol)).toEqual([]);
    for (const reads of [null, undefined, 'x', {}]) expect(ownReportDaysOf(reads, CHOSEN)).toEqual([]);
  });
});

// ── the day turns ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the day turns', () => {
  const ROWS = {
    'a test with its day': [finishOf({ test: 'a day' }).row, '2027-01-12', 'Follow until Jan 12, when its test ends.', null, 'Jan 12'],
    'a known report day': [finishOf({ test: 'a price', own: listed({ [CHOSEN]: [after(13)] }) }).row, '2027-01-05', 'Follow until its next report, expected Jan 5.', EXPECTED, 'Jan 5'],
    'no day known': [finishOf({ test: 'news' }).row, '2027-03-23', 'Follow until its next report, or Mar 23 at the latest.', LATEST, 'Mar 23'],
  };
  it.each(Object.entries(ROWS))('%s: on the day itself the line stands; from the day after, the passed line, with its second sentence only on a followed plan', (_kind, [row, end, line, why, mon]) => {
    for (const todayEt of [DAY, after(-1, end), end]) {
      expect(chooseAt(row, todayEt).span, todayEt).toEqual({ group: 'medium', words: line, why });
      expect(followedAt(row, todayEt).span, todayEt).toEqual({ group: 'medium', words: line, why });
    }
    for (const todayEt of [after(1, end), after(2, end), after(40, end)]) {
      expect(chooseAt(row, todayEt).span, todayEt).toEqual({ group: 'medium', words: `Its planned time ended ${mon}.`, why: null });
      expect(followedAt(row, todayEt).span, todayEt).toEqual({ group: 'medium', words: `Its planned time ended ${mon}. You can keep following it or stop.`, why: null });
    }
  });
  it('a plan to choose from whose day passes while it is on the list: the follow line to the day itself, then the first sentence alone until the row leaves', () => {
    // its test's day is Mon 28 Dec, five days after it was made; a plan nobody follows stays seven days
    const made = finishOf({ test: 'a day' });
    const form = { ...made.form, fields: { ...made.form.fields, wrongIf: { ...TESTS['a day'], value: { date: '2026-12-28' } } } };
    const row = planRowOf({ form, findings, urls, night: NIGHT, nowIso: NOW, reports: { held: [], longer: null } });
    expect(row.span).toEqual({ end: '2026-12-28', from: 'wrong_if_date', days: 5, group: 'medium' });
    const days = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'];
    expect(days.map((todayEt) => chooseAt(row, todayEt).span.words)).toEqual([
      ...Array(6).fill('Follow until Dec 28, when its test ends.'), 'Its planned time ended Dec 28.', 'Its planned time ended Dec 28.',
    ]);
    // it is still on the list on those two days, with everything else it said, and its lane does not move
    for (const todayEt of ['2026-12-29', '2026-12-30']) expect(chooseAt(row, todayEt)).toMatchObject({ kind: 'choose', leaves: 'Dec 30', span: { group: 'medium', why: null }, checkLine: 'Next check Wed Dec 30' });
    expect(chooseAt(row, '2026-12-29').span.words).not.toMatch(/keep following|stop/);
  });
  it('the next check is said once, in words, while it is ahead: on its day still, the day after no more', () => {
    const { row } = finishOf({ test: 'a price' });
    expect(['2026-12-23', '2026-12-30', '2026-12-31'].map((todayEt) => chooseAt(row, todayEt).checkLine)).toEqual(['Next check Wed Dec 30', 'Next check Wed Dec 30', null]);
    // a followed plan says its own next check, which moves as the plan is checked
    expect(['2026-12-31', '2027-01-07', '2027-01-08'].map((todayEt) => followedAt(row, todayEt, { nextCheck: { date: '2027-01-07' } }).checkLine)).toEqual(['Next check Thu Jan 7', 'Next check Thu Jan 7', null]);
    // and nothing of the row says the check day a second time: the time span's line names the end, never the check
    const said = chooseAt(row, DAY);
    expect([said.span.words, said.span.why].join(' ')).not.toMatch(/check|Dec 30/);
  });
  it('a far day is written with its year, by the row\'s own rule for days, and never with a weekday', () => {
    const made = finishOf({ test: 'a day' });
    const form = { ...made.form, fields: { ...made.form.fields, wrongIf: { ...TESTS['a day'], value: { date: '2027-12-15' } } } };
    const row = planRowOf({ form, findings, urls, night: NIGHT, nowIso: NOW, reports: { held: [], longer: null } });
    expect(chooseAt(row, DAY).span).toEqual({ group: 'longer', words: 'Follow until Dec 15, 2027, when its test ends.', why: null });
    expect(chooseAt(row, '2027-08-02').span.words).toBe('Follow until Dec 15, when its test ends.');
    const three = finishOf({ test: 'news' }).row;
    expect(followedAt(three, '2027-10-01').span.words).toBe('Its planned time ended Mar 23, 2027. You can keep following it or stop.');
    for (const todayEt of [DAY, '2027-03-24', '2027-10-01']) expect(followedAt(three, todayEt).span.words, todayEt).not.toMatch(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/);
    expect(ROW.dayOf('2027-03-23', DAY)).toBe('Mar 23');
  });
});

// ── a plan that has ended, a plan made before this build, a plan with no stored row ─────────────────────────────────────

describe('an ended plan says no time span at all', () => {
  const ENDED = [
    ['by the player', { status: 'ended', ended: { at: '2026-12-28T15:00:00.000Z', by: 'player' } }],
    ['by its own test', { status: 'ended', ended: { at: '2026-12-28T15:00:00.000Z', by: 'check', day: '2026-12-28' } }],
  ];
  it.each(ENDED)('ended %s: before its day, on it and after it, no span and no next check; its own line says when it ended', (_how, over) => {
    const { row } = finishOf({ test: 'a day' });
    for (const todayEt of ['2026-12-28', '2027-01-12', '2027-01-13', '2027-01-20']) {
      const said = followedAt(row, todayEt, over);
      expect([said.span, said.checkLine, said.checkDay], todayEt).toEqual([null, null, null]);
      expect(JSON.stringify(said), todayEt).not.toMatch(/planned time|Follow until|keep following/);
      expect(typeof said.ended).toBe('string');
    }
  });
  it('the same plan still followed, the day after its day, does say the passed line', () => {
    expect(followedAt(finishOf({ test: 'a day' }).row, '2027-01-13').span.words).toBe('Its planned time ended Jan 12. You can keep following it or stop.');
  });
});

describe('a plan made before this build, and a followed plan with no stored row', () => {
  /** A row as a build before this one stored it for a plan with no day in its test and no report known: no end. */
  const older = () => {
    const { row } = finishOf({ test: 'a price' });
    return { ...row, span: { end: null, from: null, days: null, group: 'none' }, risk: { ...row.risk, report: { inSpan: null, why: 'no_end_date' } } };
  };
  it('no end stored: read as the third kind, three months from its own day, to choose and followed; nothing is written for it', () => {
    const row = older();
    const before = JSON.stringify(row);
    const view = { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: LATEST };
    expect([chooseAt(row, DAY).span, followedAt(row, DAY).span, chooseAt(row, '2027-03-23').span]).toEqual([view, view, view]);
    expect(followedAt(row, '2027-03-24').span).toEqual({ group: 'medium', words: 'Its planned time ended Mar 23. You can keep following it or stop.', why: null });
    // the stored row is as it was, its own code included; no line says that code
    expect(JSON.stringify(row)).toBe(before);
    expect(row.risk.report).toEqual({ inSpan: null, why: 'no_end_date' });
    expect(JSON.stringify(chooseAt(row, DAY))).not.toMatch(/no_end_date|No end date/);
  });
  it('an end stored before this build, with where it came from, is read as stored: the test\'s day, and the report the form kept', () => {
    // a build before this one stored these two as this one does: the same day and the same code
    const dated = finishOf({ test: 'a day' }).row;
    const reported = finishOf({ test: 'a price', own: listed({ [CHOSEN]: [after(13)] }) }).row;
    expect([dated.span.from, reported.span.from]).toEqual(['wrong_if_date', 'next_report']);
    expect(chooseAt(dated, DAY).span.words).toBe('Follow until Jan 12, when its test ends.');
    expect(chooseAt(reported, DAY).span.words).toBe('Follow until its next report, expected Jan 5.');
  });
  it.each([
    ['no span at all', undefined],
    ['a span that is nothing', null],
    ['an end that is no day', { end: 'soon', from: 'next_report', days: 3, group: 'medium' }],
    ['an end on no calendar, which no line could write (February 30)', { end: '2027-02-30', from: 'next_report', days: 69, group: 'medium' }],
    ['an end with no word for where it came from', { end: '2027-01-12', days: 20, group: 'medium' }],
    ['a source this build does not know', { end: '2027-01-12', from: 'a later build\'s', days: 20, group: 'medium' }],
  ])('a stored row with %s reads as the third kind too, and never breaks the read', (_what, span) => {
    const row = { ...older(), span };
    expect(chooseAt(row, DAY).span).toEqual({ group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: LATEST });
  });
  it('the lane is worked out from the end, never taken from a stored word that disagrees with it; the archetype\'s "short" is kept', () => {
    const { row } = finishOf({ test: 'a price', longer: listed({ [CHOSEN]: [after(93)] }) });
    expect(chooseAt({ ...row, span: { ...row.span, group: 'none' } }, DAY).span.group).toBe('longer');
    expect(chooseAt({ ...row, span: { ...row.span, group: 'medium' } }, DAY).span.group).toBe('longer');
    expect(chooseAt({ ...row, span: { ...row.span, group: 'short' } }, DAY).span.group).toBe('short');
    // no row of this build is in the lane "No end date yet"
    for (const [, step] of STEPS) for (const test of Object.keys(TESTS)) expect(chooseAt(finishOf({ test, ...step }).row, DAY).span.group).toMatch(/^(medium|longer)$/);
  });
  it('a followed plan with no stored row (followed before rows were stored): no time span, and its next check in the approved words', () => {
    const at = (todayEt, over = {}) => followedRowOf({ plan: plan(over), row: null, nowMs: NOW_MS, todayEt });
    expect(at(DAY)).toMatchObject({ kind: 'followed', span: null, answerBy: null, checkDay: '2026-12-30', checkLine: 'Next check Wed Dec 30' });
    expect(at('2026-12-30').checkLine).toBe('Next check Wed Dec 30');
    expect(at('2026-12-31')).toMatchObject({ span: null, checkDay: null, checkLine: null });
    expect(at(DAY, { nextCheck: null })).toMatchObject({ span: null, checkLine: null });
    expect(at(DAY, { status: 'ended', ended: { at: '2026-12-22T15:00:00.000Z', by: 'player' } })).toMatchObject({ span: null, checkLine: null });
    expect(JSON.stringify(at(DAY))).not.toMatch(/Follow until|planned time|No end date/);
  });
});

// ── three months, by the month ───────────────────────────────────────────────────────────────────────────────────────

// Every row above counts from 23 Dec 2026, where three months on and 90 days on are the same day (the row of the table's days holds
// that), so none of them could tell the two apart (the review of 30 Dec 2026, E-1). From these two days they differ: 10 Feb 2027
// (three months on is 10 May, 89 days; 90 days on is 11 May) and 15 Mar 2027 (15 Jun, 92 days; 90 days on is 13 Jun). The form is
// the table's own; only the day it finishes on is another.
describe('three months are counted by the month, never as 90 days', () => {
  const { form } = finishOf({ test: 'news' });
  const [FEB, MAR] = ['2027-02-10', '2027-03-15'];
  const storedOn = (day, longer = NONE) => planRowOf({ form, findings, urls, night: NIGHT, nowIso: `${day}T15:00:00.000Z`, reports: { held: [], longer } });
  /** A row as a build before this one stored it: no end. */
  const olderOn = (day) => ({ ...storedOn(day), span: { end: null, from: null, days: null, group: 'none' } });
  it('the days, worked out here: three months on and 90 days on are not the same day', () => {
    expect([monthsAfter(FEB, 3), after(90, FEB), after(89, FEB)]).toEqual(['2027-05-10', '2027-05-11', '2027-05-10']);
    expect([monthsAfter(MAR, 3), after(90, MAR), after(92, MAR)]).toEqual(['2027-06-15', '2027-06-13', '2027-06-15']);
  });
  it('no day known: the end is three months on, and the line says that day', () => {
    expect(spanOf(form, FEB, { held: [], longer: NONE })).toEqual({ end: '2027-05-10', from: 'three_months', days: 89, group: 'medium' });
    expect(spanOf(form, MAR, { held: [], longer: NONE })).toEqual({ end: '2027-06-15', from: 'three_months', days: 92, group: 'medium' });
    expect([storedOn(FEB).day, storedOn(FEB).span]).toEqual([FEB, { end: '2027-05-10', from: 'three_months', days: 89, group: 'medium' }]);
    expect(chooseAt(storedOn(FEB), FEB).span.words).toBe('Follow until its next report, or May 10 at the latest.');
    expect(chooseAt(storedOn(MAR), MAR).span.words).toBe('Follow until its next report, or Jun 15 at the latest.');
  });
  it('"Longer" begins the day after three months on: a report on that day is medium, one the day after is longer', () => {
    const lane = (day, report) => spanOf(form, day, { held: [], longer: listed({ [CHOSEN]: [report] }) }).group;
    // from 10 Feb, 10 May is 89 days off and 11 May 90; from 15 Mar, 13 Jun is 90 days off, 15 Jun 92 and 16 Jun 93
    expect([lane(FEB, '2027-05-10'), lane(FEB, '2027-05-11')]).toEqual(['medium', 'longer']);
    expect([lane(MAR, '2027-06-13'), lane(MAR, '2027-06-15'), lane(MAR, '2027-06-16')]).toEqual(['medium', 'medium', 'longer']);
    // the same 91 days are "Longer" from 23 Dec 2026 (three months on is 90 days off) and "Medium" from 1 Dec 2027, before a leap
    // February (three months on is 1 Mar 2028, 91 days off): the one look at the mends, 31 Dec 2026
    expect([after(91), lane(DAY, after(91)), after(91, '2027-12-01'), lane('2027-12-01', '2028-03-01')]).toEqual(['2027-03-24', 'longer', '2028-03-01', 'medium']);
  });
  it('a row with no end stored is read as three months from its own day, and its time has passed from the day after that', () => {
    expect(chooseAt(olderOn(FEB), FEB).span.words).toBe('Follow until its next report, or May 10 at the latest.');
    expect(followedAt(olderOn(FEB), '2027-05-10').span.words).toBe('Follow until its next report, or May 10 at the latest.');
    expect(followedAt(olderOn(FEB), '2027-05-11').span.words).toBe('Its planned time ended May 10. You can keep following it or stop.');
    expect(chooseAt(olderOn(MAR), MAR).span.words).toBe('Follow until its next report, or Jun 15 at the latest.');
    expect(followedAt(olderOn(MAR), '2027-06-14').span.words).toBe('Follow until its next report, or Jun 15 at the latest.');
  });
  it('a stored row\'s lane is read from its end against three months from its own day', () => {
    const lane = (day, end) => chooseAt({ ...storedOn(day), span: { end, from: 'next_report', days: 1, group: 'none' } }, day).span.group;
    expect([lane(FEB, '2027-05-10'), lane(FEB, '2027-05-11')]).toEqual(['medium', 'longer']);
    expect([lane(MAR, '2027-06-14'), lane(MAR, '2027-06-15'), lane(MAR, '2027-06-16')]).toEqual(['medium', 'medium', 'longer']);
  });
  it('the earliest day is the end, in whatever order the step is handed the days it holds', () => {
    // the route hands them sorted (ownReportDaysOf); nothing above needed the rule's own sort (the review of 30 Dec 2026, E-3)
    const end = (held) => spanOf(form, DAY, { held, longer: null }).end;
    expect([end([after(40), after(20)]), end([after(20), after(40)]), end([after(99), after(60), after(30)])]).toEqual([after(20), after(20), after(30)]);
  });
});
