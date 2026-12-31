// src/services/directionPlansService.timeSpan.test.js
//
// The Plans tab's client, for the two things a row began to carry with "how long to follow a plan" (the build page of 30 Dec 2026): the
// sentence only the plan's own page adds behind the time span (`span.why`), and the next check in the server's words (`checkLine`). The reader
// takes each field by its own name, so one it does not name is dropped without a word: this file holds that both are named, and that a row
// without them is still read. What is read here is made by the server's own functions (row.js) and cut to what an invited player is sent
// (playerView.js), never written out by hand. The ticker is one the repository's tests already use; every row, sentence, day and id is made up.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));

import { plansViewOf } from './directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { PLAN_ROW_SCHEMA, SPAN_GROUPS, chooseRowOf, followedRowOf } from '../../api/_utils/directionPlans/row.js';
import { playerAnswerOf } from '../../api/_utils/invitedPlayers/playerView.js';

const NOW = '2026-12-30T15:00:00.000Z';
const TODAY = { nowMs: Date.parse(NOW), todayEt: '2026-12-30' };
/** A stored row with its end and where the end comes from; made on Mon Dec 28, its next check on Tue Jan 5. */
const storedRow = (span, over = {}) => ({
  schema: PLAN_ROW_SCHEMA, lead: 'research', day: '2026-12-28', at: '2026-12-28T15:00:00.000Z', symbol: 'ETN', name: 'Eaton', idea: 'Will orders keep rising?',
  direction: 'Power for data centers', nextCheck: '2027-01-05', span, ...over,
});
const SPANS = {
  'a test with a day': [{ end: '2027-01-12', from: 'wrong_if_date', days: 15, group: 'medium' }, { group: 'medium', words: 'Follow until Jan 12, when its test ends.', why: null }],
  'a known report day': [{ end: '2027-03-04', from: 'next_report', days: 66, group: 'medium' }, { group: 'medium', words: 'Follow until its next report, expected Mar 4.', why: 'That is when new numbers come out.' }],
  'no day known': [{ end: '2027-03-28', from: 'three_months', days: 90, group: 'medium' }, { group: 'medium', words: 'Follow until its next report, or Mar 28 at the latest.', why: 'Companies usually report every three months.' }],
  'a report past three months': [{ end: '2027-04-02', from: 'next_report', days: 95, group: 'longer' }, { group: 'longer', words: 'Follow until its next report, expected Apr 2.', why: 'That is when new numbers come out.' }],
};
const PLAN = { planId: 'p-1', rev: 1, status: 'following', choice: { symbol: 'ETN', name: 'Eaton' }, nextCheck: { date: '2027-01-05' }, health: { state: 'not_checked' }, story: [], createdAt: NOW };
const sentChoose = (row, when = TODAY) => chooseRowOf({ sessionId: 's-1', row, ...when });
const sentFollowed = (row, plan = PLAN, when = TODAY) => followedRowOf({ plan, row, ...when });
/** What an invited player is sent of the rows, read by the tab's own service. */
const rowsRead = (...rows) => plansViewOf({ ...PLANS_ANSWERS.empty, rows: JSON.parse(JSON.stringify(playerAnswerOf({ rows }).rows)), counts: { toChoose: rows.length, following: 0, max: 5 } }).rows;

it('the lanes\' closed list is the server\'s own, no more and no less', () => {
  const source = readFileSync(fileURLToPath(new URL('./directionPlansService.js', import.meta.url)), 'utf8');
  expect(JSON.parse(source.match(/^const SPAN_GROUPS = (\[[^\]]*\]);/m)[1].replaceAll("'", '"'))).toEqual([...SPAN_GROUPS]);
});

describe('how long to follow a plan and its next check, as they are read', () => {
  it.each(Object.entries(SPANS))('%s, on a row of either kind, from the server\'s own answers', (_name, [stored, said]) => {
    const row = storedRow(stored);
    // the server says it, with the page's own sentence beside it and the next check in words
    expect([sentChoose(row).span, sentChoose(row).checkLine, sentFollowed(row).span, sentFollowed(row).checkLine]).toEqual([said, 'Next check Tue Jan 5', said, 'Next check Tue Jan 5']);
    // and the reader keeps all three, on both kinds of row
    expect(rowsRead(sentChoose(row), sentFollowed(row)).map((x) => [x.kind, x.span, x.checkLine])).toEqual([
      ['choose', said, 'Next check Tue Jan 5'], ['followed', said, 'Next check Tue Jan 5'],
    ]);
  });

  it('a passed day: the passed line is read as the time span, with no sentence behind it', () => {
    const row = storedRow({ end: '2026-12-29', from: 'wrong_if_date', days: 1, group: 'short' });
    expect(rowsRead(sentChoose(row), sentFollowed(row)).map((x) => x.span)).toEqual([
      { group: 'short', words: 'Its planned time ended Dec 29.', why: null },
      { group: 'short', words: 'Its planned time ended Dec 29. You can keep following it or stop.', why: null },
    ]);
  });

  it('a next check that has passed: no line is sent, and none is read; the day in "Answer by" is still read for the note under the chart', () => {
    const row = storedRow(SPANS['a test with a day'][0], { nextCheck: '2026-12-29', answerBy: { kind: 'test', date: '2027-01-12' } });
    const [read] = rowsRead(sentChoose(row));
    expect([read.checkLine, read.checkDay, read.answerBy]).toEqual([null, null, 'Answer by Tue Jan 12']);
  });

  it('an ended plan, and a plan followed before rows were stored: no time span is read; the second still has its next check', () => {
    const ended = sentFollowed(storedRow(SPANS['a known report day'][0]), { ...PLAN, status: 'ended', ended: { at: NOW, by: 'player' } });
    const bare = sentFollowed(null);
    expect([[ended.span, ended.checkLine], [bare.span, bare.checkLine]]).toEqual([[null, null], [null, 'Next check Tue Jan 5']]);
    expect(rowsRead(ended, bare).map((x) => [x.span, x.checkLine])).toEqual([[null, null], [null, 'Next check Tue Jan 5']]);
  });

  it('the page\'s own sentence is text or nothing: anything else is read as none, and the time span is read all the same', () => {
    const sent = sentChoose(storedRow(SPANS['a known report day'][0]));
    for (const odd of [undefined, null, '', '   ', 7, true, ['That is when.'], { text: 'That is when.' }]) {
      expect(rowsRead({ ...sent, span: { ...sent.span, why: odd } })[0].span, JSON.stringify(odd)).toEqual({ group: 'medium', words: 'Follow until its next report, expected Mar 4.', why: null });
    }
  });

  it('the next check\'s line is text or nothing, and the rest of the row is read all the same', () => {
    const sent = sentChoose(storedRow(SPANS['no day known'][0]));
    for (const odd of [undefined, null, '', '   ', 7, true, ['Next check'], { text: 'Next check' }]) {
      const [read] = rowsRead({ ...sent, checkLine: odd });
      expect([read.checkLine, read.span.words, read.symbol], JSON.stringify(odd)).toEqual([null, 'Follow until its next report, or Mar 28 at the latest.', 'ETN']);
    }
  });

  it('a row from a server that sends neither: the time span is read with no sentence, the next check\'s line is none, and the row is read', () => {
    const { checkLine: _line, span, ...older } = sentChoose(storedRow(SPANS['a known report day'][0]));
    const { why: _why, ...olderSpan } = span;
    expect(rowsRead({ ...older, span: olderSpan })[0]).toMatchObject({ kind: 'choose', symbol: 'ETN', span: { group: 'medium', words: 'Follow until its next report, expected Mar 4.', why: null }, checkLine: null });
  });

  it('an invited player is sent all of it: the three parts of the time span and the next check\'s line, and no stored day or code', () => {
    const [sent] = JSON.parse(JSON.stringify(playerAnswerOf({ rows: [sentChoose(storedRow(SPANS['a known report day'][0]))] }).rows));
    expect([Object.keys(sent.span).sort(), sent.checkLine]).toEqual([['group', 'why', 'words'], 'Next check Tue Jan 5']);
    expect(JSON.stringify(sent)).not.toMatch(/next_report|three_months|wrong_if_date|"end"|"from"/);
  });
});
