// api/_utils/planPicture/plan.test.js
//
// Pilot build S3 — THE PLAN'S MARKS: only what the plan or the finished form stores, and the wrong-if's price level only
// while no stored split separates the day it was set from the picture's night.

import { describe, it, expect } from 'vitest';
import { S, dateWrongIf, formOf, historyFrom, planOn, priceWrongIf, sessionOn } from './__fixtures__/worlds.js';
import { priceLevelOf } from '../sharedResearch/formSchedule.js';
import { levelSetOn, marksOf, marksSourceOf } from './plan.js';
import { WHY } from './model.js';

const withSplits = (...dates) => historyFrom('AAPL', [], dates.map((date) => ({ date, ratio: 2, split: '2.000000/1.000000' })));
const marks = (fields, { history = withSplits(), night = S, plan = {} } = {}) => marksOf(marksSourceOf({ plan: { ...planOn('AAPL', { fields }), ...plan } }), { history, night });

describe('the wrong-if\'s price level', () => {
  it('as the plan stores it, with the day it was set and which way it is wrong', () => {
    // the fixture's numbers are the form's own rule: 100.40 less 8%
    expect(priceLevelOf({ close: 100.4, percent: 8, direction: 'falls' })).toBe(92.37);
    expect(marks({ wrongIf: priceWrongIf() }).wrongIf).toEqual({ level: 92.37, text: '$92.37', direction: 'falls', setOn: '2026-12-11', why: null });
    expect(marks({ wrongIf: priceWrongIf({ level: 108.43, direction: 'rises' }) }).wrongIf).toMatchObject({ level: 108.43, direction: 'rises' });
    expect(marks({ wrongIf: priceWrongIf({ direction: 'sideways' }) }).wrongIf.direction).toBeNull();
  });
  it.each([
    ['the day after it was set', '2026-12-14', true], ['the night itself', S, true], ['the day it was set: the close is already after it', '2026-12-11', false],
    ['before it was set', '2026-12-10', false], ['after the night', '2026-12-22', true], ['a Saturday between the two', '2026-12-12', true],
  ])('a stored split on %s', (_what, date, withheld) => {
    const { wrongIf } = marks({ wrongIf: priceWrongIf() }, { history: withSplits(date) });
    expect(wrongIf).toEqual(withheld ? { level: null, text: null, direction: null, setOn: null, why: WHY.splitSince } : { level: 92.37, text: '$92.37', direction: 'falls', setOn: '2026-12-11', why: null });
  });
  it('a level set after the picture\'s night: a split between the two, or after both, withholds it too', () => {
    const later = priceWrongIf({ closeDate: '2026-12-23' });
    expect(marks({ wrongIf: later }).wrongIf.level).toBe(92.37);
    expect(marks({ wrongIf: later }, { history: withSplits('2026-12-22') }).wrongIf.why).toBe(WHY.splitSince);
    expect(marks({ wrongIf: later }, { history: withSplits('2026-12-24') }).wrongIf.why).toBe(WHY.splitSince);
    // on the night itself, and before: the candles and the level are both after it
    expect(marks({ wrongIf: later }, { history: withSplits(S, '2026-12-11') }).wrongIf.why).toBeNull();
  });
  it('no price: by name, never a number', () => {
    expect(marks({ wrongIf: dateWrongIf() }).wrongIf).toEqual({ level: null, text: null, direction: null, setOn: null, why: WHY.notAPrice });
    expect(marks({ wrongIf: { ...priceWrongIf(), state: 'not_verified' } }).wrongIf.why).toBe(WHY.notStored);
    expect(marks({ wrongIf: priceWrongIf({ level: null }) }).wrongIf.why).toBe(WHY.notStored);
    expect(marks({ wrongIf: priceWrongIf({ closeDate: null }) }).wrongIf.why).toBe(WHY.notStored);
    expect(marks({ wrongIf: { state: 'filled', check: 'price', value: null } }).wrongIf.why).toBe(WHY.notStored);
  });
  it('the day it was set, for the reader: only a price\'s', () => {
    const on = (fields) => levelSetOn(marksSourceOf({ plan: planOn('AAPL', { fields }) }), S);
    expect([on({ wrongIf: priceWrongIf() }), on({ wrongIf: dateWrongIf() }), on({}), on({ wrongIf: priceWrongIf({ closeDate: null }) })]).toEqual(['2026-12-11', null, null, null]);
  });
  it('a damaged day is no day: the level is not shown, and no year is read for it', () => {
    for (const closeDate of ['2026-99-99', '2026-02-31', '2026-00-10', '9999-12-31', '2028-01-03', 20261211, '2026-12-11T21:00:00Z']) {
      const from = marksSourceOf({ plan: planOn('AAPL', { fields: { wrongIf: priceWrongIf({ closeDate }) } }) });
      expect([closeDate, levelSetOn(from, S), marksOf(from, { history: withSplits(), night: S }).wrongIf.why]).toEqual([closeDate, null, WHY.notStored]);
    }
    expect(levelSetOn(marksSourceOf({ plan: planOn('AAPL', { fields: { wrongIf: priceWrongIf({ closeDate: '2027-01-04' }) } }) }), S)).toBe('2027-01-04');
  });
});

describe('the dates', () => {
  it('the wrong-if\'s, when its test is a date', () => {
    expect(marks({ wrongIf: dateWrongIf('2027-01-15') }).wrongIfDate).toEqual({ date: '2027-01-15', why: null });
    expect(marks({ wrongIf: priceWrongIf() }).wrongIfDate).toEqual({ date: null, why: WHY.notADate });
    expect(marks({ wrongIf: dateWrongIf('soon') }).wrongIfDate).toEqual({ date: null, why: WHY.notStored });
  });
  it('the next check\'s: the plan\'s own, which a wake moves, before the form\'s it began with', () => {
    const plan = planOn('AAPL');
    expect(marks({}).nextCheck).toEqual({ date: plan.nextCheck.date, why: null });
    expect(marks({}, { plan: { nextCheck: { ...plan.nextCheck, date: '2027-02-02' } } }).nextCheck.date).toBe('2027-02-02');
    expect(marks({}, { plan: { nextCheck: null } }).nextCheck).toEqual({ date: null, why: WHY.notStored });
  });
  it('the next report\'s and whose: the one the next check waits on', () => {
    expect(marks({}, { plan: { nextCheck: { date: '2027-01-28', rule: 'earnings', what: 'x', earningsSymbol: 'MSFT' } } }).nextReport).toEqual({ date: '2027-01-28', symbol: 'MSFT', why: null });
    // a check left standing after its day: that report has passed, so it is not the next
    for (const date of ['2026-12-01', S]) expect(marks({}, { plan: { nextCheck: { date, rule: 'earnings', what: 'x', earningsSymbol: 'MSFT' } } }).nextReport).toEqual({ date: null, symbol: null, why: WHY.noReportStored });
    expect(marks({}, { plan: { nextCheck: { date: '2026-12-22', rule: 'earnings', what: 'x', earningsSymbol: 'MSFT' } } }).nextReport.date).toBe('2026-12-22');
    // a check that waits on no report is no report's date, whatever company it still names
    expect(marks({}, { plan: { nextCheck: { date: '2027-01-28', rule: 'fallback', what: 'x', earningsSymbol: 'MSFT' } } }).nextReport).toEqual({ date: null, symbol: null, why: WHY.noReportStored });
    // with no company it is not said whose it is, so it is not said
    expect(marks({}, { plan: { nextCheck: { date: '2027-01-28', rule: 'earnings', what: 'x', earningsSymbol: null } } }).nextReport.why).toBe(WHY.noReportStored);
  });
  it('or the first after the night of those the form found; never one that has passed', () => {
    const at = (list) => { const plan = planOn('AAPL'); return marks({ nextCheck: { ...plan.research.fields.nextCheck, earningsWithin15: list } }).nextReport; };
    expect(at([{ symbol: 'MSFT', date: '2027-01-05' }, { symbol: 'AAPL', date: '2026-12-29' }, { symbol: 'ORCL', date: S }])).toEqual({ date: '2026-12-29', symbol: 'AAPL', why: null });
    expect(at([{ symbol: 'MSFT', date: '2026-12-29' }, { symbol: 'AAPL', date: '2026-12-29' }]).symbol).toBe('AAPL');
    expect(at([{ symbol: 'ORCL', date: S }, { symbol: 'MSFT' }, null, { date: '2027-01-05' }])).toEqual({ date: null, symbol: null, why: WHY.noReportStored });
    expect(at(null).why).toBe(WHY.noReportStored);
  });
});

describe('a finished form not followed yet', () => {
  it('its own wrong-if and next check, by the same rules', () => {
    const session = sessionOn('AAPL', { fields: { wrongIf: priceWrongIf() } });
    const from = marksSourceOf({ form: session.form });
    const m = marksOf(from, { history: withSplits(), night: S });
    expect([m.wrongIf.level, m.nextCheck.date, levelSetOn(from, S)]).toEqual([92.37, formOf('complete').form.fields.nextCheck.date, '2026-12-11']);
  });
  it('nothing at all: every mark empty, by name, and nothing thrown', () => {
    for (const from of [marksSourceOf({}), marksSourceOf({ plan: {} }), marksSourceOf({ plan: { research: { fields: 7 }, nextCheck: 'x' } }), marksSourceOf({ form: { fields: { nextCheck: [] } } })]) {
      const m = marksOf(from, { history: withSplits(), night: S });
      expect([m.wrongIf.why, m.wrongIfDate.why, m.nextCheck, m.nextReport.why]).toEqual([WHY.notStored, WHY.notStored, { date: null, why: WHY.notStored }, WHY.noReportStored]);
    }
  });
});

describe('nothing of research\'s goes with them', () => {
  it('no sentence, source, finding or note of the plan or the form is in the marks', () => {
    const m = JSON.stringify(marks({ wrongIf: { ...priceWrongIf(), text: 'SECRET SENTENCE', findingIds: ['rf_1'] } }));
    expect(m).not.toMatch(/SECRET|rf_|finding|http|text":"[^$]/);
  });
});
