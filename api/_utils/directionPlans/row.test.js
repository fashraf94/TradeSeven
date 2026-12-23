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
// Every sentence and name below is made up.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  PLAN_ROW_SCHEMA, ROW_LEAD, ROW_KEEP_DAYS, ROW_KEEP_MS, ROW_NEW_MS, SPAN_MEDIUM_MONTHS, SPAN_GROUPS, RISK_THIRDS,
  monthsAfter, spanOf, answerByOf, ideaOf, riskOf, planRowOf, isPlanRow, usualMovePercentOf, rowViewOf, rowLeavesMsOf, chooseRowOf, planLeavesMsOf, followedRowOf,
} from './row.js';
import { ROW } from './lines.js';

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
    expect(spanOf(formOf(peersOnly), TODAY)).toEqual({ end: null, from: null, days: null, group: 'none' });
  });
  it('the test\'s date wins over the report', () => {
    const both = { fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date: '2027-02-18' } }, nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-05' }] } }) };
    expect(spanOf(formOf(both), TODAY)).toMatchObject({ end: '2027-02-18', from: 'wrong_if_date' });
  });
  it('the next check gives no span: a price test with no report has none', () => {
    expect(spanOf(formOf(), TODAY)).toEqual({ end: null, from: null, days: null, group: 'none' });
  });
  it('no row of this build is short: that group is the archetype\'s', () => {
    for (const date of ['2026-12-24', '2027-01-05', '2027-06-01']) expect(spanOf(formOf(dateTest(date)), TODAY).group).not.toBe('short');
  });
  it('a date that is no date is no end', () => {
    expect(spanOf(formOf(dateTest('soon')), TODAY).group).toBe('none');
    expect(spanOf(formOf(dateTest('2027-01-12')), null).group).toBe('none');
  });
});

describe('what the line under the test counts to', () => {
  it('the test\'s own date, else this company\'s next report, else the next check', () => {
    const report = [{ symbol: 'ETN', date: '2027-02-18' }];
    expect(answerByOf(formOf({ fields: fieldsWith({ wrongIf: { check: 'date', text: 'A test.', value: { date: '2027-01-12' } }, nextCheck: { date: '2026-12-30', earningsWithin15: report } }) }))).toEqual({ kind: 'test', date: '2027-01-12' });
    expect(answerByOf(formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: report } }) }))).toEqual({ kind: 'report', date: '2027-02-18' });
    expect(answerByOf(formOf())).toEqual({ kind: 'check', date: '2026-12-30' });
    expect(answerByOf(formOf({ fields: fieldsWith({ nextCheck: { date: null, earningsWithin15: [] } }) }))).toBeNull();
  });
  it('"next report" is never the next check\'s date: a check on a peer\'s report day is still a check', () => {
    const form = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-28', earningsSymbol: 'GEV', earningsWithin15: [{ symbol: 'GEV', date: '2026-12-28' }] } }) });
    expect(answerByOf(form)).toEqual({ kind: 'check', date: '2026-12-28' });
  });
  it('the earliest of the stock\'s own reports', () => {
    const form = formOf({ fields: fieldsWith({ nextCheck: { date: '2026-12-30', earningsWithin15: [{ symbol: 'ETN', date: '2027-01-09' }, { symbol: 'ETN', date: '2027-01-05' }] } }) });
    expect(answerByOf(form)).toEqual({ kind: 'report', date: '2027-01-05' });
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
      evidence: { version: 'evidence-level/v0.1-provisional', level: 'well', reasons: [], sources: 5, dated: 3, within90: 3, within30: 2, peers: 1, premise: 'shown', link: 'supported' },
      span: { end: null, from: null, days: null, group: 'none' },
      test: { line: 'The close falls 12 percent below the last close.', check: 'price', percent: 12 },
      answerBy: { kind: 'check', date: '2026-12-30' },
      nextCheck: '2026-12-30',
      risk: { night: '2026-12-22', swing: 0.0184, rank: 71.4, of: 498, third: 'jumpy', reason: null },
      liquidityTier: 'deep',
      archetype: null,
    });
  });
  it('it holds no ready line of ours: a reworded line reaches every row at its next read', () => {
    const text = JSON.stringify(stored());
    for (const word of ['Well supported', 'Jumpy', 'No end date', 'Next check', 'Usually moves', 'sources,']) expect(text, word).not.toContain(word);
    expect(isPlanRow(stored())).toBe(true);
  });
  it('the day is the Eastern day the form finished', () => {
    expect(stored({}, { nowIso: '2026-12-24T03:30:00.000Z' }).day).toBe('2026-12-23'); // 10:30 PM Eastern on the 23rd
    expect(stored({}, { nowIso: '2026-12-24T05:00:00.000Z' }).day).toBe('2026-12-24'); // midnight Eastern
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
    expect(row.risk).toEqual({ night: null, swing: null, rank: null, of: null, third: null, reason: 'not_stored' });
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
      evidence: { level: 'well', words: 'Well supported', counts: '5 sources, 2 from the last 30 days, 1 peer' },
      span: { group: 'none', words: 'No end date yet. The next check is Dec 30.' },
      risk: { word: 'Jumpy', usualMove: 'Usually moves 1.8 percent in a day' },
      test: { line: 'The close falls 12 percent below the last close.', percent: 12 },
      answerBy: 'Next check Wed Dec 30',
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
  it('the span\'s words by its group; no end date says when the next check is', () => {
    const s = (span, nextCheck = '2026-12-30') => view({ ...stored(), span, nextCheck }).span;
    expect(s({ group: 'medium' })).toEqual({ group: 'medium', words: 'Up to three months' });
    expect(s({ group: 'longer' })).toEqual({ group: 'longer', words: 'More than three months' });
    expect(s({ group: 'short' })).toEqual({ group: 'short', words: 'About two weeks' });
    expect(s({ group: 'none' })).toEqual({ group: 'none', words: 'No end date yet. The next check is Dec 30.' });
    expect(s({ group: 'none' }, null)).toEqual({ group: 'none', words: 'No end date yet.' });
    expect(s({ group: 'forever' }).group).toBe('none');
    expect(s(null).group).toBe('none');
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
    expect(view({ ...stored(), risk: { ...stored().risk, third: null } }).risk).toEqual(none);
    expect(view({ ...stored(), risk: null }).risk).toEqual(none);
  });
  it('the line under the test: "Answer by", else "Next report", else "Next check"; the year only when it is not this year', () => {
    const a = (answerBy) => view({ ...stored(), answerBy }).answerBy;
    expect(a({ kind: 'test', date: '2026-12-29' })).toBe('Answer by Tue Dec 29');
    expect(a({ kind: 'test', date: '2027-01-12' })).toBe('Answer by Tue Jan 12, 2027');
    expect(a({ kind: 'report', date: '2027-02-18' })).toBe('Next report Thu Feb 18, 2027');
    expect(a({ kind: 'check', date: '2026-12-30' })).toBe('Next check Wed Dec 30');
    expect(view({ ...stored(), answerBy: { kind: 'test', date: '2027-01-12' } }, '2027-01-02').answerBy).toBe('Answer by Tue Jan 12');
    expect(a(null)).toBeNull();
    expect(a({ kind: 'test', date: 'soon' })).toBeNull();
    expect(a({ kind: 'other', date: '2026-12-30' })).toBeNull();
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
  it('the leaving day is the Eastern day, and carries its year across a new year', () => {
    const late = planRowOf({ form: formOf(), findings, urls, night: NIGHT, nowIso: '2026-12-27T03:30:00.000Z' }); // 10:30 PM Eastern, Dec 26
    expect(chooseRowOf({ sessionId: 's-1', row: late, nowMs: Date.parse(late.at), todayEt: '2026-12-26' }).leaves).toBe('Jan 2, 2027');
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
  it('a plan followed before rows were stored: the stock, health and story only; its risk reads "Not known yet"', () => {
    const old = followed(plan(), null);
    expect(old).toMatchObject({
      kind: 'followed', planId: 's-1', rev: 3, lead: 'research', symbol: 'ETN', name: 'Eaton', idea: null, direction: null, evidence: null, span: null,
      risk: { word: 'Not known yet', usualMove: null }, test: null, answerBy: null, archetype: null, isNew: false,
      health: { state: 'not_checked', words: 'Not checked yet' },
    });
  });
});

describe('the row\'s words (lines.js ROW)', () => {
  const every = () => [
    ...Object.values(ROW.evidence), ...Object.values(ROW.span), ...Object.values(ROW.risk), ROW.riskNotKnown, ...Object.values(ROW.health),
    ROW.countsLineOf({ sources: 4, within30: 2, peers: 1 }), ROW.spanNoneLineOf({ nextCheck: 'Dec 30' }), ROW.spanNoneLineOf({ nextCheck: null }),
    ROW.usualMoveLineOf({ percent: '1.8' }), ROW.answerByLineOf({ day: 'Tue Jan 12' }), ROW.nextReportLineOf({ day: 'Thu Feb 18' }), ROW.nextCheckLineOf({ day: 'Wed Dec 30' }),
    ROW.stoppedLineOf({ day: 'Dec 22' }), ROW.endedLineOf({ day: 'Dec 22' }),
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
  it('dates are month first, with the year only when it is not the year of the read', () => {
    expect(ROW.dayOf('2026-12-30', '2026-12-23')).toBe('Dec 30');
    expect(ROW.dayOf('2027-01-02', '2026-12-23')).toBe('Jan 2, 2027');
    expect(ROW.weekdayOf('2026-12-30', '2026-12-23')).toBe('Wed Dec 30');
    expect(ROW.weekdayOf('2027-02-18', '2026-12-23')).toBe('Thu Feb 18, 2027');
    for (const bad of ['2026-02-30', 'Dec 30', '', null, undefined, 20261230]) {
      expect(ROW.dayOf(bad, '2026-12-23')).toBeNull();
      expect(ROW.weekdayOf(bad, '2026-12-23')).toBeNull();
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
    for (const k of ['evidence', 'span', 'risk', 'health']) expect(Object.isFrozen(ROW[k]), k).toBe(true);
  });
});
