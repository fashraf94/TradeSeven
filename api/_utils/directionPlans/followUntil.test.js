// api/_utils/directionPlans/followUntil.test.js
//
// THE "FOLLOW UNTIL" DAY A PLAN KEEPS FROM ITS FOLLOW (the plan thread's page of 31 Dec 2026, part 2, and its ruling 5):
//   - a stored end and its source stand as stored; a row with no end, or with one that cannot be read, is three months from
//     the row's own day, with that source; no row gives null, and nothing is made up for it;
//   - THE PAIR IS THE SCREEN'S. For every row of the table, the line the board draws for the row (row.js rowViewOf, through
//     its own reader, which it keeps to itself) is the line of the pair read here. A change to one reader and not to the
//     other turns that row red;
//   - it never throws, and it changes nothing it is handed.
//
// The row is made by the board's own builder (planRowOf) from a finished form, then its `span` is set by hand: what the
// store can hold there is the subject. The ticker is one the repository's tests already use; every sentence is made up.

import { describe, it, expect } from 'vitest';
import { followUntilOf } from './followUntil.js';
import { PLAN_ROW_SCHEMA, SPAN_FROMS, isPlanRow, monthsAfter, planRowOf, rowViewOf } from './row.js';
import { ROW } from './lines.js';

const NOW = '2026-12-23T15:00:00.000Z'; // 10:00 AM Eastern, a Wednesday
const DAY = '2026-12-23';
const LATEST = '2027-03-23'; // three months from the row's own day
const FORM = {
  state: 'complete',
  input: { read: 'sentence', text: 'Data centers are running short of power.' },
  premise: { state: 'shown', findingId: 'f1' },
  choice: { symbol: 'ETN', name: 'Eaton', by: 'agent', fromContext: false },
  candidates: [{ symbol: 'ETN', name: 'Eaton', sells: 'Eaton sells switchgear to the firms that build data centers.', findingId: 'f2', linkFindingId: 'f3' }],
  fields: {
    question: { state: 'filled', text: 'Will orders for switchgear keep rising?', findingIds: [] },
    fact: { state: 'filled', findingId: 'f4' },
    wrongIf: { state: 'filled', text: 'Orders for switchgear fall below 20 billion dollars.', check: 'figure', value: { figure: '20' }, findingIds: ['f5'] },
    peers: { state: 'filled', items: [] },
    nextCheck: { state: 'filled', date: '2026-12-30', earningsWithin15: [], earningsRead: 'ok' },
  },
};
const findings = [1, 2, 3, 4, 5].map((n) => ({ findingId: `f${n}`, fact: `Fact ${n}.`, source: { recordKind: 'retrieval', url: `https://site${n}.example.com/story` }, asOf: null }));
const BASE = planRowOf({ form: FORM, findings, urls: new Map(), nowIso: NOW });
/** The stored row with `span` as given; `span` undefined: a row with no such field at all (one stored before every plan had an end). */
const rowWith = (span, over = {}) => {
  const { span: _made, ...rest } = BASE;
  return { ...rest, ...(span === undefined ? {} : { span }), ...over };
};

/** [what the row holds, its span, the pair kept] */
const TABLE = [
  ['the test\'s own day', { end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' }, { day: '2027-01-12', from: 'wrong_if_date' }],
  ['the next report', { end: '2027-02-04', from: 'next_report', days: 43, group: 'medium' }, { day: '2027-02-04', from: 'next_report' }],
  ['a report more than three months off', { end: '2027-04-21', from: 'next_report', days: 119, group: 'longer' }, { day: '2027-04-21', from: 'next_report' }],
  ['three months, as stored', { end: LATEST, from: 'three_months', days: 90, group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['the archetype\'s short group (no row of this build has it)', { end: '2027-01-06', from: 'wrong_if_date', days: 14, group: 'short' }, { day: '2027-01-06', from: 'wrong_if_date' }],
  ['an end that has passed by now: it stands as stored', { end: '2026-12-24', from: 'next_report', days: 1, group: 'medium' }, { day: '2026-12-24', from: 'next_report' }],
  // a row with no end keeps what the screen shows today (ruling 5)
  ['no span at all (a row stored before every plan had an end)', undefined, { day: LATEST, from: 'three_months' }],
  ['a span that is null', null, { day: LATEST, from: 'three_months' }],
  ['a span with no end', { from: 'next_report', days: 43, group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['an end that is null', { end: null, from: 'next_report', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['an end that is on no calendar', { end: '2027-02-30', from: 'next_report', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['an end that is no day', { end: 'soon', from: 'wrong_if_date', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['an end that is a number', { end: 20270204, from: 'next_report', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['a source that is none of the three', { end: '2027-02-04', from: 'a_guess', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['no source', { end: '2027-02-04', group: 'medium' }, { day: LATEST, from: 'three_months' }],
  ['the old shape of a span (a group and no end)', { group: 'medium', days: 60 }, { day: LATEST, from: 'three_months' }],
  ['a span that is a list', ['2027-02-04', 'next_report'], { day: LATEST, from: 'three_months' }],
];

describe('the pair a plan keeps: the row\'s end and where it comes from', () => {
  it('the base row is a stored row, made by the board\'s own builder, and three months from its day is 23 Mar 2027', () => {
    expect([isPlanRow(BASE), BASE.schema, BASE.day, monthsAfter(DAY, 3)]).toEqual([true, PLAN_ROW_SCHEMA, DAY, LATEST]);
    expect(SPAN_FROMS).toEqual(['wrong_if_date', 'next_report', 'three_months']);
  });
  it.each(TABLE)('%s', (_what, span, pair) => {
    expect(followUntilOf(rowWith(span))).toEqual(pair);
  });
  it('three months is counted from the ROW\'s own day, to the month\'s last day where it has no such date', () => {
    expect(followUntilOf(rowWith(undefined, { day: '2026-11-30', at: '2026-11-30T15:00:00.000Z' }))).toEqual({ day: '2027-02-28', from: 'three_months' });
    expect(followUntilOf(rowWith(null, { day: '2027-01-31', at: '2027-01-31T15:00:00.000Z' }))).toEqual({ day: '2027-04-30', from: 'three_months' });
    // the row's day is the Eastern date and its `at` a UTC time: a form finished in the US evening has an `at` dated the
    // next day. The three months are counted from the DAY, never from the date of `at` (the review of 31 Dec 2026, R3-2)
    expect(followUntilOf(rowWith(undefined, { day: '2027-01-31', at: '2027-02-01T01:00:00.000Z' }))).toEqual({ day: '2027-04-30', from: 'three_months' });
    expect(monthsAfter('2027-02-01', 3)).toBe('2027-05-01');
  });
});

describe('the pair is the screen\'s: the line the board draws is the line of the pair read here', () => {
  // read on the day the form finished, and on the last day before the earliest end of the table passes
  it.each(TABLE.flatMap(([what, span, pair]) => [DAY, '2026-12-24'].map((todayEt) => [what, todayEt, span, pair])))('%s, read on %s', (_what, todayEt, span) => {
    const row = rowWith(span);
    const kept = followUntilOf(row);
    for (const followed of [false, true]) {
      const drawn = rowViewOf(row, { todayEt, followed }).span;
      expect(drawn.words).toBe(ROW.followLineOf[kept.from]({ day: ROW.dayOf(kept.day, todayEt) }));
      expect(drawn.why).toBe(ROW.followWhy[kept.from]);
    }
  });
  it('and once the day kept has passed, the board says THAT day ended', () => {
    for (const [, span] of TABLE) {
      const row = rowWith(span);
      const kept = followUntilOf(row);
      const dayAfter = new Date(Date.parse(`${kept.day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
      expect(rowViewOf(row, { todayEt: dayAfter, followed: true }).span.words).toBe(ROW.followPassedLineOf({ day: ROW.dayOf(kept.day, dayAfter), followed: true }));
    }
  });
  it('the rows of the table get more than one line: the comparison is not empty', () => {
    const lines = new Set(TABLE.map(([, span]) => rowViewOf(rowWith(span), { todayEt: DAY }).span.words));
    expect([...lines].sort()).toEqual([
      'Follow until Jan 12, when its test ends.',
      'Follow until Jan 6, when its test ends.',
      'Follow until its next report, expected Apr 21.',
      'Follow until its next report, expected Dec 24.',
      'Follow until its next report, expected Feb 4.',
      'Follow until its next report, or Mar 23 at the latest.',
    ]);
  });
});

describe('no row: null, and nothing is made up', () => {
  it.each([
    ['no row (a form finished before rows were stored)', undefined],
    ['null', null],
    ['a word', 'row'],
    ['a list', [BASE]],
    ['a row of another schema', { ...BASE, schema: 'plan-row/v0' }],
    ['a row with no day', { ...BASE, day: null }],
    ['a row whose day is no day', { ...BASE, day: 'today' }],
    ['a row with no stock', { ...BASE, symbol: '' }],
    ['a row with no time', { ...BASE, at: null }],
    ['an empty record', {}],
  ])('%s', (_what, row) => {
    expect(followUntilOf(row)).toBeNull();
  });
  it('it never throws: a row that throws when it is read gives null', () => {
    const thrower = new Proxy({}, { get() { throw new Error('test: the row cannot be read'); } });
    expect(() => followUntilOf(thrower)).not.toThrow();
    expect(followUntilOf(thrower)).toBeNull();
    const spanThrows = { ...rowWith(undefined), get span() { throw new Error('test: the span cannot be read'); } };
    expect(followUntilOf(spanThrows)).toBeNull();
  });
  it('it changes nothing it is handed, and hands back a record of its own', () => {
    const row = rowWith({ end: '2027-02-04', from: 'next_report', days: 43, group: 'medium' });
    const before = JSON.stringify(row);
    const kept = followUntilOf(Object.freeze({ ...row, span: Object.freeze(row.span) }));
    expect(JSON.stringify(row)).toBe(before);
    expect(Object.keys(kept)).toEqual(['day', 'from']);
    expect(kept).not.toBe(row.span);
  });
});
