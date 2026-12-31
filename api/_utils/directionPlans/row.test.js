// api/_utils/directionPlans/row.test.js
//
// A ROW OF THE BOARD (plans from a direction, session 2). The founder's rulings of 22 Dec 2026, section 7:
//   "A followed row takes its evidence, span, risk, idea and direction from its form's stored row, read by id, also
//    after seven days. An ended plan stays in `rows` for seven days after it ended."
//   "Risk: the word by thirds of the rank and the usual daily move from the last stored night. The night is stored on
//    the row."
//   ""Next report" is the chosen stock's own entry in `earningsWithin15`, never the next check's date."
//   answer 12: "A plan does not end at its next check, so the check gives no span. The span runs to the date in the
//    wrong-if, else to the chosen stock's own next report when it is known, else the group is `none`: "No end date yet".
//    The row still says when the next check is."
//   answer 14: the idea is "the `sells` line. A form without a candidate line sends the form's question instead."
//   answer 8: liquidity is kept "on the stored row for code", named "nowhere in the player's view".
// And the screens' contract v1.1, section 3, with their addition of 23 Dec 2026 (the code words).
// HOW LONG TO FOLLOW A PLAN (the build page and the go of 30 Dec 2026) changed answer 12's last part: a plan with no
// date in its test and no report known no longer has the group `none`. It runs three months from the day its form
// finished, every plan has an end, and each row says how long to follow it in the founder's lines of that day. The rows
// below that held "No end date yet" hold the new rule; the table of plans is in row.span.test.js.
// Every sentence and name below is made up.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  PLAN_ROW_SCHEMA, ROW_LEAD, ROW_KEEP_DAYS, ROW_KEEP_MS, ROW_NEW_MS, SPAN_MEDIUM_MONTHS, SPAN_GROUPS, SPAN_FROMS, SPAN_REPORT_READ_DAYS, RISK_THIRDS,
  monthsAfter, spanOf, answerByOf, reportInSpanOf, ideaOf, riskOf, planRowOf, isPlanRow, usualMovePercentOf, rowViewOf, rowLeavesMsOf, chooseRowOf, planLeavesMsOf, followedRowOf,
} from './row.js';
import { ROW, YEARLESS_MONTHS_BACK, YEARLESS_MONTHS_AHEAD } from './lines.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';

import { wordsFailOf } from '../sharedResearch/form.js';

// The plan check's own states, read from its source as text: its guard (planChecks.guards.test.js, "who loads the
// check") lets no file outside its folder import it, a test included.
const PLAN_HEALTH_STATES = JSON.parse(
  readFileSync(fileURLToPath(new URL('../planChecks/model.js', import.meta.url)), 'utf8')
    .match(/export const PLAN_HEALTH_STATES = Object\.freeze\((\[[^\]]*\])\);/)[1].replaceAll("'", '"'),
);

const NOW = '2026-12-23T15:00:00.000Z'; // 10:00 AM Eastern, Wed Dec 23
const NOW_MS = Date.parse(NOW);
const TODAY = '2026-12-23';
const urlOf = (n) => `https://site${n}.example.com/story`;
const findings = [1, 2, 3, 4, 5].map((n) => ({ findingId: `f${n}`, fact: `Fact ${n}.`, source: { recordKind: 'retrieval', url: urlOf(n) }, asOf: null }));
const urls = new Map([[urlOf(1), '2026-12-20T00:00:00.000Z'], [urlOf(2), '2026-12-01T00:00:00.000Z'], [urlOf(3), '2026-10-20T00:00:00.000Z']]);
const NIGHT = { night: '2026-12-22', facts: { swing: { ok: true, value: 0.0184 }, swingRank: { ok: true, value: 71.4, of: 498 }, liquidityTier: { ok: true, tier: 'deep' } } };

/** A finished form: a direction's candidate ETN, its test a price, its next check Dec 30, no report of its own near. */
const formOf = (over = {}) => ({
  state: 'complete',
  input: { read: 'sentence', text: 'Data centers are running short of power.' },
  premise: { state: 'shown', findingId: 'f1' },
  choice: { symbol: 'ETN', name: 'Eaton', by: 'agent', fromContext: false },
  candidates: [{ symbol: 'ETN', name: 'Eaton', sells: 'Eaton sells switchgear to the firms that build data centers.', findingId: 'f2', linkFindingId: 'f3' }],
  fields: {
    question: { state: 'filled', text: 'Will orders for switchgear keep rising?', findingIds: [] },
    fact: { state: 'filled', findingId: 'f4' },
    wrongIf: { state: 'filled', text: 'The close falls 12 percent below the last close.', check: 'price', value: { percent: 12, direction: 'below', close: 400, level: 352 }, findingIds: ['f5'] },
    peers: { state: 'filled', items: [{ symbol: 'GEV', findingId: 'f1' }] },
    nextCheck: { state: 'filled', date: '2026-12-30', earningsWithin15: [] },
  },
  ...over,
});
const fieldsWith = (over) => ({ ...formOf().fields, ...over });
const stored = (over = {}, args = {}) => planRowOf({ form: formOf(over), findings, urls, night: NIGHT, nowIso: NOW, ...args });

describe('the row\'s own figures', () => {
  it('pinned', () => {
    expect(PLAN_ROW_SCHEMA).toBe('plan-row/v1');
    expect(ROW_LEAD).toBe('research');
    expect([ROW_KEEP_DAYS, ROW_KEEP_MS, ROW_NEW_MS]).toEqual([7, 7 * 86_400_000, 86_400_000]);
    expect(SPAN_MEDIUM_MONTHS).toBe(3);
    // the screens' addition of 23 Dec 2026: "`span.group` is `short`, `medium`, `longer` or `none`"
    expect(SPAN_GROUPS).toEqual(['short', 'medium', 'longer', 'none']);
    // where a plan's end comes from, and how far ahead the finishing step asks for report days (30 Dec 2026)
    expect(SPAN_FROMS).toEqual(['wrong_if_date', 'next_report', 'three_months']);
    expect(SPAN_REPORT_READ_DAYS).toBe(98);
    expect(RISK_THIRDS).toEqual(['calm', 'average', 'jumpy']);
  });
  it.each([
    ['2026-12-23', 3, '2027-03-23'], ['2026-11-30', 3, '2027-02-28'], ['2027-11-30', 3, '2028-02-29'], ['2026-01-31', 1, '2026-02-28'], ['2026-08-31', 3, '2026-11-30'],
  ])('%s, %i months later, is %s', (day, months, want) => {
    expect(monthsAfter(day, months)).toBe(want);
  });
});

describe('the span (answer 12)', () => {
  const dateTest = (date) => ({ fields: fieldsWith({ wrongIf: { state: 'filled', text: 'A test.', check: 'date', value: { date } } }) });
  it('to the date in the test: no more than three months away is medium, a day more is longer', () => {
    expect(spanOf(formOf(dateTest('2027-01-12')), TODAY)).toEqual({ end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' });
    expect(spanOf(formOf(dateTest('2027-03-23')), TODAY)).toMatchObject({ group: 'medium', days: 90 });
    expect(spanOf(formOf(dateTest('2027-03-24')), TODAY)).toMatchObject({ group: 'longer', days: 91 });
  });
  it('else to the chosen stock\'s own next report, when it is known; never a peer\'s', () => {
    const own = { fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'GEV', date: '2026-12-28' }, { symbol: 'ETN', date: '2027-01-05' }] } }) };
    expect(spanOf(formOf(own), TODAY)).toEqual({ end: '2027-01-05', from: 'next_report', days: 13, group: 'medium' });
    const peersOnly = { fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'GEV', date: '2026-12-28' }] } }) };
    // a peer's report is no end: the plan runs its three months
    expect(spanOf(formOf(peersOnly), TODAY)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
  });
  it('the test\'s date wins over the report', () => {
    const both = { fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date: '2027-02-18' } }, nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] } }) };
    expect(spanOf(formOf(both), TODAY)).toMatchObject({ end: '2027-02-18', from: 'wrong_if_date' });
  });
  it('the next check gives no span: a price test with no report known runs three months from the day the form finished', () => {
    expect(spanOf(formOf(), TODAY)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
    expect(spanOf(formOf(), TODAY).end).not.toBe(formOf().fields.nextCheck.date);
    // the month's last day when it has no such date
    expect(spanOf(formOf(), '2026-11-30')).toEqual({ end: '2027-02-28', from: 'three_months', days: 90, group: 'medium' });
  });
  it('no row of this build is short: that group is the archetype\'s', () => {
    for (const date of ['2026-12-24', '2027-01-05', '2027-06-01']) expect(spanOf(formOf(dateTest(date)), TODAY).group).not.toBe('short');
  });
  it('a date that is no date is no end: the plan runs its three months; with no day to count from there is no span', () => {
    expect(spanOf(formOf(dateTest('soon')), TODAY)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
    // no day the form finished on: nothing to count from (planRowOf stores no row then)
    expect(spanOf(formOf(dateTest('2027-01-12')), null)).toEqual({ end: null, from: null, days: null, group: 'none' });
    expect(spanOf(formOf(), 'Dec 23')).toEqual({ end: null, from: null, days: null, group: 'none' });
  });
  it('a date on a test that is not a date test is no end: a price, a figure or a news test has none', () => {
    for (const check of ['price', 'figure', 'news', undefined]) {
      const form = formOf({ fields: fieldsWith({ wrongIf: { state: 'filled', text: 'A test.', check, value: { date: '2027-01-12', percent: 12 } } }) });
      expect(spanOf(form, TODAY), String(check)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
      expect(answerByOf(form, TODAY), String(check)).toEqual({ kind: 'check', date: '2026-12-30' });
    }
  });
  // A form can finish days after its test was written (a step retried later). A date that has passed by then is no date
  // to count to: never a span of minus days, never "Answer by" a day already gone.
  it('a test date that is not after the day the form finished is no end: the span and the line go on to the report, then to the check', () => {
    const report = [{ symbol: 'ETN', date: '2027-01-05' }];
    for (const date of ['2026-12-23', '2026-12-22', '2026-11-30']) {
      const form = formOf({ fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date } }, nextCheck: { date: '2026-12-30', earningsWithin15: report } }) });
      expect(spanOf(form, TODAY), date).toEqual({ end: '2027-01-05', from: 'next_report', days: 13, group: 'medium' });
      expect(answerByOf(form, TODAY), date).toEqual({ kind: 'report', date: '2027-01-05' });
      const alone = formOf(dateTest(date));
      expect(spanOf(alone, TODAY), date).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
      expect(answerByOf(alone, TODAY), date).toEqual({ kind: 'check', date: '2026-12-30' });
    }
    // the day after is an end, of one day
    expect(spanOf(formOf(dateTest('2026-12-24')), TODAY)).toEqual({ end: '2026-12-24', from: 'wrong_if_date', days: 1, group: 'medium' });
  });
  it('a report listed on or before the day the form finished is not its next report', () => {
    const past = { fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2026-12-23' }, { symbol: 'ETN', date: '2026-12-21' }] } }) };
    expect(spanOf(formOf(past), TODAY)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
    expect(answerByOf(formOf(past), TODAY)).toEqual({ kind: 'check', date: '2026-12-30' });
    const next = { fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2026-12-21' }, { symbol: 'ETN', date: '2027-01-05' }] } }) };
    expect(spanOf(formOf(next), TODAY)).toMatchObject({ end: '2027-01-05', from: 'next_report' });
  });
});

// The build prompt's ruling 9: the stored row carries "whether a report falls inside the span". The Phase 0 report's
// section 8, accepted: "yes when the stock has a report on or before the span's date; no when the span ends inside the 15
// sessions read and none is listed; null with why when the read failed or the span runs past what was read."
describe('whether a report falls inside the span (ruling 9)', () => {
  const READ_TO = sessionAfter(TODAY, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
  const withTest = (date, nextCheck) => formOf({ fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date } }, nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [], ...nextCheck } }) });
  const fact = (form) => reportInSpanOf(form, spanOf(form, TODAY), TODAY);
  it('the form reads fifteen sessions ahead: from Dec 23, 2026 that is Jan 15, 2027 (Christmas and New Year closed)', () => {
    expect(FORM_EARNINGS_LOOKAHEAD_SESSIONS).toBe(15);
    expect(READ_TO).toBe('2027-01-15');
  });
  it('yes: the stock\'s own report is listed on or before the span\'s end', () => {
    expect(fact(withTest('2027-01-12', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }))).toEqual({ inSpan: true, why: null });
    expect(fact(withTest('2027-01-05', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }))).toEqual({ inSpan: true, why: null });
    // a span that runs to the report itself holds it
    const toReport = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] } }) });
    expect(spanOf(toReport, TODAY).from).toBe('next_report');
    expect(fact(toReport)).toEqual({ inSpan: true, why: null });
    // a yes needs no further read: a span that runs far past what was read still holds the report that is listed
    expect(fact(withTest('2027-06-01', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }))).toEqual({ inSpan: true, why: null });
  });
  it('a report on the very day the form finished is inside a span to the test\'s day, though it is no end date; one before that day is not; three months do not count it', () => {
    const today = withTest('2027-01-12', { earningsWithin15: [{ symbol: 'ETN', date: TODAY }] });
    expect(spanOf(today, TODAY)).toMatchObject({ end: '2027-01-12', from: 'wrong_if_date' });
    expect(fact(today)).toEqual({ inSpan: true, why: null });
    // with no dated test the same report gives no end date: the plan runs its three months, and whether a report falls inside
    // them is not known. The report of the very day is not counted for it (a real form never keeps one: formSchedule.js
    // earningsWithinOf): the fact is what the longer read said, "none listed" to count to, or "read failed" when none was handed
    const noTest = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [{ symbol: 'ETN', date: TODAY }] } }) });
    expect(spanOf(noTest, TODAY)).toEqual({ end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' });
    expect(fact(noTest)).toEqual({ inSpan: null, why: 'read_failed' });
    expect(reportInSpanOf(noTest, spanOf(noTest, TODAY), TODAY, { held: [TODAY], longer: { ok: true, dates: { ETN: [TODAY] } } })).toEqual({ inSpan: null, why: 'none_listed' });
    // a report listed before the day the form finished (the form finished days after its dates were read) has passed
    expect(fact(withTest('2027-01-12', { earningsWithin15: [{ symbol: 'ETN', date: '2026-12-22' }] }))).toEqual({ inSpan: false, why: null });
    expect(fact(withTest('2027-06-01', { earningsWithin15: [{ symbol: 'ETN', date: '2026-12-22' }] }))).toEqual({ inSpan: null, why: 'past_what_was_read' });
  });
  it('no: the span ends inside what was read, and none of its own is listed; a peer\'s report is not its own', () => {
    expect(fact(withTest('2027-01-12'))).toEqual({ inSpan: false, why: null });
    expect(fact(withTest(READ_TO))).toEqual({ inSpan: false, why: null });
    expect(fact(withTest('2027-01-12', { earningsWithin15: [{ symbol: 'GEV', date: '2027-01-05' }] }))).toEqual({ inSpan: false, why: null });
    // its own report after the span's end, inside what was read: none falls inside the span
    expect(fact(withTest('2027-01-05', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-12' }] }))).toEqual({ inSpan: false, why: null });
  });
  it('not known, with why: the span runs past what was read', () => {
    expect(fact(withTest('2027-01-16'))).toEqual({ inSpan: null, why: 'past_what_was_read' });
    expect(fact(withTest('2027-06-01'))).toEqual({ inSpan: null, why: 'past_what_was_read' });
    // its own report is listed, after the span's end, and the span runs past what was read: still not known
    expect(fact(withTest('2027-01-20', { earningsWithin15: [{ symbol: 'ETN', date: '2027-02-01' }] }))).toEqual({ inSpan: null, why: 'past_what_was_read' });
  });
  it('not known, with why: the report dates could not be read', () => {
    expect(fact(withTest('2027-01-12', { earningsRead: 'failed' }))).toEqual({ inSpan: null, why: 'read_failed' });
    expect(fact(withTest('2027-01-12', { earningsRead: undefined }))).toEqual({ inSpan: null, why: 'read_failed' });
  });
  // No plan is stored without an end any more. The code stays for a span that has none: what a row stored before
  // 30 Dec 2026 keeps, and what a span with nothing to count from gets.
  it('not known, with why: a span with no end date', () => {
    expect(reportInSpanOf(formOf(), null, TODAY)).toEqual({ inSpan: null, why: 'no_end_date' });
    expect(reportInSpanOf(formOf(), { end: null, from: null, days: null, group: 'none' }, TODAY)).toEqual({ inSpan: null, why: 'no_end_date' });
    expect(reportInSpanOf(withTest('2027-01-12'), { end: '2027-01-12' }, null)).toEqual({ inSpan: null, why: 'no_end_date' });
  });
  // The go of 30 Dec 2026, ruling 2. A plan of three months is one whose company has no report day known. "No" would say
  // more than was read: a calendar often lists no day three months out, and the row is never written again.
  it('three months, not known with why: the longer read listed none; or it failed, or none was handed', () => {
    const three = spanOf(formOf(), TODAY);
    expect(three.from).toBe('three_months');
    const withLonger = (longer) => reportInSpanOf(formOf(), three, TODAY, { held: [], longer });
    expect(withLonger({ ok: true, dates: {} })).toEqual({ inSpan: null, why: 'none_listed' });
    expect(withLonger({ ok: true, dates: { ETN: [] } })).toEqual({ inSpan: null, why: 'none_listed' });
    // a related company's day in the answer is not the company's own: still none listed
    expect(withLonger({ ok: true, dates: { GEV: ['2027-02-02'] } })).toEqual({ inSpan: null, why: 'none_listed' });
    for (const failed of [{ ok: false, reason: 'timeout' }, { ok: false }, null, undefined, {}]) expect(withLonger(failed), JSON.stringify(failed)).toEqual({ inSpan: null, why: 'read_failed' });
    // none handed at all (a caller that knows only the form)
    expect(fact(formOf())).toEqual({ inSpan: null, why: 'read_failed' });
    // the form's own read having worked changes nothing: the read that counts for three months is the longer one
    expect(fact(formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [] } }) }))).toEqual({ inSpan: null, why: 'read_failed' });
  });
  it('a span to the company\'s next report: yes, the end is itself a report day, wherever the step found it', () => {
    const held = { held: ['2027-01-20'], longer: null };
    const byHeld = spanOf(formOf(), TODAY, held);
    expect(byHeld).toEqual({ end: '2027-01-20', from: 'next_report', days: 28, group: 'medium' });
    expect(reportInSpanOf(formOf(), byHeld, TODAY, held)).toEqual({ inSpan: true, why: null });
    const longer = { held: [], longer: { ok: true, dates: { ETN: ['2027-03-25'] } } };
    const byLonger = spanOf(formOf(), TODAY, longer);
    expect(byLonger).toEqual({ end: '2027-03-25', from: 'next_report', days: 92, group: 'longer' });
    expect(reportInSpanOf(formOf(), byLonger, TODAY, longer)).toEqual({ inSpan: true, why: null });
    // the form's own read having failed does not matter: the day is known
    expect(reportInSpanOf(formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsRead: 'failed', earningsWithin15: [] } }) }), byLonger, TODAY, longer)).toEqual({ inSpan: true, why: null });
  });
  it('a span to the test\'s day reads the dates the form keeps, as before: what the step knows beyond them changes nothing', () => {
    const more = { held: ['2027-01-20'], longer: { ok: true, dates: { ETN: ['2027-01-20'] } } };
    for (const [date, nextCheck, want] of [
      ['2027-01-12', {}, { inSpan: false, why: null }],
      ['2027-06-01', {}, { inSpan: null, why: 'past_what_was_read' }],
      ['2027-01-12', { earningsRead: 'failed' }, { inSpan: null, why: 'read_failed' }],
      ['2027-06-01', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }, { inSpan: true, why: null }],
    ]) {
      const form = withTest(date, nextCheck);
      expect(spanOf(form, TODAY, more), date).toEqual(spanOf(form, TODAY));
      expect(reportInSpanOf(form, spanOf(form, TODAY, more), TODAY, more), date).toEqual(want);
      expect(fact(form), date).toEqual(want);
    }
  });
  it('the stored row keeps it with its risk, as a fact and a code', () => {
    expect(stored().risk.report).toEqual({ inSpan: null, why: 'read_failed' });
    expect(stored({}, { reports: { held: [], longer: { ok: true, dates: {} } } }).risk.report).toEqual({ inSpan: null, why: 'none_listed' });
    expect(stored({}, { reports: { held: [], longer: { ok: true, dates: { ETN: ['2027-03-01'] } } } }).risk.report).toEqual({ inSpan: true, why: null });
    const row = planRowOf({ form: withTest('2027-01-12', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }), findings, urls, night: NIGHT, nowIso: NOW });
    expect(row.risk.report).toEqual({ inSpan: true, why: null });
    expect(planRowOf({ form: withTest('2027-01-12'), findings, urls, night: null, nowIso: NOW }).risk).toEqual({ night: null, swing: null, rank: null, of: null, third: null, reason: 'not_stored', report: { inSpan: false, why: null } });
  });
  it('no line of ours says it: nothing of it reaches the row as the screen reads it', () => {
    const row = planRowOf({ form: withTest('2027-01-12', { earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] }), findings, urls, night: NIGHT, nowIso: NOW });
    const text = JSON.stringify(rowViewOf(row, { todayEt: TODAY }));
    for (const word of ['inSpan', 'report"', 'past_what_was_read']) expect(text, word).not.toContain(word);
    // every code it can hold, on a row of each kind of end, read as a plan to choose from and as a followed one
    const none = { held: [], longer: { ok: true, dates: {} } };
    const rows = [row, stored(), stored({}, { reports: none }), stored({}, { reports: { held: ['2027-01-20'], longer: null } }), { ...stored(), span: { end: null, from: null, days: null, group: 'none' }, risk: { ...stored().risk, report: { inSpan: null, why: 'no_end_date' } } }];
    expect(rows.map((r) => r.risk.report.why)).toEqual([null, 'read_failed', 'none_listed', null, 'no_end_date']);
    for (const r of rows) {
      for (const followed of [false, true]) {
        const view = rowViewOf(r, { todayEt: TODAY, followed });
        const seen = JSON.stringify(view);
        for (const word of ['inSpan', 'report"', 'past_what_was_read', 'none_listed', 'read_failed', 'no_end_date']) expect(seen, word).not.toContain(word);
        // the view's risk is its word and its move, and the one "why" a view holds is the time span's own sentence
        expect(Object.keys(view.risk)).toEqual(['word', 'usualMove']);
        expect(seen.match(/"why"/g)).toHaveLength(1);
        expect([null, ...Object.values(ROW.followWhy)]).toContain(view.span.why);
      }
    }
  });
});

describe('what the line under the test counts to', () => {
  it('the test\'s own date, else this company\'s next report, else the next check', () => {
    const report = [{ symbol: 'ETN', date: '2027-02-18' }];
    expect(answerByOf(formOf({ fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date: '2027-01-12' } }, nextCheck: { date: '2026-12-30', earningsWithin15: report } }) }), TODAY)).toEqual({ kind: 'test', date: '2027-01-12' });
    expect(answerByOf(formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: report } }) }), TODAY)).toEqual({ kind: 'report', date: '2027-02-18' });
    expect(answerByOf(formOf(), TODAY)).toEqual({ kind: 'check', date: '2026-12-30' });
    expect(answerByOf(formOf({ fields: fieldsWith({ nextCheck: { date: null, earningsWithin15: [] } }) }), TODAY)).toBeNull();
  });
  it('"next report" is never the next check\'s date: a check on a peer\'s report day is still a check', () => {
    const form = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-28', earningsSymbol: 'GEV', earningsWithin15: [{ symbol: 'GEV', date: '2026-12-28' }] } }) });
    expect(answerByOf(form, TODAY)).toEqual({ kind: 'check', date: '2026-12-28' });
  });
  it('the earliest of the stock\'s own reports', () => {
    const form = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-09' }, { symbol: 'ETN', date: '2027-01-05' }] } }) });
    expect(answerByOf(form, TODAY)).toEqual({ kind: 'report', date: '2027-01-05' });
  });
});

describe('the idea (answer 14)', () => {
  it('the chosen candidate\'s `sells` line', () => {
    expect(ideaOf(formOf())).toBe('Eaton sells switchgear to the firms that build data centers.');
  });
  it('a form without a candidate line sends the form\'s question', () => {
    expect(ideaOf(formOf({ candidates: [] }))).toBe('Will orders for switchgear keep rising?');
    expect(ideaOf(formOf({ candidates: [{ symbol: 'ETN', sells: '' }] }))).toBe('Will orders for switchgear keep rising?');
    expect(ideaOf(formOf({ candidates: [{ symbol: 'GEV', sells: 'Another company\'s line.' }] }))).toBe('Will orders for switchgear keep rising?');
  });
  it('neither: none', () => {
    expect(ideaOf(formOf({ candidates: [], fields: fieldsWith({ question: { state: 'not_verified', text: null } }) }))).toBeNull();
  });
});

describe('risk, from one stored night', () => {
  const at = (rank, swing = 0.0184) => riskOf({ night: '2026-12-22', facts: { swing: { ok: true, value: swing }, swingRank: { ok: true, value: rank, of: 498 } } });
  it.each([
    [0, 'calm'], [33.33, 'calm'], [33.34, 'average'], [50, 'average'], [66.66, 'average'], [66.67, 'jumpy'], [71.4, 'jumpy'], [100, 'jumpy'],
  ])('rank %f of 100 is %s (thirds of the rank)', (rank, third) => {
    expect(at(rank)).toEqual({ night: '2026-12-22', swing: 0.0184, rank, of: 498, third, reason: null });
  });
  it('the night is kept on the answer, so the row stores it', () => {
    expect(at(50).night).toBe('2026-12-22');
  });
  it('no night stored: no word, with the reason', () => {
    expect(riskOf({ night: null, reason: 'not_stored' })).toEqual({ night: null, swing: null, rank: null, of: null, third: null, reason: 'not_stored' });
    expect(riskOf({ night: null, reason: 'read_failed' }).reason).toBe('read_failed');
    expect(riskOf({}).reason).toBe('not_stored');
    expect(riskOf().reason).toBe('not_stored');
  });
  it('a night without the move, or without its rank: no word, the fact\'s own reason', () => {
    expect(riskOf({ night: '2026-12-22', facts: { swing: { ok: false, reason: 'too_few_bars' } } })).toMatchObject({ night: '2026-12-22', swing: null, third: null, reason: 'too_few_bars' });
    expect(riskOf({ night: '2026-12-22', facts: { swing: { ok: true, value: 0.02 }, swingRank: { ok: false, reason: 'not_ranked' } } })).toMatchObject({ swing: 0.02, rank: null, third: null, reason: 'not_ranked' });
    expect(riskOf({ night: '2026-12-22', facts: {} })).toMatchObject({ third: null, reason: 'no_swing' });
    for (const bad of [-1, 101, Number.NaN, '50']) expect(at(bad).third, String(bad)).toBeNull();
  });
});

describe('the stored row', () => {
  it('only a form that finished complete with a chosen stock has one', () => {
    expect(stored()).not.toBeNull();
    for (const state of ['incomplete', 'running', 'failed', undefined]) expect(stored({ state }), String(state)).toBeNull();
    expect(stored({ choice: null })).toBeNull();
    expect(stored({}, { nowIso: null })).toBeNull();
    expect(planRowOf({ form: null, findings, urls, night: NIGHT, nowIso: NOW })).toBeNull();
  });
  it('every field, as facts and codes', () => {
    expect(stored()).toEqual({
      schema: 'plan-row/v1', lead: 'research', day: '2026-12-23', at: NOW, symbol: 'ETN', name: 'Eaton',
      idea: 'Eaton sells switchgear to the firms that build data centers.',
      direction: 'Data centers are running short of power.',
      // plain plan ideas, Part A: where the plan came from, as a code, and the company's own "sells" line (row.cameFrom.test.js)
      cameFrom: { kind: 'area', offerId: null },
      sells: 'Eaton sells switchgear to the firms that build data centers.',
      evidence: { version: 'evidence-level/v0.1-provisional', level: 'well', reasons: [], sources: 5, dated: 3, within90: 3, within30: 2, peers: 1, premise: 'shown', link: 'supported' },
      // no date in its test and no report known: three months from the day it finished, as a day and a code
      span: { end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' },
      test: { line: 'The close falls 12 percent below the last close.', check: 'price', percent: 12 },
      answerBy: { kind: 'check', date: '2026-12-30' },
      nextCheck: '2026-12-30',
      risk: { night: '2026-12-22', swing: 0.0184, rank: 71.4, of: 498, third: 'jumpy', reason: null, report: { inSpan: null, why: 'read_failed' } },
      liquidityTier: 'deep',
      archetype: null,
    });
  });
  it('it holds no ready line of ours: a reworded line reaches every row at its next read', () => {
    const text = JSON.stringify(stored());
    for (const word of ['Well supported', 'Jumpy', 'No end date', 'Next check', 'Usually moves', 'sources,', 'Follow until', 'planned time', 'at the latest', 'new numbers', 'every three months']) expect(text, word).not.toContain(word);
    // nor the dates its end was picked from: the end's day and where it comes from, no more
    const picked = JSON.stringify(stored({}, { reports: { held: ['2027-01-20', '2027-04-21'], longer: { ok: true, dates: { ETN: ['2027-01-20'] } } } }));
    for (const word of ['held', 'longer"', '2027-04-21', 'dates']) expect(picked, word).not.toContain(word);
    expect(isPlanRow(stored())).toBe(true);
  });
  it('the day is the Eastern day the form finished', () => {
    expect(stored({}, { nowIso: '2026-12-24T03:30:00.000Z' }).day).toBe('2026-12-23'); // 10:30 PM Eastern on the 23rd
    expect(stored({}, { nowIso: '2026-12-24T05:00:00.000Z' }).day).toBe('2026-12-24'); // midnight Eastern
  });
  // 10:30 PM Eastern on the 23rd is already the 24th in London. Everything the row counts from its finish day counts
  // from the Eastern one.
  it('the span, the line under the test and the sources\' ages all count from the Eastern day, not the day in London', () => {
    const LATE = '2026-12-24T03:30:00.000Z';
    const dated = (date) => ({ fields: fieldsWith({ wrongIf: { state: 'filled', text: 'A test.', check: 'date', value: { date } } }) });
    expect(stored(dated('2027-01-12'), { nowIso: LATE }).span).toEqual({ end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' });
    // a test dated the 24th is still ahead that evening: an end one day away
    expect(stored(dated('2026-12-24'), { nowIso: LATE }).span).toMatchObject({ end: '2026-12-24', days: 1 });
    expect(stored(dated('2026-12-24'), { nowIso: LATE }).answerBy).toEqual({ kind: 'test', date: '2026-12-24' });
    // a source published on Nov 23 is 30 days old on Dec 23 (inside the last 30 days), and 31 on Dec 24
    const aged = new Map([[urlOf(1), '2026-11-23T00:00:00.000Z'], [urlOf(2), '2026-09-24T00:00:00.000Z']]);
    expect(stored({}, { nowIso: LATE, urls: aged }).evidence).toMatchObject({ dated: 2, within90: 2, within30: 1 });
    expect(stored({}, { nowIso: '2026-12-24T05:00:00.000Z', urls: aged }).evidence).toMatchObject({ dated: 2, within90: 1, within30: 0 });
    // the report fact: the form reads fifteen sessions ahead of the Eastern day, to Jan 15 from the 23rd and to Jan 19
    // from the 24th (Jan 18 is a holiday). A test dated Jan 19 runs past what was read on the 23rd.
    const jan19 = { fields: fieldsWith({ wrongIf: { state: 'filled', text: 'A test.', check: 'date', value: { date: '2027-01-19' } }, nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [] } }) };
    expect(stored(jan19, { nowIso: LATE }).risk.report).toEqual({ inSpan: null, why: 'past_what_was_read' });
    expect(stored(jan19, { nowIso: '2026-12-24T05:00:00.000Z' }).risk.report).toEqual({ inSpan: false, why: null });
  });
  it('the direction is the player\'s own words only when they typed a sentence; a ticker has none', () => {
    expect(stored({ input: { read: 'ticker', symbol: 'ETN', text: 'ETN' } }).direction).toBeNull();
    expect(stored({ input: { read: 'sentence', text: '' } }).direction).toBeNull();
  });
  it('the percent is a price test\'s own; a date or a figure test has none', () => {
    expect(stored({ fields: fieldsWith({ wrongIf: { text: 'A test.', check: 'date', value: { date: '2027-01-12', percent: 9 } } }) }).test).toEqual({ line: 'A test.', check: 'date', percent: null });
    expect(stored({ fields: fieldsWith({ wrongIf: { text: 'A test.', check: 'figure', value: { figure: '20' } } }) }).test.percent).toBeNull();
  });
  it('no night stored: the row is stored all the same, its risk with the reason', () => {
    const row = stored({}, { night: { night: null, reason: 'not_stored' } });
    expect(row.risk).toEqual({ night: null, swing: null, rank: null, of: null, third: null, reason: 'not_stored', report: { inSpan: null, why: 'read_failed' } });
    expect(row.liquidityTier).toBeNull();
    expect(stored({}, { night: null }).risk.reason).toBe('not_stored');
  });
  it('a stored row this build can read; anything else is not one', () => {
    for (const bad of [null, undefined, 'row', [], {}, { ...stored(), schema: 'plan-row/v2' }, { ...stored(), symbol: '' }, { ...stored(), day: 'Dec 23' }, { ...stored(), at: 'then' }]) expect(isPlanRow(bad)).toBe(false);
  });
});

describe('the row as the screen reads it (the contract, section 3)', () => {
  const view = (row = stored(), todayEt = TODAY) => rowViewOf(row, { todayEt });
  it('the stored row in the screen\'s words', () => {
    expect(view()).toEqual({
      lead: 'research', symbol: 'ETN', name: 'Eaton',
      idea: 'Eaton sells switchgear to the firms that build data centers.',
      direction: 'Data centers are running short of power.',
      startedFrom: null,
      cameFrom: { kind: 'area', offerId: null },
      sells: 'Eaton sells switchgear to the firms that build data centers.',
      evidence: { level: 'well', words: 'Well supported', counts: '5 sources, 2 from the last 30 days, 1 peer' },
      span: { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: 'Companies usually report every three months.' },
      risk: { word: 'Jumpy', usualMove: 'Usually moves 1.8 percent in a day' },
      test: { line: 'The close falls 12 percent below the last close.', percent: 12 },
      answerBy: 'Next check Wed Dec 30',
      checkDay: '2026-12-30',
      checkLine: 'Next check Wed Dec 30',
      archetype: null,
    });
  });
  it('a level never shows without its counts, in the founder\'s words (answer 4)', () => {
    const e = (over) => view({ ...stored(), evidence: { ...stored().evidence, ...over } }).evidence;
    expect(e({ level: 'well', sources: 4, within30: 2, peers: 1 })).toEqual({ level: 'well', words: 'Well supported', counts: '4 sources, 2 from the last 30 days, 1 peer' });
    expect(e({ level: 'thin', sources: 1, within30: 0, peers: 0 })).toEqual({ level: 'thin', words: 'Thin', counts: '1 source, 0 from the last 30 days, 0 peers' });
    expect(e({ level: 'supported', sources: 3, within30: 1, peers: 2 })).toEqual({ level: 'supported', words: 'Supported', counts: '3 sources, 1 from the last 30 days, 2 peers' });
    // the screens' addition: the level's code is `thin`, `supported` or `well`; any other is no evidence block
    expect(e({ level: 'strong' })).toBeNull();
    expect(view({ ...stored(), evidence: null }).evidence).toBeNull();
  });
  // The check day is said once, in a line of its own (`checkLine`): the time span's words never name it.
  it('the next check, in words: only while that day is today or ahead; a followed plan\'s check is handed in', () => {
    const line = (todayEt, check) => rowViewOf(stored(), { todayEt, ...(check === undefined ? {} : { check }) });
    expect(line('2026-12-29').checkLine).toBe('Next check Wed Dec 30');
    expect(line('2026-12-30').checkLine).toBe('Next check Wed Dec 30');
    expect(line('2026-12-31').checkLine).toBeNull();
    expect(line('2027-02-10').checkLine).toBeNull();
    // the check handed in is the one said, never the stored row's
    expect(line('2027-02-10', '2027-02-17').checkLine).toBe('Next check Wed Feb 17');
    expect(line('2026-12-23', '2026-12-22').checkLine).toBeNull();
    expect(line('2026-12-23', null).checkLine).toBeNull();
    // it is the day `checkDay` holds, in words: the two are there together or not at all
    for (const [todayEt, check] of [['2026-12-29'], ['2026-12-31'], ['2027-02-10', '2027-02-17'], ['2026-12-23', null]]) {
      const v = line(todayEt, check);
      expect(v.checkLine === null, todayEt).toBe(v.checkDay === null);
    }
    // and no time span says it: a row whose span and check fall on one day says the check in its own line only
    for (const todayEt of ['2026-12-23', '2026-12-30', '2026-12-31']) expect(line(todayEt).span.words, todayEt).not.toMatch(/check/i);
  });
  it('a row stored before every plan had an end is read as three months from its own day: nothing is written for it', () => {
    const old = { ...stored(), span: { end: null, from: null, days: null, group: 'none' }, risk: { ...stored().risk, report: { inSpan: null, why: 'no_end_date' } } };
    const before = JSON.stringify(old);
    const want = { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: 'Companies usually report every three months.' };
    expect(view(old).span).toEqual(want);
    // counted from the day the row was stored, never from the day of the read
    expect(rowViewOf(old, { todayEt: '2027-02-10' }).span).toEqual(want);
    expect(rowViewOf({ ...old, day: '2026-11-30', at: '2026-11-30T15:00:00.000Z' }, { todayEt: '2026-12-23' }).span.words).toBe('Follow until its next report, or Feb 28 at the latest.');
    // a span that is missing, or holds anything this build does not know, reads the same way
    for (const span of [null, undefined, {}, { group: 'none' }, { group: 'forever' }, { end: '2027-01-12' }, { end: '2027-01-12', from: 'somewhere' }, { end: 'soon', from: 'wrong_if_date' }]) {
      expect(view({ ...stored(), span }).span, JSON.stringify(span)).toEqual(want);
    }
    // the read changes nothing of the row it was handed
    expect(JSON.stringify(old)).toBe(before);
  });
  it('the lane: an end no more than three months after the row\'s day is medium, a day more is longer; the archetype\'s short stays', () => {
    const g = (span) => view({ ...stored(), span }).span.group;
    expect(g({ end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' })).toBe('medium');
    expect(g({ end: '2027-03-23', from: 'next_report' })).toBe('medium');
    expect(g({ end: '2027-03-24', from: 'next_report' })).toBe('longer');
    expect(g({ end: '2027-03-31', from: 'next_report', group: 'longer' })).toBe('longer');
    // a stored group that disagrees with its own end is not believed
    expect(g({ end: '2027-03-31', from: 'next_report', group: 'medium' })).toBe('longer');
    expect(g({ end: '2027-01-12', from: 'wrong_if_date', group: 'longer' })).toBe('medium');
    expect(g({ end: '2027-01-05', from: 'wrong_if_date', group: 'short' })).toBe('short');
    // no row falls in "none" any more
    for (const span of [null, { group: 'none' }, { end: null, from: null, days: null, group: 'none' }]) expect(g(span)).toBe('medium');
  });
  it('risk\'s word by its third, with the usual daily move to one decimal', () => {
    const r = (third, swing) => view({ ...stored(), risk: { ...stored().risk, third, swing } }).risk;
    expect(r('calm', 0.0091)).toEqual({ word: 'Calm', usualMove: 'Usually moves 0.9 percent in a day' });
    expect(r('average', 0.01449)).toEqual({ word: 'Average', usualMove: 'Usually moves 1.4 percent in a day' });
    expect(r('jumpy', 0.0477)).toEqual({ word: 'Jumpy', usualMove: 'Usually moves 4.8 percent in a day' });
    expect(usualMovePercentOf(0.022)).toBe('2.2');
    expect(usualMovePercentOf(0.1)).toBe('10.0');
  });
  it('a stock with no nightly prices reads "Not known yet", with no move', () => {
    const none = { word: 'Not known yet', usualMove: null };
    expect(view({ ...stored(), risk: { night: null, swing: null, rank: null, of: null, third: null, reason: 'not_stored' } }).risk).toEqual(none);
    expect(view({ ...stored(), risk: null }).risk).toEqual(none);
    expect(view({ ...stored(), risk: { ...stored().risk, swing: -0.01 } }).risk).toEqual(none);
    expect(view({ ...stored(), risk: { ...stored().risk, swing: '0.02' } }).risk).toEqual(none);
  });
  it('a night that holds the move and no rank: "Not known yet" beside the move it has', () => {
    const noRank = riskOf({ night: '2026-12-22', facts: { swing: { ok: true, value: 0.0184 }, swingRank: { ok: false, reason: 'not_ranked' } } });
    expect(view({ ...stored(), risk: noRank }).risk).toEqual({ word: 'Not known yet', usualMove: 'Usually moves 1.8 percent in a day' });
    expect(view({ ...stored(), risk: { ...stored().risk, third: 'wild' } }).risk).toEqual({ word: 'Not known yet', usualMove: 'Usually moves 1.8 percent in a day' });
  });
  // the screens' contract, section 3, written in December 2026: "Answer by Tue Jan 12", "Next report Thu Feb 18", "Next check Wed Dec 30"
  it('the line under the test: "Answer by", else "Next report", else "Next check", as the contract writes them', () => {
    const a = (answerBy) => view({ ...stored(), answerBy }).answerBy;
    expect(a({ kind: 'test', date: '2026-12-29' })).toBe('Answer by Tue Dec 29');
    expect(a({ kind: 'test', date: '2027-01-12' })).toBe('Answer by Tue Jan 12');
    expect(a({ kind: 'report', date: '2027-02-18' })).toBe('Next report Thu Feb 18');
    expect(a({ kind: 'check', date: '2026-12-30' })).toBe('Next check Wed Dec 30');
    // a day far enough away carries its year
    expect(a({ kind: 'test', date: '2027-09-14' })).toBe('Answer by Tue Sep 14, 2027');
    expect(a(null)).toBeNull();
    expect(a({ kind: 'test', date: 'soon' })).toBeNull();
    expect(a({ kind: 'other', date: '2026-12-30' })).toBeNull();
  });
  it('a next report or a next check is said only while it is today or ahead; a test\'s own date stays', () => {
    const at = (answerBy, todayEt, more = {}) => rowViewOf({ ...stored(), answerBy, ...more }, { todayEt }).answerBy;
    // the report: said until its day, then the next check takes its place while that is ahead
    const report = { kind: 'report', date: '2026-12-28' };
    expect(at(report, '2026-12-28')).toBe('Next report Mon Dec 28');
    expect(at(report, '2026-12-29')).toBe('Next check Wed Dec 30');
    expect(at(report, '2026-12-31')).toBeNull();
    // the check: said until its day
    const check = { kind: 'check', date: '2026-12-30' };
    expect(at(check, '2026-12-30')).toBe('Next check Wed Dec 30');
    expect(at(check, '2026-12-31')).toBeNull();
    // the day said is the row's next check (or the one handed in), not a copy inside the line's own block
    expect(rowViewOf({ ...stored(), answerBy: check }, { todayEt: '2027-02-10', check: '2027-02-17' }).answerBy).toBe('Next check Wed Feb 17');
    expect(at(check, TODAY, { nextCheck: null })).toBeNull();
    // the test's date is the plan's own: it is said as written, also once it has passed
    expect(at({ kind: 'test', date: '2026-12-29' }, '2027-01-05')).toBe('Answer by Tue Dec 29');
  });
  it('no liquidity, no night, no count behind the level and no reason reaches the view', () => {
    const text = JSON.stringify(view());
    for (const word of ['liquidity', 'deep', 'night', '2026-12-22', 'within90', 'dated', 'reasons', 'premise', 'rank', 'swing', '498', 'version']) expect(text, word).not.toContain(word);
  });
});

describe('a row to choose from', () => {
  const row = stored();
  const choose = (nowMs = NOW_MS, todayEt = TODAY) => chooseRowOf({ sessionId: 's-1', row, nowMs, todayEt });
  it('kind `choose`, the session\'s id, the day it leaves (seven days after it finished), new for its first day', () => {
    expect(choose()).toMatchObject({ kind: 'choose', lead: 'research', sessionId: 's-1', symbol: 'ETN', leaves: 'Dec 30', isNew: true, ended: null });
    expect(Object.hasOwn(choose(), 'planId')).toBe(false);
    expect(Object.hasOwn(choose(), 'health')).toBe(false);
    expect(rowLeavesMsOf(row)).toBe(NOW_MS + ROW_KEEP_MS);
  });
  it('new until a day has passed', () => {
    expect(choose(NOW_MS + ROW_NEW_MS - 1).isNew).toBe(true);
    expect(choose(NOW_MS + ROW_NEW_MS).isNew).toBe(false);
  });
  it('the leaving day is the Eastern day, across a new year', () => {
    const late = planRowOf({ form: formOf(), findings, urls, night: NIGHT, nowIso: '2026-12-27T03:30:00.000Z' }); // 10:30 PM Eastern, Dec 26
    // seven days on is 10:30 PM Eastern on Jan 2: the 3rd in London
    expect(chooseRowOf({ sessionId: 's-1', row: late, nowMs: Date.parse(late.at), todayEt: '2026-12-26' }).leaves).toBe('Jan 2');
  });
});

describe('a followed plan\'s row', () => {
  const plan = (over = {}) => ({
    planId: 's-1', rev: 3, status: 'following', ended: null, choice: { symbol: 'ETN', name: 'Eaton' },
    health: { state: 'not_checked', at: null, reason: null },
    story: [{ at: '2026-12-21T15:00:00.000Z', day: '2026-12-21', code: 'started', text: 'You started following Eaton (ETN). Its next check is Wednesday, December 30.' }],
    ...over,
  });
  const followed = (p = plan(), row = stored(), nowMs = NOW_MS) => followedRowOf({ plan: p, row, nowMs, todayEt: TODAY });
  it('kind `followed`, the plan\'s id and revision, its health and its newest story line', () => {
    expect(followed()).toMatchObject({
      kind: 'followed', lead: 'research', planId: 's-1', rev: 3, symbol: 'ETN', leaves: null, ended: null,
      health: { state: 'not_checked', words: 'Not checked yet' },
      lastLine: { day: 'Dec 21', text: 'You started following Eaton (ETN). Its next check is Wednesday, December 30.' },
    });
    expect(Object.hasOwn(followed(), 'sessionId')).toBe(false);
  });
  it('the same evidence, span, risk, idea and direction as it had before it was followed', () => {
    const before = chooseRowOf({ sessionId: 's-1', row: stored(), nowMs: NOW_MS, todayEt: TODAY });
    const after = followed();
    for (const k of ['evidence', 'span', 'risk', 'idea', 'direction', 'test', 'answerBy', 'symbol', 'name']) expect(after[k], k).toEqual(before[k]);
  });
  it('also after seven days: the stored row is read however old it is', () => {
    const later = followed(plan(), stored(), NOW_MS + 40 * 86_400_000);
    expect(later.evidence).toEqual({ level: 'well', words: 'Well supported', counts: '5 sources, 2 from the last 30 days, 1 peer' });
    expect(later.isNew).toBe(false);
  });
  it('new for a day after its form finished, followed or not', () => {
    expect(followed().isNew).toBe(true);
    expect(followed(plan(), stored(), NOW_MS + ROW_NEW_MS - 1).isNew).toBe(true);
    expect(followed(plan(), stored(), NOW_MS + ROW_NEW_MS).isNew).toBe(false);
  });
  // The stored row is written once, so the next check it holds is the day the form set. A followed plan keeps its own,
  // which moves as the plan is checked: that one is said, and a day that has passed is not said as "next".
  it('the next check a followed row names is its plan\'s own, never a day already gone', () => {
    const at = (p, todayEt) => followedRowOf({ plan: p, row: stored(), nowMs: Date.parse(`${todayEt}T15:00:00.000Z`), todayEt });
    const moved = plan({ nextCheck: { date: '2027-02-17', rule: 'review' } });
    const SPAN = { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: 'Companies usually report every three months.' };
    expect(at(moved, '2027-02-10')).toMatchObject({ answerBy: 'Next check Wed Feb 17', checkLine: 'Next check Wed Feb 17', checkDay: '2027-02-17', span: SPAN });
    // the plan's check has passed and no check has moved it yet: no "next" is said
    const stale = plan({ nextCheck: { date: '2026-12-30' } });
    expect(at(stale, '2026-12-30')).toMatchObject({ answerBy: 'Next check Wed Dec 30', checkLine: 'Next check Wed Dec 30' });
    expect(at(stale, '2027-02-10')).toMatchObject({ answerBy: null, checkLine: null, checkDay: null, span: SPAN });
    // a plan with no check of its own: the stored row's, by the same rule
    expect(at(plan(), '2026-12-24')).toMatchObject({ answerBy: 'Next check Wed Dec 30', checkLine: 'Next check Wed Dec 30' });
    expect(at(plan({ nextCheck: { date: 'soon' } }), '2026-12-24')).toMatchObject({ answerBy: 'Next check Wed Dec 30', checkLine: 'Next check Wed Dec 30' });
    expect(at(plan(), '2027-02-10')).toMatchObject({ answerBy: null, checkLine: null });
  });
  // Beta task 3.3 (the update panel): the row's "last check" state is the panel's own rule, handed in by the route. The
  // row holds none of the rule: it calls what it is handed with the plan and the day of the read, and adds the answer.
  it('the "last check" state: what the handed rule answers for the plan and the day of the read; with no rule handed, no such field', () => {
    const seen = [];
    const checkOf = (p, o) => { seen.push([p, o]); return { code: 'quiet', day: '2026-12-22', words: 'Dec 22', next: null, on: true }; };
    const checked = plan({ lastCheck: { night: '2026-12-22', result: 'quiet' } });
    const row = followedRowOf({ plan: checked, row: stored(), nowMs: NOW_MS, todayEt: TODAY, checkOf });
    expect(row.check).toEqual({ code: 'quiet', day: '2026-12-22', words: 'Dec 22', next: null, on: true });
    expect(seen).toEqual([[checked, { todayEt: TODAY }]]);
    // every other field is as it is with no rule handed, and then there is no such field at all
    expect({ ...row, check: undefined }).toEqual({ ...followed(checked), check: undefined });
    expect(Object.hasOwn(followed(checked), 'check')).toBe(false);
    for (const notOne of [null, undefined, {}, 'quiet', true]) {
      expect(Object.hasOwn(followedRowOf({ plan: checked, row: stored(), nowMs: NOW_MS, todayEt: TODAY, checkOf: notOne }), 'check'), String(notOne)).toBe(false);
    }
  });
  it('the health\'s word by its state; a state this build does not know is no health', () => {
    expect(PLAN_HEALTH_STATES).toEqual(['not_checked', 'holding', 'strained', 'broken']);
    expect(Object.keys(ROW.health)).toEqual([...PLAN_HEALTH_STATES]);
    for (const state of PLAN_HEALTH_STATES) expect(followed(plan({ health: { state } })).health).toEqual({ state, words: ROW.health[state] });
    expect(followed(plan({ health: { state: 'toString' } })).health).toBeNull();
    expect(followed(plan({ health: null })).health).toBeNull();
  });
  it('the newest story line is the last one; a plan with no story has none', () => {
    const two = plan({ story: [...plan().story, { at: '2026-12-22T15:00:00.000Z', day: '2026-12-22', code: 'stopped', text: 'You stopped following Eaton (ETN). Its research stays here to read.' }] });
    expect(followed(two).lastLine).toEqual({ day: 'Dec 22', text: 'You stopped following Eaton (ETN). Its research stays here to read.' });
    expect(followed(plan({ story: [] })).lastLine).toBeNull();
  });
  it('an ended plan: when it ended, in words, and the day it leaves (seven days after it ended)', () => {
    const ended = plan({ status: 'ended', ended: { at: '2026-12-22T16:00:00.000Z', by: 'player', reason: null } });
    expect(followed(ended)).toMatchObject({ ended: 'You stopped following it on Dec 22', leaves: 'Dec 29' });
    expect(planLeavesMsOf(ended)).toBe(Date.parse('2026-12-22T16:00:00.000Z') + ROW_KEEP_MS);
    expect(planLeavesMsOf(plan())).toBeNull();
    expect(followed(plan({ status: 'ended', ended: { at: '2026-12-22T16:00:00.000Z', by: 'code' } })).ended).toBe('It ended on Dec 22');
  });
  it('a plan its own price test ended: the day of the close that ended it, not the next morning\'s the check ran on; a day that is none is not said', () => {
    const by = (over) => followed(plan({ status: 'ended', ended: { at: '2026-12-22T12:30:00.000Z', by: 'code', reason: 'wrong_if_price', ...over } }));
    expect(by({ day: '2026-12-21' }).ended).toBe('It ended on Dec 21');
    // the row leaves seven days after it was ended, as before
    expect([by({ day: '2026-12-21' }).leaves, by({}).leaves]).toEqual(['Dec 29', 'Dec 29']);
    for (const day of [undefined, null, '', 'Monday', 20261221]) expect(by({ day }).ended, String(day)).toBe('It ended on Dec 22');
    // a plan still followed has no such day, whatever it holds
    expect(followed(plan({ status: 'following', ended: { day: '2026-12-21' } })).ended).toBeNull();
  });
  // An ended plan shows no time span at all: its own line says when it ended (the build page of 30 Dec 2026, item 6).
  it('an ended plan is checked no more and has no time span: its row names no next check, and the line under its test keeps its test\'s date and its own report', () => {
    const over = { status: 'ended', ended: { at: '2026-12-22T16:00:00.000Z', by: 'player', reason: null }, nextCheck: { date: '2026-12-30' } };
    expect(followed(plan(over))).toMatchObject({ answerBy: null, checkLine: null, checkDay: null, span: null, ended: 'You stopped following it on Dec 22' });
    // the same plan while it is followed names its check and says how long to follow it
    expect(followed(plan({ nextCheck: { date: '2026-12-30' } }))).toMatchObject({ answerBy: 'Next check Wed Dec 30', checkLine: 'Next check Wed Dec 30', span: { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.' } });
    // an ended plan with no check of its own: the stored row's is not said either
    expect(followed(plan({ ...over, nextCheck: undefined }))).toMatchObject({ answerBy: null, checkLine: null, span: null });
    // a test with its own date, and the company's own report: facts of the plan, which stay in the line under the test
    const dated = stored({ fields: fieldsWith({ wrongIf: { state: 'filled', text: 'A test.', check: 'date', value: { date: '2027-01-19' } } }) });
    expect(followed(plan(over), dated)).toMatchObject({ answerBy: 'Answer by Tue Jan 19', span: null });
    const reported = stored({ choice: { symbol: 'ETN', name: 'Eaton' }, fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsRead: 'ok', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-12' }] } }) });
    expect(followed(plan(over), reported)).toMatchObject({ answerBy: 'Next report Tue Jan 12', span: null });
    // however it ended, and whether its end day has passed or not: no span, so never the passed line
    for (const ended of [{ at: '2026-12-22T16:00:00.000Z', by: 'player' }, { at: '2026-12-22T16:00:00.000Z', by: 'code', reason: 'wrong_if_price', day: '2026-12-21' }]) {
      for (const todayEt of [TODAY, '2027-01-19', '2027-01-20', '2027-06-01']) {
        const row = followedRowOf({ plan: plan({ ...over, ended }), row: dated, nowMs: NOW_MS, todayEt });
        expect(row.span, `${ended.by} ${todayEt}`).toBeNull();
        expect(JSON.stringify(row), `${ended.by} ${todayEt}`).not.toMatch(/planned time|Follow until|keep following/);
      }
    }
  });
  it('the day it ended and the day it leaves are Eastern days: 10:30 at night is not yet the next day', () => {
    // 10:30 PM Eastern on Dec 22 is the 23rd in London; seven days on is 10:30 PM Eastern on the 29th, the 30th in London
    const late = plan({ status: 'ended', ended: { at: '2026-12-23T03:30:00.000Z', by: 'player', reason: null } });
    expect(followed(late)).toMatchObject({ ended: 'You stopped following it on Dec 22', leaves: 'Dec 29' });
    expect(followed(plan({ status: 'ended', ended: { at: '2026-12-23T03:30:00.000Z', by: 'code' } }))).toMatchObject({ ended: 'It ended on Dec 22', leaves: 'Dec 29' });
  });
  it('a plan followed before rows were stored: the stock, health and story only; its risk reads "Not known yet"', () => {
    const old = followed(plan(), null);
    expect(old).toMatchObject({
      kind: 'followed', planId: 's-1', rev: 3, lead: 'research', symbol: 'ETN', name: 'Eaton', idea: null, direction: null, evidence: null, span: null,
      risk: { word: 'Not known yet', usualMove: null }, test: null, answerBy: null, archetype: null, isNew: false,
      health: { state: 'not_checked', words: 'Not checked yet' },
    });
    // the plan thread's go of 30 Dec 2026, ruling 4: it says no time span, and does say its next check, the plan's own
    expect([old.span, old.checkLine, old.checkDay]).toEqual([null, null, null]);
    const at = (p, todayEt) => followedRowOf({ plan: p, row: null, nowMs: NOW_MS, todayEt });
    const checked = plan({ nextCheck: { date: '2027-01-05', rule: 'review' } });
    expect(at(checked, TODAY)).toMatchObject({ span: null, answerBy: null, checkDay: '2027-01-05', checkLine: 'Next check Tue Jan 5' });
    expect(at(checked, '2027-01-05')).toMatchObject({ span: null, checkLine: 'Next check Tue Jan 5' });
    // once that day has passed, nothing; and an ended one names none
    expect(at(checked, '2027-01-06')).toMatchObject({ span: null, checkLine: null, checkDay: null });
    expect(at(plan({ nextCheck: { date: '2027-01-05' }, status: 'ended', ended: { at: '2026-12-22T16:00:00.000Z', by: 'player' } }), TODAY)).toMatchObject({ span: null, checkLine: null, checkDay: null });
    // the same fields as a row with a stored row has, in the same order: the screen reads one shape
    expect(Object.keys(old)).toEqual(Object.keys(followed()));
  });
});

describe('the row\'s words (lines.js ROW)', () => {
  const every = () => [
    ...Object.values(ROW.evidence), ...Object.values(ROW.span), ...Object.values(ROW.risk), ROW.riskNotKnown, ...Object.values(ROW.health),
    ROW.countsLineOf({ sources: 4, within30: 2, peers: 1 }), ROW.spanNoneLineOf({ nextCheck: 'Dec 30' }), ROW.spanNoneLineOf({ nextCheck: null }),
    ROW.usualMoveLineOf({ percent: '1.8' }), ROW.answerByLineOf({ day: 'Tue Jan 12' }), ROW.nextReportLineOf({ day: 'Thu Feb 18' }), ROW.nextCheckLineOf({ day: 'Wed Dec 30' }),
    ROW.stoppedLineOf({ day: 'Dec 22' }), ROW.endedLineOf({ day: 'Dec 22' }),
    ...Object.values(ROW.followLineOf).map((line) => line({ day: 'Mar 4' })), ...Object.values(ROW.followWhy).filter((line) => line !== null),
    ROW.followPassedLineOf({ day: 'Mar 4', followed: true }), ROW.followPassedLineOf({ day: 'Mar 4', followed: false }),
  ];
  it('the founder\'s words, word for word (22 Dec 2026, section 5)', () => {
    expect(ROW.countsLineOf({ sources: 4, within30: 2, peers: 1 })).toBe('4 sources, 2 from the last 30 days, 1 peer');
    expect(ROW.spanNoneLineOf({ nextCheck: 'Dec 30' })).toBe('No end date yet. The next check is Dec 30.');
    expect(ROW.riskNotKnown).toBe('Not known yet');
    expect(ROW.health.not_checked).toBe('Not checked yet');
    expect(ROW.answerByLineOf({ day: 'Tue Jan 12' })).toBe('Answer by Tue Jan 12');
    expect(ROW.nextReportLineOf({ day: 'Thu Feb 18' })).toBe('Next report Thu Feb 18');
    expect(ROW.nextCheckLineOf({ day: 'Wed Dec 30' })).toBe('Next check Wed Dec 30');
  });
  // The build page of 30 Dec 2026, section 4: "The founder approved these eight lines as written on December 30, 2026,
  // 1:04 PM CT. Use them letter for letter." Its first table, cell by cell.
  it('how long to follow a plan: the founder\'s lines, letter for letter (30 Dec 2026, section 4)', () => {
    expect(ROW.followLineOf.wrong_if_date({ day: 'Jan 12' })).toBe('Follow until Jan 12, when its test ends.');
    expect(ROW.followLineOf.next_report({ day: 'Mar 4' })).toBe('Follow until its next report, expected Mar 4.');
    expect(ROW.followLineOf.three_months({ day: 'Mar 29' })).toBe('Follow until its next report, or Mar 29 at the latest.');
    expect(ROW.followPassedLineOf({ day: 'Mar 4', followed: true })).toBe('Its planned time ended Mar 4. You can keep following it or stop.');
    // "On a plan to choose from, only the first sentence of that line stands."
    expect(ROW.followPassedLineOf({ day: 'Mar 4', followed: false })).toBe('Its planned time ended Mar 4.');
    // "Added on the page only": a test's day has nothing
    expect(ROW.followWhy).toEqual({ wrong_if_date: null, next_report: 'That is when new numbers come out.', three_months: 'Companies usually report every three months.' });
    // a line for each place an end can come from, and no other
    expect(Object.keys(ROW.followLineOf)).toEqual([...SPAN_FROMS]);
    expect(Object.keys(ROW.followWhy)).toEqual([...SPAN_FROMS]);
    // the words no row says any more stay in the code, uncalled (the go of 30 Dec 2026, ruling 3)
    expect(ROW.span).toEqual({ short: 'About two weeks', medium: 'Up to three months', longer: 'More than three months' });
    expect(ROW.spanNoneLineOf({ nextCheck: null })).toBe('No end date yet.');
  });
  // The contract writes next January with no year in December ("Answer by Tue Jan 12"; "Next report Thu Feb 18").
  it('dates are month first; the year is left out for the twelve months around the read (five back, six ahead) and written outside them', () => {
    expect([YEARLESS_MONTHS_BACK, YEARLESS_MONTHS_AHEAD]).toEqual([5, 6]);
    // twelve months in all: a month and a date with no year name one day only
    expect(YEARLESS_MONTHS_BACK + YEARLESS_MONTHS_AHEAD + 1).toBe(12);
    const READ = '2026-12-23';
    expect(ROW.dayOf('2026-12-30', READ)).toBe('Dec 30');
    expect(ROW.dayOf('2027-01-02', READ)).toBe('Jan 2');
    expect(ROW.weekdayOf('2026-12-30', READ)).toBe('Wed Dec 30');
    expect(ROW.weekdayOf('2027-01-12', READ)).toBe('Tue Jan 12');
    expect(ROW.weekdayOf('2027-02-18', READ)).toBe('Thu Feb 18');
    // ahead: June of next year is the sixth month, July the seventh
    expect(ROW.dayOf('2027-06-30', READ)).toBe('Jun 30');
    expect(ROW.dayOf('2027-07-01', READ)).toBe('Jul 1, 2027');
    expect(ROW.dayOf('2027-12-30', READ)).toBe('Dec 30, 2027');
    // back: July is the fifth month back, June the sixth
    expect(ROW.dayOf('2026-07-01', READ)).toBe('Jul 1');
    expect(ROW.dayOf('2026-06-30', READ)).toBe('Jun 30, 2026');
    expect(ROW.dayOf('2025-12-30', READ)).toBe('Dec 30, 2025');
    // it counts months, not the year's number: January read from the January before is a year away
    expect(ROW.dayOf('2027-01-05', '2026-01-20')).toBe('Jan 5, 2027');
    expect(ROW.dayOf('2026-12-29', '2027-01-03')).toBe('Dec 29');
    // a read with no day of its own always writes the year
    for (const none of [undefined, null, '', '2026-12', 'today']) expect(ROW.dayOf('2026-12-30', none), String(none)).toBe('Dec 30, 2026');
    for (const bad of ['2026-02-30', 'Dec 30', '', null, undefined, 20261230]) {
      expect(ROW.dayOf(bad, READ)).toBeNull();
      expect(ROW.weekdayOf(bad, READ)).toBeNull();
    }
  });
  it('no word calls the level a score, a probability or odds; none says "your form", "investigation" or "research steps"; none has a percent sign or a cost', () => {
    for (const word of every()) {
      expect(typeof word === 'string' && word.length > 2, word).toBe(true);
      expect(wordsFailOf(word), word).toBeNull();
      expect(word).not.toMatch(/\bscore\b|\bprobabilit|\bodds\b|\bconfiden|\btier\b|%|\$|\bcents?\b/i);
      expect(word).not.toMatch(/your form|investigation|research steps/i);
      expect(word).not.toMatch(/\btoday\b|\btomorrow\b|\byesterday\b/i);
      expect(word).not.toMatch(/\s{2}|^\s|\s$/);
    }
  });
  it('the object is frozen: a word is changed in the file, never at a read', () => {
    expect(Object.isFrozen(ROW)).toBe(true);
    for (const k of ['evidence', 'span', 'risk', 'health', 'followLineOf', 'followWhy']) expect(Object.isFrozen(ROW[k]), k).toBe(true);
  });
});
