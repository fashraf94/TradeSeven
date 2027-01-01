// src/components/CommandCenter/hub/monitorModel.test.js
//
// Monitoring in tabs — what the row, the head, the words around the agent and the Plan tab's slides say (monitorModel.js), on the server's own
// answers as an invited player is sent them (__fixtures__/monitoringAnswers.json, read through the service). The sentences are typed out here
// from the approved pages, never taken from the words file, so a line put in the wrong place is seen.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { agentOf, MONITOR_COPY } from './monitorCopy';
import {
  besideOf, builtSlideOf, buttonsOf, checkSlideOf, doneLineOf, followedDayOf, headOf, ideaSlideOf, isBefore, isKept, marketDaysOn, mindOf, nextCheckOf, partLineOf, partsOf, patternLeadOf, patternLineOf, planSlidesOf, priceSlideOf, rowStateOf, shortDay, tabsOf, tenthsText, wrongSlideOf,
} from './monitorModel';
import { openingOf } from './planBoardModel';

const { worlds: W, answers: A } = await readWorlds(service, net);
const NAMES = Object.keys(W);
const STOCK = 'Quanta Services';
const OWN_WORDS = '"Data centers are running short of power."';
const NO_SOURCE = `No source yet shows this part of the idea: ${OWN_WORDS}`;
/** A paragraph as it reads. */
const read = ({ lead, text }) => [lead, text].filter(Boolean).join(' ');
const readAll = (lines) => lines.map(read);
const check = (name, archetype = 'Trend Follower') => checkSlideOf({ ...W[name], archetype });
const answer = (name, id) => check(name).answers.find((one) => one.id === id);
const mind = (name) => Object.fromEntries(mindOf(W[name]).map((one) => [one.id, one]));
/** The same example with a part of its panel changed: for a rule none of the examples meets. */
const changed = (name, over) => ({ ...W[name], panel: { ...W[name].panel, ...over } });
/** The same example with some of its calendar's days gone, by their codes: a plan that is older than the calendar. */
const without = (name, ...codes) => { const { calendar } = W[name].panel; return changed(name, { calendar: { ...calendar, days: calendar.days.filter((d) => !codes.includes(d.code)) } }); };

describe('the row', () => {
  it.each([
    ['before_off', 'Not checked yet', 'waits', null], ['before_on', 'Not checked yet · first check Dec 30', 'waits', 'Wed Dec 30'], ['before_due', 'Not checked yet · first check Dec 30', 'waits', 'Wed Dec 30'],
    ['quiet', 'Checked Dec 30 · quiet', 'holds', 'Thu Jan 7'], ['read_through', 'Checked Dec 30 · something to read', 'holds', 'Thu Jan 7'], ['strained', 'Strained · your call', 'strained', 'Thu Dec 31'],
    ['strained_calm', 'Strained · your call', 'strained', 'Mon Jan 4'], ['gap', 'Checked Dec 30 · could not read everything', 'unsure', 'Thu Dec 31'], ['silent', 'Checked Jan 4 · quiet', 'holds', 'Thu Jan 7'],
    ['overdue', 'Checked Dec 30 · quiet', 'holds', 'Next check is due.'], ['unreadable', null, 'unsure', 'Thu Jan 7'], ['weeks', 'Checked Jan 25 · quiet', 'holds', 'Tue Feb 2'],
  ])('%s: "%s"', (name, line, dot, next) => {
    const { row, panel } = W[name];
    expect([rowStateOf(row), rowStateOf(row, panel), nextCheckOf(row.check), nextCheckOf(panel.check)]).toEqual([{ line, dot }, { line, dot }, next, next]);
  });
  it.each([['ended_test', 'It ended on Dec 30', 'broken', 'Ended Dec 30'], ['ended_player', 'You stopped following it on Dec 31', 'over', 'Ended Dec 31']])('%s: the row\'s own ready line, the same before its panel came and after; how it ended is the dot', (name, line, dot, ended) => {
    const { row, panel } = W[name];
    expect([rowStateOf(row), rowStateOf(row, panel), nextCheckOf(row.check), nextCheckOf(panel.check)]).toEqual([{ line, dot }, { line, dot }, null, null]);
    // A row that was read before the end has no line for it yet: the open panel's day.
    expect(rowStateOf({ ...row, ended: null }, panel)).toEqual({ line: ended, dot });
  });
  it('a first check that is due and has no day says that it is due; a row that was sent no check says nothing, and guesses nothing', () => {
    const { row } = W.before_on;
    expect(rowStateOf({ ...row, check: { ...row.check, next: { day: null, words: null, due: true } } })).toEqual({ line: 'Not checked yet · first check due', dot: 'waits' });
    expect([rowStateOf({ ...row, check: null }), nextCheckOf(null)]).toEqual([{ line: null, dot: 'unsure' }, null]);
  });
});

describe('the head', () => {
  it.each([
    ['before_off', 'Not checked yet', null, null],
    ['before_on', 'Not checked yet. The first check is due Wed Dec 30.', null, null],
    ['quiet', 'Nothing is going wrong. One part of the idea still has no source.', 'Checked Wed Dec 30 · next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['parts_shown', 'Nothing is going wrong.', 'Checked Wed Dec 30 · next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['parts_both_open', 'Nothing is going wrong. Neither part of the idea has a source yet.', 'Checked Wed Dec 30 · next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['read_through', 'There is news that touches the idea. Nothing is going wrong.', 'Checked Wed Dec 30 · next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['strained', 'Something counts against the idea. It is your call.', 'Checked Wed Dec 30 · next check Thu Dec 31', 'Next check Thu Dec 31'],
    ['strained_calm', 'Checked Thu Dec 31. Nothing new. Still strained.', 'Next check Mon Jan 4', 'Next check Mon Jan 4'],
    ['gap', 'This check could not read everything. Nothing has changed.', 'Checked Wed Dec 30 · next check Thu Dec 31', 'Next check Thu Dec 31'],
    ['silent', 'Checked Mon Jan 4', 'Next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['overdue', 'Nothing is going wrong. One part of the idea still has no source.', 'Checked Wed Dec 30', null],
    ['unreadable', null, 'Next check Thu Jan 7', 'Next check Thu Jan 7'],
    ['ended_test', 'The plan ended. What would prove the idea wrong has happened.', 'Ended Dec 30', null],
    ['ended_player', `You stopped following ${STOCK}.`, 'Ended Dec 31', null],
  ])('%s: "%s"', (name, now, days, next) => {
    const { row, panel } = W[name];
    expect(headOf(panel, row, STOCK)).toEqual({ now, days, next, dot: rowStateOf(row, panel).dot });
  });
  it('a strained plan stays the player\'s call, whatever a later check found', () => {
    const { row } = W.strained_calm;
    const now = (head) => headOf({ ...W.strained_calm.panel, head }, row, STOCK).now;
    expect(['quiet', 'quiet_open', 'silent', 'read_through_open', 'data_gap'].map(now)).toEqual([
      'Checked Thu Dec 31. Nothing new. Still strained.', 'Checked Thu Dec 31. Nothing new. Still strained.', 'Checked Thu Dec 31. Nothing new. Still strained.',
      'Something counts against the idea. It is your call.', 'This check could not read everything. Nothing has changed.',
    ]);
  });
  it('before the first check, when no check is coming or its day has passed: no day is named', () => {
    const { row, panel } = W.before_on;
    expect(headOf({ ...panel, check: { ...panel.check, next: { day: null, words: null, due: true } } }, row, STOCK)).toEqual({ now: 'Not checked yet · first check due', days: null, next: null, dot: 'waits' });
  });
  it('a plan that ended for a reason we do not know says its day, once', () => {
    const { row, panel } = W.ended_test;
    expect(headOf({ ...panel, ended: { ...panel.ended, reason: 'something_new' } }, row, STOCK)).toMatchObject({ now: 'Ended Dec 30', days: null });
  });
});

describe('the idea\'s slide', () => {
  const SELLS = 'Data centers need new power lines, and Quanta is hired to build them.';
  const [SHOWN, REACHES] = ['What has to be true. Shown by a source.', `How it reaches ${STOCK}. Supported by a source.`];
  const [RIGHT, DEMAND, QUESTION] = [`If you are right, ${STOCK} does more business.`, `If demand goes up, ${STOCK} does more business.`, 'Will the backlog keep growing?'];
  it.each([
    ['quiet', RIGHT, `You said ${OWN_WORDS}`, 'Thin', [['Still open', NO_SOURCE], ['Has a source', REACHES]], 'premise', SELLS],
    ['parts_shown', RIGHT, `You said ${OWN_WORDS}`, 'Well supported', [['Has a source', SHOWN], ['Has a source', REACHES]], 'company', SELLS],
    ['parts_stale', RIGHT, `You said ${OWN_WORDS}`, 'Thin', [['Has a source', 'What has to be true. Shown, but the source is old.'], ['Has a source', REACHES]], 'company', SELLS],
    ['parts_unconfirmed', RIGHT, `You said ${OWN_WORDS}`, 'Supported', [['Still open', NO_SOURCE], ['Has a source', REACHES]], 'premise', SELLS],
    ['parts_second_open', QUESTION, null, 'Thin', [['Has a source', SHOWN], ['Still open', `How it reaches ${STOCK}. Not supported yet.`]], 'link', null],
    ['parts_both_open', QUESTION, null, 'Thin', [['Still open', NO_SOURCE], ['Still open', `How it reaches ${STOCK}. Not supported yet.`]], 'premise', null],
    ['parts_one', `If more power lines get built and repaired, ${STOCK} sells more.`, null, 'Well supported', [['Has a source', REACHES]], 'company', SELLS],
    ['words_area', DEMAND, 'Your direction: "Companies that build power lines."', 'Well supported', [['Has a source', REACHES]], 'company', W.words_area.row.sells],
    ['parts_none', QUESTION, null, 'Well supported', [], null, null],
    ['older', DEMAND, `Your direction: ${OWN_WORDS}`, 'Thin', [['Still open', NO_SOURCE], ['Has a source', REACHES]], 'premise', null],
  ])('%s: headed "%s", and above it %s', (name, heading, above, levelWord, parts, first, sells) => {
    const slide = ideaSlideOf(W[name]);
    expect([slide.heading, slide.above, slide.levelWord, slide.parts.map((part) => [part.badge, read(part.line)]), slide.first, slide.sells && read(slide.sells)]).toEqual([heading, above, levelWord, parts, first, sells]);
    // The company closes its pictures, by the name every sentence has.
    expect([slide.pictures.at(-1), slide.door]).toEqual([{ id: 'building-crews', label: STOCK }, `Open the ${STOCK} plan`]);
  });
  it('before a press: an open part, wherever it stands; else what the company sells; else the first part; else nothing', () => {
    const first = (name, sells, over) => { const { row, panel } = changed(name, over); return ideaSlideOf({ row: { ...row, sells }, panel }).first; };
    expect([first('quiet', SELLS), first('parts_second_open', SELLS), first('parts_shown', SELLS), first('parts_one', SELLS), first('parts_none', SELLS)]).toEqual(['premise', 'link', 'company', 'company', 'company']);
    expect([first('quiet', null), first('parts_second_open', null), first('parts_shown', null), first('parts_one', null), first('parts_none', null)]).toEqual(['premise', 'link', 'premise', 'link', null]);
    // Parts that could not be read leave the company's line, or nothing.
    expect([first('quiet', SELLS, { parts: null }), first('quiet', null, { parts: null })]).toEqual(['company', null]);
  });
  it('a plan with no part and no line on its company says its own test in their place, and nothing without a test; for parts that were not read neither', () => {
    const { row, panel } = W.parts_none;
    const alone = (one) => { const { alone: line } = ideaSlideOf(one); return line && read(line); };
    expect(alone(W.parts_none)).toBe('The plan\'s own test: Quanta\'s backlog of signed work shrinks in its next report.');
    expect([alone({ row, panel: { ...panel, test: null } }), alone({ row, panel: { ...panel, parts: null } }), alone({ row: { ...row, sells: SELLS }, panel }), alone(W.older), alone(W.parts_one)]).toEqual([null, null, null, null, null]);
  });
  it('a long thought is cut above the heading, as the open part and beside the agent, each as the board\'s row cuts it', () => {
    const { row, panel, today } = W.words_long;
    const slide = ideaSlideOf({ row, panel });
    const quote = openingOf(row, { most: 140 }).said.replace('You said ', '');
    expect([slide.above, read(slide.parts[0].line)]).toEqual([`You said ${quote}`, `No source yet shows this part of the idea: ${quote}`]);
    expect(read(mindOf({ row, panel, today }).find((one) => one.id === 'open').line)).toBe(read(slide.parts[0].line));
    expect([row.direction.length > 480, quote.length > 120 && quote.length <= 143, quote.endsWith('\u2026"')]).toEqual([true, true, true]);
  });
  it('what the company sells is the row\'s own line: an older plan has none and says none, though the panel sends one with the second part', () => {
    const { row, panel } = W.older;
    expect([row.sells, row.idea, panel.parts.link.sells]).toEqual([null, SELLS, SELLS]);
    expect(JSON.stringify(ideaSlideOf({ row, panel }))).not.toContain(SELLS);
  });
  it('a plan that is headed by its stored line does not say that line a second time as the company\'s', () => {
    const slide = ideaSlideOf({ row: { ...W.quiet.row, cameFrom: { kind: 'company', offerId: null } }, panel: W.quiet.panel });
    expect([slide.heading, slide.above, slide.sells, read(slide.parts[1].line)]).toEqual([SELLS, null, null, REACHES]);
  });
  it('an open first part without the player\'s own words is said by its name and its state, by both of its states', () => {
    const [premise] = partsOf(W.quiet.panel, STOCK);
    const [unconfirmed] = partsOf(W.parts_unconfirmed.panel, STOCK);
    expect([premise, unconfirmed].map((part) => read(partLineOf(part)))).toEqual(['What has to be true. Not shown yet.', 'What has to be true. Not confirmed.']);
  });
  it('a part in a state this build has no words for is not known, and is never said by half', () => {
    const { parts } = W.quiet.panel;
    const [, link] = partsOf({ ...W.quiet.panel, parts: { ...parts, link: { ...parts.link, state: 'a_new_state' } } }, STOCK);
    expect([link.state, read(partLineOf(link))]).toEqual([null, `How it reaches ${STOCK}. Not known this time`]);
  });
  it('neither the plan\'s stored line for an open part nor its claim is ever said', () => {
    const { row, panel } = changed('quiet', { parts: { ...W.quiet.panel.parts, premise: { ...W.quiet.panel.parts.premise, line: 'NO SOURCE SHOWS IT', claim: 'condition' } } });
    const all = JSON.stringify([ideaSlideOf({ row, panel }), checkSlideOf({ row, panel, archetype: 'X' }), mindOf({ row, panel, today: W.quiet.today }), headOf(panel, row, STOCK)]);
    expect(all).not.toMatch(/NO SOURCE SHOWS IT|condition/);
  });
  it('a plan without a sentence for its idea is headed by the slide\'s own name; a level that could not be read is not said', () => {
    expect(ideaSlideOf({ row: { ...W.parts_none.row, idea: null }, panel: W.not_read.panel })).toMatchObject({ heading: 'The idea', level: null, levelWord: null });
  });
});

describe('the last check, in three answers', () => {
  const NOTHING = 'Nothing in the news touches what could go wrong.';
  it.each([
    ['before_off', 'Not checked yet', 'waits', ['It reads the news against what could go wrong.'], null, null],
    ['before_on', 'Wed Dec 30', 'waits', ['It reads the news against what could go wrong.'], 'Not checked yet', null],
    ['quiet', 'No', 'holds', [NOTHING, 'Nothing new on PWR since you followed it.'], 'Holding', 'was Not checked yet'],
    ['read_through', 'No', 'holds', ['A new item may relate to your reason: Data centers ask utilities for new lines, powerwatch.example, Tuesday, December 29.'], 'Holding', 'was Not checked yet'],
    ['strained', 'Closer to it', 'strained', ['A new item may go against your reason: A utility puts two power line projects on hold, powerwatch.example, Tuesday, December 29.', 'One article never ends a plan.'], 'Strained', 'was Not checked yet'],
    ['strained_calm', 'Closer to it', 'strained', ['Nothing new on PWR since the last check on Wednesday, December 30, 2026.', 'One article never ends a plan.'], 'Strained', null],
    ['gap', 'Not known this time', 'unknown', ['We could not read the news on PWR for this check. We will check again on the next market day.'], null, null],
    ['early', 'No', 'holds', [NOTHING, `Why now: ${STOCK} fell 5.2% on Tuesday, an unusual move for it.`, 'PWR moved -5.2% on Tuesday, December 29. Its sector fund moved -0.4% and the market +0.2%.'], 'Holding', 'was Not checked yet'],
    ['silent', 'No', 'holds', [NOTHING], 'Holding', null],
    ['unreadable', 'Not known this time', 'unknown', [], 'Holding', null],
    ['price_test_stopped', 'No', 'holds', [NOTHING, 'Nothing new on PWR since you followed it.', 'We can no longer test your price wrong-if on PWR. A change to its shares means we cannot restate your level exactly.'], 'Holding', 'was Not checked yet'],
    ['ended_test', 'Yes, the plan has ended', 'broken', ['PWR closed at $396.40 on Wednesday, December 30, under your wrong-if level of $399.28. This plan has ended.'], 'Broken', 'was Not checked yet'],
    // a line that says a check will come again is not so once the plan has ended
    ['ended_player', 'Not known this time', 'unknown', [], null, null],
  ])('%s: "Is anything going wrong?" "%s"', (name, say, mood, lines, words, was) => {
    const one = answer(name, 'wrong');
    expect([one.ask, one.say, one.mood, readAll(one.lines), one.health.words, one.health.was]).toEqual(['Is anything going wrong?', say, mood, lines, words, was]);
  });
  it.each([
    ['before_off', 'Not checked yet', ['It shows which parts of the idea have a source, and which do not.'], '1 of 2 parts'],
    ['before_on', 'Wed Dec 30', ['It shows which parts of the idea have a source, and which do not.'], '1 of 2 parts'],
    ['before_one', 'Not checked yet', ['It shows which parts of the idea have a source, and which do not.'], null],
    ['quiet', 'No change', ['One part has a source. The other is still open.'], '1 of 2 parts'],
    ['parts_shown', 'No change', ['Every part of the idea has a source.'], '2 of 2 parts'],
    ['parts_both_open', 'No change', ['Neither part of the idea has a source yet.'], '0 of 2 parts'],
    // one part: its state alone, no count, and never "every part"
    ['parts_one', 'No change', [`How it reaches ${STOCK}. Supported by a source.`], null],
    // no part: the plan's open question
    ['parts_none', 'No change', ['The open question: Will the backlog keep growing?'], null],
  ])('%s: "Is the idea more true or less true?" "%s"', (name, say, lines, count) => {
    const one = answer(name, 'truer');
    expect([one.ask, one.say, readAll(one.lines), one.count]).toEqual(['Is the idea more true or less true?', say, lines, count]);
  });
  it('the day of a price move is said by its weekday for a week, as the approved line has it, and then by its date: a weekday names one day', () => {
    const why = (today) => readAll(checkSlideOf({ ...W.early, today, archetype: 'X' }).answers[0].lines)[1];
    expect(['2026-12-29', '2027-01-04', '2027-01-05'].map(why)).toEqual(['Tuesday', 'Tuesday', 'Tue Dec 29'].map((day) => `Why now: ${STOCK} fell 5.2% on ${day}, an unusual move for it.`));
  });
  it('a plan with no part draws one open part and says its open question, before the first check as well; a plan without a question draws it and says nothing', () => {
    const { row, panel } = W.parts_none;
    const truer = (one) => { const { say, parts, lines, count } = checkSlideOf({ ...one, archetype: 'X' }).answers[1]; return [say, parts.map((part) => part.open), readAll(lines), count]; };
    const waits = { ...W.before_on.panel, parts: panel.parts };
    expect(truer(W.parts_none)).toEqual(['No change', [true], ['The open question: Will the backlog keep growing?'], null]);
    expect(truer({ row, panel: waits })).toEqual(['Wed Dec 30', [true], ['The open question: Will the backlog keep growing?'], null]);
    expect([truer({ row: { ...row, idea: null }, panel }), truer({ row: { ...row, idea: '' }, panel: waits })]).toEqual([['No change', [true], [], null], ['Wed Dec 30', [true], [], null]]);
    // Not read is not none, before the first check and after it.
    expect(truer({ row, panel: { ...waits, parts: null } })).toEqual(['Wed Dec 30', [], ['It shows which parts of the idea have a source, and which do not.'], null]);
    expect(truer({ row, panel: { ...panel, parts: null } })).toEqual(['Not known this time', [], [], null]);
  });
  it('the parts that could not be read are not known, which is not the same as a plan that has none', () => {
    const slide = checkSlideOf({ ...changed('quiet', { parts: null }), archetype: 'X' });
    expect(slide.answers[1]).toMatchObject({ say: 'Not known this time', mood: 'unknown', lines: [], count: null });
  });
  it.each([
    ['quiet', 'Waiting', true, false], ['before_off', 'Found', false, true], ['weeks', 'Nothing yet', true, false], ['price_split_since', 'Not judged', true, false], ['diversifier', 'Nothing yet', true, false],
  ])('%s: "Is there something worth a new plan?" the archetype\'s own word, line and every label, "%s"', (name, say, replay, isFound) => {
    const { scan } = W[name].panel;
    const one = answer(name, 'worth');
    expect([one.ask, one.say, one.replay, one.isFound, one.labels, readAll(one.lines).at(-1)]).toEqual(['Is there something worth a new plan?', say, replay, isFound, scan.labels, scan.line]);
  });
  it('before the first check it also says what will be looked for, by the archetype\'s name; after it, not', () => {
    expect([readAll(check('before_on', 'Diversifier').answers[2].lines)[0], answer('quiet', 'worth').lines.length]).toEqual(['Diversifier looks for its pattern on the chart.', 1]);
  });
  it('an archetype with no pattern, a player without one, and a night that could not be read are three different things', () => {
    expect(['no_family', 'no_archetype', 'scan_not_read', 'not_read'].map((name) => { const one = answer(name, 'worth'); return [one.say, readAll(one.lines), one.replay]; })).toEqual([
      [null, ['Your agent\'s archetype has no pattern to show here yet.'], false], [null, ['Your agent has no archetype yet, so there is no pattern to show.'], false], ['Not known this time', [], false], ['Not known this time', [], false],
    ]);
  });
  it('its heading: the first check\'s, the last check\'s, and the slide\'s own name for an ended plan, which has no third answer', () => {
    expect(['before_on', 'quiet', 'ended_test', 'ended_player'].map((name) => [check(name).title, check(name).answers.map((one) => one.id)])).toEqual([
      ['The first check answers three questions.', ['wrong', 'truer', 'worth']], ['The last check, in three answers', ['wrong', 'truer', 'worth']], ['Last check', ['wrong', 'truer']], ['Last check', ['wrong', 'truer']],
    ]);
  });
  it('"Was this useful?" is asked under the last check\'s own update alone, and keeps what was said', () => {
    expect(['quiet', 'before_on', 'silent', 'ended_test'].map((name) => check(name).mark)).toEqual([{ given: null }, null, null, { given: null }]);
    expect(checkSlideOf({ row: W.quiet.row, panel: A.marked.panel, archetype: 'X' }).mark).toEqual({ given: 'useful' });
    expect(checkSlideOf({ row: W.quiet.row, panel: A.marked_not_useful.panel, archetype: 'X' }).mark).toEqual({ given: 'not_useful' });
    // One that has no word here, of a newer server, was given all the same: it is not asked for again.
    const { panel } = A.marked;
    expect(checkSlideOf({ row: W.quiet.row, panel: { ...panel, update: { ...panel.update, mark: 'a_new_one' } }, archetype: 'X' }).mark).toBeNull();
  });
  it('an older update is never said to be the last check\'s answer', () => {
    const old = W.quiet.panel.update.line.text;
    const { row, panel } = changed('silent', { update: { ...W.quiet.panel.update, current: false, early: true, why: W.early.panel.update.why } });
    expect(readAll(checkSlideOf({ row, panel, archetype: 'X' }).answers[0].lines)).toEqual([NOTHING]);
    expect(JSON.stringify(checkSlideOf({ row, panel, archetype: 'X' }))).not.toContain(old);
  });
});

describe('what the player can do', () => {
  const words = (name) => buttonsOf(W[name].panel).map((b) => (b.primary ? `*${b.word}` : b.word));
  it.each([
    ['before_off', ['Stop following']], ['before_on', ['Check again', 'Stop following']], ['quiet', ['*Keep following', 'Check again', 'Stop following']],
    ['strained', ['Keep following', 'Check again', 'Stop following']], ['silent', ['Check again', 'Stop following']], ['ended_test', ['See why', 'Start a new idea']], ['ended_player', ['See why', 'Start a new idea']],
  ])('%s: %j', (name, buttons) => expect(words(name)).toEqual(buttons));
  it.each([
    ['kept', 'You kept following. Next check Thu Jan 7.'], ['kept_no_next', 'You kept following.'], ['asked', 'Asked. Shadow looks again at the next check.'], ['asked_already', 'Already asked. It runs at the next check.'],
    ['asked_too_soon', 'You can ask again from Tue Jan 5.'], ['asked_off', 'Checks are switched off right now. Nothing was asked.'], ['marked', null], ['stopped', `You stopped following ${STOCK}.`],
  ])('after "%s": "%s"', (name, line) => expect(doneLineOf(A[name].done, { panel: A[name].panel, stock: STOCK, agent: agentOf('Shadow') })).toBe(line));
  it('an answer that was kept takes the buttons\' place; a check that was not asked for does not', () => {
    const kept = (name) => isKept(A[name].done);
    expect(['kept', 'kept_no_next', 'asked', 'marked', 'stopped'].map(kept)).toEqual([true, true, true, true, true]);
    expect([['asked_already', 'asked_too_soon', 'asked_off'].map(kept), isKept(null)]).toEqual([[false, false, false], false]);
  });
  it('beside them: that a check is due when it has no day, and that a strained plan is looked at every market day', () => {
    expect(['quiet', 'overdue', 'strained', 'before_off', 'ended_test'].map((name) => besideOf(W[name].panel, agentOf('Shadow')))).toEqual([[], ['Next check is due.'], ['While strained, Shadow looks again every market day.'], [], []]);
  });
});

describe('the words around the agent', () => {
  it('each only when its fact was sent, in the drawing\'s order, and each leads to where it stands', () => {
    expect(mindOf(W.quiet).map((one) => [one.word, read(one.line), one.to])).toEqual([
      ['Still open', NO_SOURCE, { tab: 'dig' }], [`${STOCK}' report`, 'Expected Fri Feb 19.', { tab: 'calendar', day: '2027-02-19', key: '2027-02-19 report PWR' }], ['The plan\'s test', 'Quanta\'s backlog of signed work shrinks in its next report.', { tab: 'plan', slide: 'wrong' }],
      ['Eaton', 'Its report is expected Fri Jan 29.', { tab: 'calendar', day: '2027-01-29', key: '2027-01-29 report ETN' }], ['6 headlines', 'All read for the last check.', { tab: 'plan', slide: 'check', answer: 'wrong' }], ['Waiting', W.quiet.panel.pattern.now.step.line, { tab: 'plan', slide: 'check', answer: 'worth' }],
    ]);
  });
  it('a company around it: its report is "expected" only where the calendar says that of its day; any other day is said as it is', () => {
    const said = (world) => read(mindOf(world).find(({ id }) => id === 'around').line);
    // Eaton's day is only expected in the first example, and set in the others.
    expect(['quiet', 'due', 'weeks'].map((name) => said(W[name]))).toEqual(['Its report is expected Fri Jan 29.', 'It reports Fri Jan 29.', 'It reports Fri Jan 29.']);
    // It is the lit company's own day that counts: in "due" the next one after Eaton is only expected.
    expect(said({ ...W.due, today: '2027-01-30' })).toBe('Its report is expected Tue Feb 9.');
    const { calendar } = W.quiet.panel;
    const eaton = (expected) => changed('quiet', { calendar: { ...calendar, days: calendar.days.map((d) => (d.symbol === 'ETN' ? { ...d, expected } : d)) } });
    expect([true, false, null, undefined].map((expected) => said(eaton(expected)))).toEqual(['Its report is expected Fri Jan 29.', 'It reports Fri Jan 29.', 'It reports Fri Jan 29.', 'It reports Fri Jan 29.']);
  });
  it('the archetype\'s word: the line of the step it waits for, or the name of the pattern it found, or the scan\'s whole line; and every label beside it', () => {
    const of = (one) => { const { line, labels } = mindOf(one).find(({ id }) => id === 'scan'); return [read(line), labels]; };
    const { before_off: found, replay_reached: breakout, diversifier: second } = W;
    expect(of(found)).toEqual(['Trend Follower, Pullback and Resume', found.panel.scan.labels]);
    expect(of(breakout)).toEqual([breakout.panel.pattern.now.step.line, breakout.panel.scan.labels]);
    expect(of(second)[1]).toEqual(['Look only', 'No results shown yet']);
    // nothing to name: the scan's own line stands whole, whatever its length
    expect(of(changed('quiet', { pattern: { ...W.quiet.panel.pattern, now: null } }))[0]).toBe(W.quiet.panel.scan.line);
    expect(of(changed('quiet', { pattern: null }))[0]).toBe(W.quiet.panel.scan.line);
    // a pattern that is not whole is not named as if it were
    expect(of(changed('quiet', { pattern: { ...W.quiet.panel.pattern, now: { ...W.quiet.panel.pattern.now, step: null } } }))[0]).toBe(W.quiet.panel.scan.line);
  });
  it('a word that holds a company\'s name can be said with its symbol, and no other word has a second form', () => {
    expect(mindOf(W.quiet).map((one) => [one.id, one.short])).toEqual([['open', null], ['report', 'PWR\'s report'], ['test', null], ['around', 'ETN'], ['headlines', null], ['scan', null]]);
    expect(mindOf(W.quiet).filter((one) => one.id !== 'scan').every((one) => one.labels.length === 0)).toBe(true);
  });
  it('an open second part is said by its name; with every part shown there is no "Still open"', () => {
    expect([read(mind('parts_second_open').open.line), mind('parts_shown').open, mind('parts_none').open]).toEqual([`How it reaches ${STOCK}. Not supported yet.`, undefined, undefined]);
  });
  it('the headlines: one of them, and none said for a list that was cut, for none, for no reading, and for an older update', () => {
    expect(mind('one_headline').headlines.word).toBe('1 headline');
    for (const name of ['many_headlines', 'gap', 'no_reading', 'silent', 'before_on']) expect(mind(name).headlines, name).toBeUndefined();
  });
  it('a report that has passed leads nowhere, and one of today still does', () => {
    const at = (today, id) => mindOf({ ...W.quiet, today }).find((one) => one.id === id)?.to.day;
    expect([at('2027-02-19', 'report'), at('2027-02-20', 'report')]).toEqual(['2027-02-19', undefined]);
    // around it, the next one takes its place
    expect([at('2027-01-29', 'around'), at('2027-01-30', 'around'), at('2027-02-10', 'around')]).toEqual(['2027-01-29', '2027-02-09', undefined]);
  });
  it('a night that was not read has no word of the archetype\'s', () => {
    for (const name of ['scan_not_read', 'no_family', 'not_read', 'ended_test']) expect(mind(name).scan, name).toBeUndefined();
  });
});

describe('what proves it wrong', () => {
  const NOT_AHEAD = 'Report dates further ahead are not read yet.';
  const TEST = 'The plan\'s own test: Quanta\'s backlog of signed work shrinks in its next report.';
  it.each([
    ['quiet', { kind: 'report', day: '2027-02-19', label: `${STOCK} reports`, under: 'expected Feb 19' }, { days: '50 days', unit: 'until its next report' }, [`${TEST} No set day. Each check looks for it.`]],
    ['weeks', { kind: 'report', day: '2027-02-19', label: `${STOCK} reports`, under: 'Fri Feb 19' }, { days: '21 days', unit: 'until its next report' }, [`${TEST} No set day. Each check looks for it.`]],
    ['test_date', { kind: 'answer', day: '2027-01-29', label: 'Answer by Fri Jan 29', under: null }, { days: '29 days', unit: 'until the answer' }, ['The plan\'s own test: No new contract for a power line is named by then.']],
    ['test_date_passed', { kind: 'answer', day: '2026-12-28', label: null, under: 'Mon Dec 28' }, null, ['The plan\'s own test: No new contract for a power line is named by then. Its answer was due Mon Dec 28.']],
    // while checks are off nothing looks for it
    ['before_off', null, null, [`${TEST} No set day.`, NOT_AHEAD]],
    // read by the research alone, and by both: no more than that is known
    ['no_report_known', null, null, [`${TEST} No set day. Each check looks for it.`, NOT_AHEAD]],
    // read by the nightly job, which looks three months ahead
    ['no_report_date', null, null, [`${TEST} No set day. Each check looks for it.`, `No report date yet for ${STOCK}.`]],
    // the calendar was not read: nothing is said of a report
    ['not_read', null, null, [`${TEST} No set day. Each check looks for it.`]],
    ['ended_test', { kind: 'ended', day: '2026-12-30', label: 'Ended Dec 30', under: null }, null, ['The plan\'s own test: The price falls 8% from the last close.']],
  ])('%s', (name, end, count, lines) => {
    const slide = wrongSlideOf(W[name]);
    expect([slide.title, slide.end, slide.count, readAll(slide.lines)]).toEqual(['What would prove it wrong', end, count, lines]);
  });
  it('"Answer by" stands until its day is over, whatever the panel said when it was read; then the day stands alone, and the words say it was due', () => {
    const at = (today) => { const { end, count, lines } = wrongSlideOf({ ...W.test_date, today }); return [end.label, end.under, count?.days ?? null, ...readAll(lines)]; };
    const test = 'The plan\'s own test: No new contract for a power line is named by then.';
    expect(W.test_date.panel.test.answerBy.passed).toBe(false);
    expect(['2027-01-28', '2027-01-29', '2027-01-30'].map(at)).toEqual([['Answer by Fri Jan 29', null, '1 day', test], ['Answer by Fri Jan 29', null, null, test], [null, 'Fri Jan 29', null, `${test} Its answer was due Fri Jan 29.`]]);
  });
  it('by both readers, a missing date claims no more than the research read', () => {
    expect(W.no_report_known.panel.calendar.reports.by).toBe('both');
    expect(W.before_off.panel.calendar.reports.by).toBe('research');
    expect(W.no_report_date.panel.calendar.reports.by).toBe('nightly');
  });
  it('a company the sources do not cover is said to be that', () => {
    const { calendar } = W.no_report_date.panel;
    const { row, panel, today } = changed('no_report_date', { calendar: { ...calendar, noDate: calendar.noDate.map((one) => ({ ...one, why: 'not_covered' })) } });
    expect(readAll(wrongSlideOf({ row, panel, today }).lines)[1]).toBe(MONITOR_COPY.wrong.notCovered(STOCK));
  });
  it('of a report without a day for a reason, or by a reader, that has no words here, nothing is said', () => {
    const { calendar } = W.no_report_date.panel;
    const [own] = calendar.noDate;
    const says = (why, by) => { const { row, panel, today } = changed('no_report_date', { calendar: { ...calendar, reports: { ...calendar.reports, by }, noDate: [{ ...own, why }] } }); return readAll(wrongSlideOf({ row, panel, today }).lines).slice(1); };
    expect([says('none', 'nightly'), says('none', 'research'), says('none', 'both'), says('not_read', null), says('not_covered', 'nightly')]).toEqual([[`No report date yet for ${STOCK}.`], [NOT_AHEAD], [NOT_AHEAD], [NOT_AHEAD], [`No report calendar lists ${STOCK}.`]]);
    expect([says('a_new_one', 'nightly'), says('none', 'a_new_one'), says('none', null)]).toEqual([[], [], []]);
  });
  it('the day itself, and a day behind, have no count: no "0 days"', () => {
    expect(['2027-02-18', '2027-02-19', '2027-02-20'].map((today) => wrongSlideOf({ ...W.quiet, today }).count)).toEqual([{ days: '1 day', unit: 'until its next report' }, null, null]);
  });
  it('the days between are the market\'s own: no weekend, and none of the closed days that were sent', () => {
    const days = marketDaysOn(wrongSlideOf(W.quiet));
    expect([days[0], days.at(-1), days.includes('2026-12-25'), days.includes('2027-01-01'), days.includes('2027-01-18'), days.includes('2027-02-15'), days.length]).toEqual(['2026-12-23', '2027-02-18', false, false, false, false, 38]);
    expect(marketDaysOn(wrongSlideOf(W.before_off))).toEqual([]);
  });
});

describe('the price', () => {
  const NEVER = 'Price never changes how sure the research is.';
  it('says the last day in the server\'s own words, and any day by the same line', () => {
    const slide = priceSlideOf(W.quiet);
    expect(slide.series.map((day, at) => readAll(slide.lineAt(at)))).toEqual([
      [`${STOCK} 0.0% · sector fund XLI 0.0% · through Tue Dec 22`, NEVER], [`${STOCK} +0.7% · sector fund XLI +0.3% · through Wed Dec 23`, NEVER], [`${STOCK} +1.8% · sector fund XLI +0.3% · through Thu Dec 24`, NEVER],
      [`${STOCK} +1.2% · sector fund XLI +0.7% · through Mon Dec 28`, NEVER], [`${STOCK} +2.3% · sector fund XLI +0.9% · through Tue Dec 29`, NEVER], [`${STOCK} +1.7% · sector fund XLI +1.1% · through Wed Dec 30`, 'First check.', NEVER],
    ]);
  });
  it.each(NAMES.filter((name) => W[name].panel.price?.state === 'shown'))('%s: a move in tenths of a percent reads as the server writes it', (name) => {
    const { price } = W[name].panel;
    expect(tenthsText(price.series.at(-1).stock)).toBe(price.stock.text);
    if (price.fund) expect(tenthsText(price.series.at(-1).fund)).toBe(price.fund.text);
  });
  it('a day without a price of one of the two leaves that one out, and is never a 0', () => {
    const { series } = W.quiet.panel.price;
    const { row, panel } = changed('quiet', { price: { ...W.quiet.panel.price, series: [{ ...series[0], fund: null }, { ...series[1], stock: null }, ...series.slice(2)] } });
    const slide = priceSlideOf({ row, panel });
    expect([read(slide.lineAt(0)[0]), read(slide.lineAt(1)[0])]).toEqual([`${STOCK} 0.0% · through Tue Dec 22`, 'sector fund XLI +0.3% · through Wed Dec 23']);
  });
  it.each([
    ['before_off', 'Shown after the first market day closes.'], ['price_no_price', `No nightly prices for ${STOCK} yet.`], ['price_split_since', `Not shown. ${STOCK} or its sector fund split its shares since you followed.`],
    ['price_split_not_known', 'Not known this time'], ['not_read', 'Not known this time'],
  ])('%s: no picture, and why: "%s"', (name, line) => expect(priceSlideOf(W[name])).toEqual({ title: 'Price since you followed', isShown: false, line }));
  it('the first check is called that only when no older one was left out', () => {
    const last = (more) => readAll(priceSlideOf(changed('quiet', { earlier: { items: [], more } })).lineAt(5))[1];
    expect([last(false), last(true), readAll(priceSlideOf(changed('quiet', { earlier: null })).lineAt(5))[1]]).toEqual(['First check.', 'Checked.', 'Checked.']);
    // Nor on a calendar that no longer reaches back to the follow: a check before its first day would not be known.
    expect(readAll(priceSlideOf(without('quiet', 'followed')).lineAt(5))[1]).toBe('Checked.');
  });
});

describe('what built up', () => {
  const marks = (name) => builtSlideOf(W[name]).marks.map((mark) => [mark.words, mark.kind, ...readAll(mark.lines)]);
  it('the follow, then each check with what it found', () => {
    expect(marks('before_on')).toEqual([['Dec 22', 'followed', 'Tue Dec 22: You followed the plan.']]);
    expect(marks('quiet')).toEqual([['Dec 22', 'followed', 'Tue Dec 22: You followed the plan.'], ['Dec 30', 'check', 'Wed Dec 30: First check.', 'Nothing touched the idea.']]);
    expect(marks('strained')[1]).toEqual(['Dec 30', 'check', 'Wed Dec 30: First check.', 'Something counts against the idea. It is your call.']);
    expect(marks('early')[1]).toEqual(['Dec 29', 'check', 'Tue Dec 29: Checked early after a price move.', 'Nothing touched the idea.']);
  });
  it('a check is said to have come early only by its own update, not by an older one that is still the newest there is', () => {
    const first = (update) => readAll(builtSlideOf(changed('quiet', { update })).marks[1].lines)[0];
    const early = W.early.panel.update;
    expect([first(early), first({ ...early, current: false })]).toEqual(['Wed Dec 30: Checked early after a price move.', 'Wed Dec 30: First check.']);
  });
  it('an older check\'s stored line stands with its mark, whole; what the head says of a plan now is not said of an older day', () => {
    expect(marks('weeks')).toEqual([
      ['Dec 22', 'followed', 'Tue Dec 22: You followed the plan.'], ['Dec 30', 'check', 'Wed Dec 30: First check.', 'Nothing touched the idea.', 'Nothing new on PWR since you followed it.'],
      ['Jan 7', 'check', 'Thu Jan 7: Checked.', 'A new item may relate to your reason: Data centers ask utilities for new lines, powerwatch.example, Tuesday, December 29, 2026.'],
      ['Jan 8', 'check', 'Fri Jan 8: Checked.', 'A new item may go against your reason: A utility puts two power line projects on hold, powerwatch.example, Tuesday, December 29, 2026.'],
      ['Jan 13', 'check', 'Wed Jan 13: Checked.', 'Nothing touched the idea.', 'Nothing new on PWR since the last check on Friday, January 8.'],
      ['Jan 19', 'check', 'Tue Jan 19: Checked.', 'Nothing touched the idea.', 'Nothing new has gone against your reason on PWR for five checks in a row.'], ['Jan 25', 'check', 'Mon Jan 25: Checked.', 'Nothing touched the idea.'],
    ]);
  });
  it('an ended plan: by its test the check says so, once; by the player, the day it was', () => {
    expect(marks('ended_test').slice(1)).toEqual([['Dec 30', 'check', 'Wed Dec 30: First check.', 'The plan ended. What would prove the idea wrong has happened.']]);
    expect(marks('ended_player').at(-1)).toEqual(['Dec 31', 'ended', `Thu Dec 31: You stopped following ${STOCK}.`]);
  });
  it('a calendar that no longer reaches back to the follow: the checks it holds, none of them called the first; and with none of the plan\'s own days nothing is drawn and nothing said', () => {
    expect(builtSlideOf(without('quiet', 'followed')).marks.map((mark) => readAll(mark.lines))).toEqual([['Wed Dec 30: Checked.', 'Nothing touched the idea.']]);
    expect(builtSlideOf(without('quiet', 'followed', 'check_quiet'))).toMatchObject({ isShown: false, line: null, marks: [] });
  });
  it('a mark has a name of its own to be read aloud: its day and what it is, in the Calendar\'s words', () => {
    const names = (name) => builtSlideOf(W[name]).marks.map((mark) => mark.label);
    expect([names('quiet'), names('ended_test').at(-1), names('ended_player').at(-1)]).toEqual([['Tue Dec 22: You followed', 'Wed Dec 30: Check'], 'Wed Dec 30: Plan ended', 'Thu Dec 31: Plan ended']);
  });
  it('without the calendar or the level there is nothing to draw, and it says that it is not known', () => {
    for (const over of [{ calendar: null }, { level: null }]) expect(builtSlideOf(changed('quiet', over)), JSON.stringify(over)).toMatchObject({ isShown: false, line: 'Not known this time', marks: [] });
  });
});

describe('the tabs and their slides', () => {
  it('four names; the Plan tab\'s five slides, the second by whether a check ran; no slide of a price for an ended plan', () => {
    const two = { slides: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] };
    const tabs = tabsOf(W.quiet.panel, { calendar: { ...two, home: 'b' }, dig: two, notes: null });
    // A tab opens on its first slide where its model names no other, and what could not be read is one slide by the tab's own name.
    expect(tabs.map((tab) => [tab.id, tab.name, tab.slides.map((slide) => slide.id), tab.home])).toEqual([['plan', 'Plan', ['idea', 'check', 'wrong', 'price', 'built'], 'idea'], ['calendar', 'Calendar', ['a', 'b'], 'b'], ['dig', 'Dig Deeper', ['a', 'b'], 'a'], ['notes', 'Agent Notes', ['notes'], 'notes']]);
    expect(tabs[3].slides).toEqual([{ id: 'notes', name: 'Agent Notes' }]);
    expect(['before_on', 'quiet', 'unreadable', 'ended_player'].map((name) => planSlidesOf(W[name].panel).map((slide) => slide.name))).toEqual([
      ['The idea', 'First check', 'What proves it wrong', 'Price', 'What built up'], ['The idea', 'Last check', 'What proves it wrong', 'Price', 'What built up'], ['The idea', 'Last check', 'What proves it wrong', 'Price', 'What built up'],
      ['The idea', 'Last check', 'What proves it wrong', 'What built up'],
    ]);
  });
  it('a plan that ended before any check ran has no last check', () => {
    const { row, panel } = changed('before_on', { ended: W.ended_player.panel.ended, check: { code: 'ended', day: null, words: null, next: null, on: true }, scan: null, price: null });
    expect([isBefore(panel), planSlidesOf(panel)[1].name, checkSlideOf({ row, panel, archetype: 'X' }).answers.map((one) => [one.say, one.lines])]).toEqual([true, 'First check', [['Not checked yet', []], ['Not checked yet', []]]]);
  });
});

describe('every example, every part', () => {
  /** Every text of every screen, with where it came from. */
  function textsOf(name) {
    const { row, panel, today } = W[name];
    const price = priceSlideOf({ row, panel });
    const all = {
      row: rowStateOf(row, panel), head: headOf(panel, row, STOCK), idea: ideaSlideOf({ row, panel }), check: checkSlideOf({ row, panel, archetype: 'Trend Follower' }), buttons: buttonsOf(panel), beside: besideOf(panel, agentOf('Shadow')),
      mind: mindOf({ row, panel, today }), wrong: wrongSlideOf({ row, panel, today }), price: price.isShown ? price.series.map((_, at) => price.lineAt(at)) : price.line, built: builtSlideOf({ row, panel }), tabs: tabsOf(panel, {}),
    };
    const found = [];
    (function walk(v, path) { if (typeof v === 'string') found.push([path, v]); else if (v && typeof v === 'object') for (const [key, one] of Object.entries(v)) walk(one, `${path}.${key}`); }(all, name));
    return found;
  }
  it.each(NAMES)('%s: no hole in any text, and no null said as a word', (name) => {
    for (const [path, text] of textsOf(name)) expect(text, path).not.toMatch(/undefined|null|NaN|\[object|^\s|\s$|\s{2}|\.\.|^$/);
  });
  it.each(NAMES)('%s: a part that could not be read is never said as none', (name) => {
    const { panel } = W[name];
    const said = textsOf(name).map(([, text]) => text).join('\n');
    if (panel.calendar === null) expect(said).not.toMatch(/No report date yet|not read yet|is not covered/);
    if (panel.price?.state === 'withheld' && !['no_price'].includes(panel.price.why)) expect(said).not.toMatch(/No nightly prices/);
    if (panel.update === null || !panel.update.current) expect(said).not.toMatch(/All read for the last check/);
  });
  it('the day a plan was followed is the plan\'s own, and "Dec 22" is how a picture says it', () => {
    expect([followedDayOf(W.quiet.panel), followedDayOf(W.not_read.panel), followedDayOf(W.diversifier.panel), shortDay('2026-12-22'), shortDay(null)]).toEqual(['2026-12-22', null, '2026-12-21', 'Dec 22', '']);
  });
});

// What the archetype's pattern is doing, on a followed plan's row (the plan thread's page of Dec 31, 2026, part 1): the row's one line and the
// line under the pilot Overview's heading. The lines are typed here from the page's section 10. In the hub, at both sites, they are
// CommandCenterHub.planPattern.jsdom.test.jsx's. THE MODEL READS NO SWITCH: the screen's gate stands where the hub takes the tab's answer
// (src/hooks/useHubPlans.js; the hub's own test holds it), so a row reaches these rules with a piece only while the switch is on.
describe('the row\'s pattern line', () => {
  const answered = (answer, archetype = 'momentum_chaser') => ({ pattern: { archetype, answer, night: '2027-01-11', nightWords: 'Mon Jan 11', why: null } });
  const without = (why, archetype) => ({ pattern: { archetype, answer: null, night: null, nightWords: null, why } });
  const EVERY = [answered('found'), answered('waiting'), answered('nothing_yet'), without('no_read', 'momentum_chaser'), answered('not_judged')];
  const A7 = { kind: 'looks', text: 'After each market day, your archetype looks for its pattern on the stock of each plan you follow.' };
  const A4 = { kind: 'none', text: 'Your agent\'s archetype has no pattern to show here yet.' };

  it('the model names no switch and no switch module: it draws what the row holds', () => {
    const text = readFileSync(fileURLToPath(new URL('./monitorModel.js', import.meta.url)), 'utf8');
    expect(text).not.toMatch(/PLAN_PATTERN_STATE_ENABLED|planPatternStateFlags|config\//);
  });
  it('lines A1, A2, A3, A5 and A6, each by its answer', () => {
    expect(EVERY.map(patternLineOf)).toEqual([
      'Trend Follower\'s pattern, Mon Jan 11: Found',
      'Trend Follower\'s pattern, Mon Jan 11: Waiting',
      'Trend Follower\'s pattern, Mon Jan 11: Nothing yet',
      'Trend Follower\'s pattern: No read for this stock',
      'Trend Follower\'s pattern, Mon Jan 11: Not judged',
    ]);
  });
  it('the archetype by the name the hub gives its id, the day in the server\'s own words', () => {
    expect(patternLineOf(answered('found', 'diversifier'))).toBe('Diversifier\'s pattern, Mon Jan 11: Found');
    expect(patternLineOf(without('no_read', 'contrarian'))).toBe('Contrarian\'s pattern: No read for this stock');
    expect(patternLineOf({ pattern: { ...answered('waiting').pattern, nightWords: 'Thu Dec 31' } })).toBe('Trend Follower\'s pattern, Thu Dec 31: Waiting');
  });
  it('no line: a row sent no piece, an archetype with no pattern, a player whose agent has no archetype', () => {
    expect([{}, { pattern: null }, null, undefined, without('no_pattern', 'degen'), without('no_archetype', null)].map(patternLineOf)).toEqual([null, null, null, null, null, null]);
  });
  it('no line, never half of one: an answer or a reason this build has no line for, an archetype id it has no name for, a night with no words, a piece that is no object', () => {
    const broken = [
      answered('forming'), answered('toString'), answered('found', 'someone_new'), answered('found', ''), answered('found', null), without('some_new_reason', 'momentum_chaser'),
      { pattern: { ...answered('found').pattern, nightWords: null } }, { pattern: { ...answered('found').pattern, nightWords: '' } }, { pattern: 'found' }, { pattern: [] },
      // both an answer and a reason: the reason stands, and it is one with no line
      { pattern: { ...answered('found').pattern, why: 'no_pattern' } },
    ];
    expect(broken.map(patternLineOf)).toEqual(broken.map(() => null));
    expect(patternLeadOf(broken.slice(0, -1))).toBeNull();
  });
  it('the lead: A7 when a row draws its line, A4 in its place when the archetype has no pattern, none otherwise', () => {
    expect(patternLeadOf(EVERY)).toEqual(A7);
    expect(patternLeadOf([{}, without('no_read', 'contrarian')])).toEqual(A7);
    expect(patternLeadOf([without('no_pattern', 'degen'), without('no_pattern', 'degen')])).toEqual(A4);
    // no plan followed, no piece yet, a player whose agent has no archetype
    expect([patternLeadOf([]), patternLeadOf([{}, {}]), patternLeadOf([without('no_archetype', null)])]).toEqual([null, null, null]);
    // rows read a moment apart by two archetypes (the player changed it between two reads): the rows that draw a line decide
    expect(patternLeadOf([without('no_pattern', 'degen'), answered('found')])).toEqual(A7);
  });
  // The review's one round of mends (finding PC-2). "An ended plan has none." The server sends an ended plan's row no piece; but a row that was
  // read before its plan ended still holds the one it was sent, until the tab is read again, while its open panel already says how it ended.
  describe('a plan that has ended', () => {
    const ENDED = { following: false, ended: { by: 'player', reason: 'player_stopped', day: '2027-01-12', words: 'Jan 12' } };
    const GOING = { following: true, ended: null };
    const held = (planId, pattern = answered('found').pattern) => ({ planId, ended: null, pattern });
    it('no line by the row\'s own word, and none by its open panel\'s: the row\'s last cell says it ended, and no pattern line stands under that', () => {
      expect(patternLineOf({ ...held('p1'), ended: 'You stopped following it on Jan 12' })).toBeNull();
      expect(patternLineOf(held('p1'), ENDED)).toBeNull();
      expect(rowStateOf(held('p1'), ENDED).line).toBe('Ended Jan 12');
      // the panel's word wins, as it does for the row's last cell: a panel that says the plan goes on leaves the line
      expect(patternLineOf(held('p1'), GOING)).toBe('Trend Follower\'s pattern, Mon Jan 11: Found');
      expect(patternLineOf(held('p1'), null)).toBe('Trend Follower\'s pattern, Mon Jan 11: Found');
      expect(patternLineOf(held('p1'))).toBe('Trend Follower\'s pattern, Mon Jan 11: Found');
    });
    it('the lead counts no ended plan: the one followed plan stopped leaves no lead, and one of two leaves it', () => {
      const open = (id, panel) => ({ id, status: 'ready', panel });
      expect(patternLeadOf([held('p1')], open('p1', ENDED))).toBeNull();
      expect(patternLeadOf([held('p1'), held('p2')], open('p1', ENDED))).toEqual(A7);
      expect(patternLeadOf([{ ...held('p1'), ended: 'It ended on Jan 12' }])).toBeNull();
      // an archetype with no pattern: line A4 goes with the last followed plan too
      const none = without('no_pattern', 'degen').pattern;
      expect(patternLeadOf([held('p1', none)], open('p1', ENDED))).toBeNull();
      expect(patternLeadOf([held('p1', none), held('p2', none)], open('p1', ENDED))).toEqual(A4);
      // the open plan is another one, its panel has not come, or it could not be read: the rows' own word stands
      expect(patternLeadOf([held('p1')], open('p2', ENDED))).toEqual(A7);
      expect(patternLeadOf([held('p1')], { id: 'p1', status: 'loading', panel: null })).toEqual(A7);
      expect(patternLeadOf([held('p1')], null)).toEqual(A7);
      // a row with no id is never taken for the open plan
      expect(patternLeadOf([{ ended: null, pattern: answered('found').pattern }], { status: 'ready', panel: ENDED })).toEqual(A7);
    });
  });
});
