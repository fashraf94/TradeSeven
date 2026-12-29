// src/components/CommandCenter/hub/monitorNotesModel.test.js
//
// Monitoring in tabs — what the Agent Notes tab says (monitorNotesModel.js), on the server's own answers as an invited player is sent them. The
// sentences are typed out here from the approved pages, never taken from the words file.

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import { CHECK_INTERVAL_SESSIONS } from '../../../../api/_utils/planWakes/intervals.js';
import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { agentOf } from './monitorCopy';
import { ANSWERS_READ, CHECK_EVERY, noteOf, notesSlidesOf } from './monitorNotesModel';

const { worlds: W } = await readWorlds(service, net);
const STOCK = 'Quanta Services';
const ATLAS = agentOf('Atlas');
const pageOf = (world, week, today = world.today) => noteOf({ row: world.row, panel: world.panel, agent: ATLAS, today, week });
const PICKED = `You picked ${STOCK}. One part of the idea still has no source.`;
const COUNTS_AGAINST = 'Something counts against the idea. I left the call to you.';

/** The example "quiet" with other weeks, and with other facts beside them. A week is its Monday, its five days, its code and more. */
const weekOf = ([week, days, code, more = {}]) => ({
  week, days: days.map((day) => (day === '' ? null : day)), code, did: [], next: null, ...more,
  numbers: { checks: days.filter((day) => day.startsWith('check')).length, found: 0, gaps: days.filter((day) => day === 'check_data_gap').length, every: true, ...more.numbers },
});
const withWeeks = (weeks, over = {}) => ({ ...W.quiet, ...over, panel: { ...W.quiet.panel, notes: { weeks: weeks.map(weekOf), older: false }, ...over.panel } });
const noteAt = (world, week, today) => pageOf(world, week, today).lines.join(' ');

describe('the weeks as slides', () => {
  it('one a week, the oldest first, and the tab opens on the newest; a wide row names a week by its Monday alone', () => {
    const wide = notesSlidesOf(W.weeks.panel, { isPhone: false });
    expect([wide.slides.map((slide) => slide.shown), wide.slides[1], wide.home]).toEqual([['Dec 21', 'Dec 28', 'Jan 4', 'Jan 11', 'Jan 18', 'Jan 25'], { id: '2026-12-28', name: 'Week of Dec 28', shown: 'Dec 28' }, '2027-01-25']);
    expect(notesSlidesOf(W.quiet.panel, { isPhone: true })).toEqual({ slides: [{ id: '2026-12-21', name: 'Week of Dec 21', shown: 'Week of Dec 21' }, { id: '2026-12-28', name: 'Week of Dec 28', shown: 'Week of Dec 28' }], home: '2026-12-28' });
  });
  it('notes that could not be read, or are empty, are no slides, and have no page', () => {
    for (const notes of [null, { weeks: [], older: false }]) expect([notesSlidesOf({ notes }, { isPhone: false }), noteOf({ row: W.quiet.row, panel: { ...W.quiet.panel, notes }, agent: ATLAS, today: W.quiet.today, week: 'notes' })]).toEqual([null, null]);
    expect(pageOf(W.quiet, '2027-01-04')).toBeNull();
  });
});

describe('a week\'s note', () => {
  it.each([
    ['quiet', '2026-12-21', PICKED],
    ['quiet', '2026-12-28', 'I checked once this week. Nothing touched the idea.'],
    ['read_through', '2026-12-28', 'I checked once this week. I found news that touches the idea.'],
    ['strained', '2026-12-28', `I checked once this week. ${COUNTS_AGAINST}`],
    ['strained_calm', '2026-12-28', `I checked 2 times this week. ${COUNTS_AGAINST}`],
    ['gap', '2026-12-28', 'I checked once this week. I could not read everything.'],
    ['ended_test', '2026-12-28', 'I checked once this week. This plan ended.'],
    // The gap came before the player's own stop.
    ['ended_player', '2026-12-28', 'I could not read everything. This plan ended.'],
    ['parts_both_open', '2026-12-21', `You picked ${STOCK}. Neither part of the idea has a source yet.`],
    // No part is open, or the parts were not read: nothing is said of them.
    ['parts_shown', '2026-12-21', `You picked ${STOCK}.`],
    ['before_one', '2026-12-21', `You picked ${STOCK}.`],
    // How many ran is not known, so it is not said.
    ['silent', '2026-12-28', 'Nothing touched the idea.'],
    // The running week, before its check. On Jan 5 the report is six weeks and three days away.
    ['before_off_later', '2026-12-28', 'No check yet this week.'],
    ['silent', '2027-01-04', `Nothing touched the idea. ${STOCK} reports in 6 weeks.`],
    ['due', '2027-01-04', `No check yet this week. ${STOCK} reports in 6 weeks.`],
    ['contrarian', '2026-12-21', 'You picked Cisco Systems. Cisco Systems reports in 7 weeks.'],
    ['weeks', '2027-01-11', `I checked once this week. ${COUNTS_AGAINST}`],
  ])('%s, the week of %s: %s', (name, week, note) => expect(noteAt(W[name], week)).toBe(note));

  it('the count says once, then a number, and is left out when the week had none or not all of them are known', () => {
    const days = ['check_quiet', 'check_quiet', 'check_quiet', '', ''];
    for (const [checks, said] of [[1, 'I checked once this week. '], [3, 'I checked 3 times this week. ']]) expect(noteAt(withWeeks([['2026-12-28', days, 'quiet', { numbers: { checks } }]]), '2026-12-28')).toBe(`${said}Nothing touched the idea.`);
    expect(noteAt(withWeeks([['2026-12-28', days, 'quiet', { numbers: { every: false } }]]), '2026-12-28', '2027-02-22')).toBe('Nothing touched the idea.');
    // A week of which nothing is known says nothing, and its page stays.
    const page = pageOf(withWeeks([['2026-12-28', ['', '', '', '', 'closed'], null, { numbers: { every: false } }], ['2027-01-04', ['', '', '', '', ''], 'no_check']]), '2026-12-28', '2027-01-05');
    expect([page.lines, page.days.length, page.did]).toEqual([[], 5, ['Nothing this week.']]);
  });

  it('the stock\'s report is the first thing beside what mattered most, in its own week; on the running week it is so many weeks away', () => {
    const report = (day, more) => ({ day, kind: 'company', code: 'report', ...more });
    const at = (day, today, more, week = '2026-12-28') => noteAt(withWeeks([['2026-12-21', ['followed', '', '', '', 'closed'], 'picked'], ['2026-12-28', ['', '', '', 'check_data_gap', 'closed'], 'quiet', { numbers: { every: false } }]], { panel: { calendar: { ...W.quiet.panel.calendar, days: [report(day, more)] } } }), week, today);
    expect(at('2026-12-30', '2026-12-31')).toBe(`Nothing touched the idea. ${STOCK} reports this week.`);
    // A company around it is not the stock.
    expect(at('2026-12-30', '2026-12-31', { kind: 'around' })).toBe('Nothing touched the idea. I could not read everything.');
    // Of a gap and a report ahead, the gap is said.
    expect(at('2027-02-19', '2026-12-31')).toBe('Nothing touched the idea. I could not read everything.');
    expect(at('2026-12-23', '2026-12-31', {}, '2026-12-21')).toBe(`You picked ${STOCK}. ${STOCK} reports this week.`);
  });
  /** The note of the week of Dec 28 with a report on a day, as it is read on `today`. */
  const reportOn = (day, today, { more, week = ['2026-12-28', ['', '', '', '', 'closed'], 'no_check'], over } = {}) => withWeeks([['2026-12-21', ['followed', '', '', '', 'closed'], 'picked'], week], { today, ...over, panel: { ...over?.panel, calendar: { ...W.quiet.panel.calendar, days: [{ day, kind: 'company', code: 'report', ...more }] } } });
  it.each([
    [6, 'this week'], [7, 'next week'], [10, 'next week'], [11, 'next week'], [13, 'next week'], [14, 'in 2 weeks'], [17, 'in 2 weeks'], [18, 'in 3 weeks'], [50, 'in 7 weeks'], [53, 'in 8 weeks'],
  ])('a report %i days from a Monday: %s', (days, said) => {
    const day = new Date(Date.UTC(2026, 11, 28 + days, 12)).toISOString().slice(0, 10);
    expect(noteAt(reportOn(day, '2026-12-28'), '2026-12-28')).toBe(`No check yet this week. ${STOCK} reports ${said}.`);
  });
  it.each([
    ['six days away, in the next week', 'Tue Dec 29', '2026-12-29', '2027-01-04', 'next week'],
    ['seven days away, in the next week', 'Mon Dec 28', '2026-12-28', '2027-01-04', 'next week'],
    ['three days away, over the weekend', 'Fri Jan 1', '2027-01-01', '2027-01-04', 'next week'],
    ['one day away, from the week\'s Sunday', 'Sun Jan 3', '2027-01-03', '2027-01-04', 'next week'],
    ['six days away, on the next week\'s Friday', 'Sat Jan 2', '2027-01-02', '2027-01-08', 'next week'],
    ['in this week', 'Mon Dec 28', '2026-12-28', '2026-12-31', 'this week'],
    ['two weeks away', 'Mon Dec 28', '2026-12-28', '2027-01-11', 'in 2 weeks'],
    // The week after the next one is not "next week", also where the days to it round to one week.
    ['ten days away, in the week after the next', 'Fri Jan 1', '2027-01-01', '2027-01-11', 'in 1 week'],
    ['eight days away, in the week after the next', 'Sun Jan 3', '2027-01-03', '2027-01-11', 'in 1 week'],
  ])('a report %s, on %s', (_where, _on, today, day, said) => expect(noteAt(reportOn(day, today), '2026-12-28')).toBe(`No check yet this week. ${STOCK} reports ${said}.`));
  it('"next week" is said of the stock alone, on the running week alone, and where nothing nearer is to be said', () => {
    const [today, day] = ['2026-12-29', '2027-01-04'];
    expect(noteAt(reportOn(day, today, { more: { kind: 'around' } }), '2026-12-28')).toBe('No check yet this week.');
    // The report is in the week after the page's own, and that page is a past one with room for a second sentence.
    const past = reportOn('2026-12-30', today);
    past.panel.notes.weeks[0] = weekOf(['2026-12-21', ['', '', 'check_quiet', '', 'closed'], 'quiet', { numbers: { every: false } }]);
    expect(['2026-12-21', '2026-12-28'].map((week) => noteAt(past, week))).toEqual(['Nothing touched the idea.', `No check yet this week. ${STOCK} reports this week.`]);
    // A plan that ended has no week that runs.
    expect(noteAt(reportOn(day, today, { week: ['2026-12-28', ['ended', '', '', '', 'closed'], 'ended'], over: { panel: { following: false, ended: W.ended_test.panel.ended } } }), '2026-12-28')).toBe('This plan ended.');
    // How often it checked, and a gap, stand before a report that is still ahead.
    expect(noteAt(reportOn(day, today, { week: ['2026-12-28', ['check_quiet', '', '', '', 'closed'], 'quiet'] }), '2026-12-28')).toBe('I checked once this week. Nothing touched the idea.');
    expect(noteAt(reportOn(day, today, { week: ['2026-12-28', ['check_data_gap', '', '', '', 'closed'], 'quiet', { numbers: { every: false } }] }), '2026-12-28')).toBe('Nothing touched the idea. I could not read everything.');
  });
});

describe('a past week without a check', () => {
  // Christmas leaves the week of December 21 four market days.
  const FOUR = ['2026-12-21', ['', '', '', '', 'closed'], 'no_check'];
  const FIVE = ['2027-01-04', ['', '', '', '', ''], 'no_check'];
  const LATER = ['2027-01-11', ['check_quiet', '', '', '', ''], 'quiet'];
  const [none, ran] = ['No check was due this week.', 'No check ran this week.'];
  it.each([
    ['a quiet check on the Friday before a week of four market days', [['2026-12-14', ['', '', '', '', 'check_quiet'], 'quiet'], FOUR], none],
    ['a check that read something, on that Friday', [['2026-12-14', ['', '', '', '', 'check_read_through'], 'touched'], FOUR], none],
    ['the follow on that Friday', [['2026-12-14', ['', '', '', '', 'followed'], 'picked'], FOUR], none],
    ['the follow on the weekend before it, which stands on no day', [['2026-12-14', ['', '', '', '', ''], 'picked'], FOUR], none],
    // From here on one was due, and it did not run.
    ['a check on the Thursday before it: the fifth market day was in the week', [['2026-12-14', ['', '', '', 'check_quiet', ''], 'quiet'], FOUR], ran],
    ['the follow on that Thursday', [['2026-12-14', ['', '', '', 'followed', ''], 'picked'], FOUR], ran],
    ['a strained plan is checked on the next market day', [['2026-12-14', ['', '', '', '', 'check_strained'], 'strained'], FOUR], ran],
    ['a quiet check that left it strained too', [['2026-12-14', ['', '', '', 'check_strained', 'check_quiet'], 'strained'], FOUR], ran],
    ['one that could not read everything too', [['2026-12-14', ['', '', '', '', 'check_data_gap'], 'gap'], FOUR], ran],
    ['a week of five market days always has one due', [['2026-12-28', ['', '', '', 'check_quiet', 'closed'], 'quiet'], FIVE], ran],
    // The same week without a code: whether a check ran in it is not known, so nothing is said of one.
    ['but of a week that comes with no code nothing is said', [['2026-12-28', ['', '', '', 'check_quiet', 'closed'], 'quiet'], [FIVE[0], FIVE[1], null]], ''],
    ['so has the second of two weeks without one', [['2026-12-14', ['', '', '', '', 'check_quiet'], 'quiet'], FOUR, ['2026-12-28', ['', '', '', '', 'closed'], 'no_check']], ran],
    // A day of a newer server that has no word here may have been a check or not. It hides none that was due, and makes none due.
    ['a day the app has no word for is not taken for a check', [['2026-12-14', ['check_quiet', '', '', '', ''], 'quiet'], ['2026-12-21', ['a_new_one', '', '', '', 'closed'], 'no_check']], ran],
    ['nor does it make one due', [['2026-12-14', ['', '', '', '', 'check_quiet'], 'quiet'], ['2026-12-21', ['a_new_one', '', '', '', 'closed'], 'no_check']], none],
  ])('%s', (_name, weeks, said) => expect(noteAt(withWeeks([...weeks, LATER]), weeks.at(-1)[0], '2027-01-15')).toBe(said));
  it('a report of the stock, or of a company around it, brings a check on its day', () => {
    for (const [kind, said] of [['company', `${ran} ${STOCK} reports this week.`], ['around', ran]]) {
      const world = withWeeks([['2026-12-14', ['', '', '', '', 'check_quiet'], 'quiet'], FOUR, LATER], { panel: { calendar: { ...W.quiet.panel.calendar, days: [{ day: '2026-12-23', kind, code: 'report' }] } } });
      expect(noteAt(world, FOUR[0], '2027-01-15'), kind).toBe(said);
    }
  });
  it('the week that runs has none yet, whatever was due in it', () => {
    expect(noteAt(withWeeks([['2026-12-28', ['', '', '', 'check_quiet', 'closed'], 'quiet'], FIVE]), FIVE[0], '2027-01-08')).toBe(`No check yet this week. ${STOCK} reports in 6 weeks.`);
  });
  it('five market days is the check\'s own interval, and twelve the updates whose answers are read', () => {
    expect(CHECK_EVERY).toBe(CHECK_INTERVAL_SESSIONS.follow);
    // Read as text: only the route may import that folder (planUpdatesImportGuard.test.js).
    const server = readFileSync(new URL('../../../../api/_utils/planUpdates/model.js', import.meta.url), 'utf8');
    expect(server).toContain(`export const ANSWERS_READ = ${ANSWERS_READ};`);
  });
});

describe('the rest of a page', () => {
  it('the week that runs is still being written; a past one, and the last one of a plan that ended, are only signed', () => {
    expect(['2026-12-21', '2026-12-28'].map((week) => pageOf(W.quiet, week).sign)).toEqual(['Atlas', 'Atlas, still writing this week']);
    // Its Sunday still belongs to it, and the Monday after does not.
    expect(['2027-01-03', '2027-01-04'].map((today) => pageOf(W.quiet, '2026-12-28', today).sign)).toEqual(['Atlas, still writing this week', 'Atlas']);
    for (const name of ['ended_test', 'ended_player']) expect(pageOf(W[name], '2026-12-28').sign, name).toBe('Atlas');
    expect(noteOf({ ...W.quiet, agent: agentOf(null), week: '2026-12-28' }).sign).toBe('Your agent, still writing this week');
  });
  it('five days by their short names, each with its mark and what is read aloud; an empty one has nothing to say', () => {
    expect(pageOf(W.quiet, '2026-12-28').days).toEqual([
      { name: 'Mon', mark: null, label: null }, { name: 'Tue', mark: null, label: null }, { name: 'Wed', mark: 'check', label: 'Wed Dec 30: Check' }, { name: 'Thu', mark: null, label: null }, { name: 'Fri', mark: 'closed', label: 'Fri Jan 1: Closed' },
    ]);
    expect(pageOf(W.quiet, '2026-12-21').days[1]).toEqual({ name: 'Tue', mark: 'followed', label: 'Tue Dec 22: You followed' });
    // A check that ended the plan and a stop of the player's are both its end.
    expect([pageOf(W.ended_test, '2026-12-28').days[2], pageOf(W.ended_player, '2026-12-28').days[3]].map(({ mark, label }) => [mark, label])).toEqual([['ended', 'Wed Dec 30: Plan ended'], ['ended', 'Thu Dec 31: Plan ended']]);
    const every = withWeeks([['2026-12-28', ['check_quiet', 'check_read_through', 'check_strained', 'check_data_gap', 'check_wrong_if'], null]]);
    expect(pageOf(every, '2026-12-28').days.map(({ label }) => label)).toEqual(['Mon Dec 28: Check', 'Tue Dec 29: Check', 'Wed Dec 30: Check', 'Thu Dec 31: Check', 'Fri Jan 1: Plan ended']);
    // A day of a newer server that this build has no word for is drawn as an empty one, never as a mark without a name.
    expect(pageOf(withWeeks([['2026-12-28', ['a_new_one', '', 'check_quiet', '', 'closed'], 'quiet']]), '2026-12-28').days.map(({ mark, label }) => [mark, label])).toEqual([[null, null], [null, null], ['check', 'Wed Dec 30: Check'], [null, null], ['closed', 'Fri Jan 1: Closed']]);
  });
  it('what the player did, in the order it was done, each once; nothing is said as that, and an answer that could not be read is left out', () => {
    expect(['2026-12-21', '2026-12-28'].map((week) => pageOf(W.quiet, week).did)).toEqual([['You followed the plan on Tuesday.'], ['Nothing this week.']]);
    expect(pageOf(W.notes_answers, '2026-12-28').did).toEqual(['You marked my update as not useful.', 'You kept following.', 'You asked for another check.']);
    expect(pageOf(W.ended_player, '2026-12-28').did).toEqual(['You stopped following.']);
    expect(['2026-12-21', '2026-12-28'].map((week) => pageOf(W.notes_unread, week).did)).toEqual([null, null]);
    const did = (codes) => pageOf(withWeeks([['2026-12-28', ['', '', '', '', ''], 'no_check', { did: codes.map((code) => ({ day: '2026-12-29', code })) }]]), '2026-12-28').did;
    expect(did(['useful', 'keep', 'keep'])).toEqual(['You marked my update as useful.', 'You kept following.']);
    // An act the app has no words for yet is not a hole, and is not nothing: alone it is left out, as one that could not be read.
    expect([did(['something_new', 'keep']), did(['something_new']), did([])]).toEqual([['You kept following.'], null, ['Nothing this week.']]);
  });
  it('where older answers are kept but were not read, the weeks they can be from say so in the place of nothing', () => {
    const OLDER = 'Older answers are kept with the plan, but not shown here.';
    expect(W.notes_older.panel.notes.weeks.map(({ week }) => pageOf(W.notes_older, week).did)).toEqual([['You followed the plan on Tuesday.', OLDER], [OLDER], [OLDER], ['Nothing this week.'], ['Nothing this week.']]);
  });
  it('"My next check" stands on the running week alone', () => {
    const next = (world) => world.panel.notes.weeks.map(({ week }) => pageOf(world, week).next);
    expect([next(W.quiet), next(W.weeks).at(-1), next(W.overdue), next(W.before_off), next(W.ended_test)]).toEqual([[null, 'My next check is Thu Jan 7.'], 'My next check is Tue Feb 2.', [null, null, null], [null], [null, null]]);
  });
  it('the box says that it is kept', () => expect(pageOf(W.quiet, '2026-12-28').foot).toEqual({ lead: 'Saved with this plan.', text: '' }));
});

it('every page of every example: five days, one or two sentences, none twice, a next check on one page at most, and no hole', () => {
  let pages = 0;
  for (const [name, world] of Object.entries(W)) {
    const weeks = world.panel.notes?.weeks ?? [];
    const read = weeks.map(({ week }) => pageOf(world, week));
    pages += read.length;
    expect(read.filter((page) => page.next !== null).length, name).toBeLessThanOrEqual(1);
    for (const page of read) {
      expect(page.days.map((day) => day.name), name).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
      expect(page.lines.length, name).toBeLessThanOrEqual(2);
      expect([new Set(page.lines).size, new Set(page.did).size], name).toEqual([page.lines.length, page.did?.length ?? 0]);
      expect(JSON.stringify(page), name).not.toMatch(/undefined|NaN|Invalid/);
    }
  }
  expect(pages).toBeGreaterThan(140);
});
