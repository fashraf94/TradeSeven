// api/_utils/stockNotebook/reader.test.js
//
// What the notebook says of the records it is handed. The records are the app's own (__fixtures__/deereRecords.js). The last part holds what the folder
// may be: pure, loaded by no one, and every sentence of its own still a draft.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { seededKnownOf } from '../ideaPlans/model.js';
import { LINE_CODES } from '../planChecks/lines.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { peerMapPeersOf } from '../sharedResearch/peerMap.js';
import { RULES, TODAY, UID, WORDS_OF_THE_PLAYER, deereRecords, endedByItsPrice, pricesThrough } from './__fixtures__/deereRecords.js';
import { MONTH, notebookOf } from './reader.js';
import { WORDS, WORDS_STATUS } from './words.js';

let records;
let ended;
beforeAll(async () => { [records, ended] = await Promise.all([deereRecords(), endedByItsPrice()]); });

/** The notebook of those records, with something else in their place. */
const read = (over = {}, of = records) => notebookOf({ ...of, ...over });
const onShelf = (notebook, shelf) => notebook.notes.filter((note) => note.shelf === shelf);
const told = (note) => note.story.map(({ day, text }) => [day, text]);
const [STOPPED, RUNNING] = ['plan-1', '3c2b1a09-8f7e-4d6c-9b5a-000000000002'];
const playOf = (notebook, planId = STOPPED) => notebook.notes.find((note) => note.id === `plan-${planId}`);
/** The first plan with another end, or other fields. */
const firstPlan = (over) => [{ ...records.plans[0], ...over }, records.plans[1]];
const closeOn = (day) => records.prices.closes[records.prices.dates.indexOf(day)];

describe('the company', () => {
  it('a fact two plans know is one note, found with the first, and its story says that it came back', () => {
    const [fact, ...rest] = onShelf(read(), 'company');
    expect(rest).toHaveLength(1);
    expect(fact).toEqual({
      id: expect.stringMatching(/^found-[0-9a-f]{16}$/), shelf: 'company', day: '2026-12-11', by: 'research', byName: 'Shadow', source: 'research', planId: null,
      line: 'The company reported higher orders.', short: 'The company reported higher orders.', state: 'found', proof: null, tally: null,
      foot: { label: 'Source', text: 'news1.example.com', day: '2026-12-01' }, how: null, more: [], earlier: [],
      story: [
        { day: '2026-12-11', text: 'Found in your research.', cameBack: false, night: false },
        { day: '2027-01-20', text: 'Came back beside a new plan.', cameBack: true, night: false },
      ],
      take: null, isNew: false,
    });
  });
  it('what a nightly check found is a note of that night, with the words it rests on and what the check made of it', () => {
    const found = onShelf(read(), 'company')[1];
    expect(found).toMatchObject({
      day: '2026-12-18', by: 'research', source: 'check', line: 'Deere said orders for large farm equipment rose again.', state: 'found',
      proof: { kind: 'quote', text: '“orders for large farm equipment rose again this quarter”', by: null }, foot: { label: 'Source', text: 'Reuters', day: '2026-12-18' },
      story: [{ day: '2026-12-18', text: 'Found by a nightly check. It may relate to your reason.', cameBack: false, night: true }],
    });
    const [against] = read({ updates: records.updates.map((update) => ({ ...update, result: 'strained' })) }).notes.filter((note) => note.id === found.id);
    expect(against.story[0].text).toBe('Found by a nightly check. It may go against your reason.');
  });
  it('what the research found stands on the day the research was done, which can be before the follow', () => {
    const [plan, second] = records.plans;
    const [fact] = onShelf(read({ plans: [{ ...plan, research: { ...plan.research, updatedAt: '2026-12-09T20:00:00.000Z' } }, second] }), 'company');
    expect([fact.day, fact.story[0].day]).toEqual(['2026-12-09', '2026-12-09']);
    expect(read({ plans: [{ ...plan, research: { ...plan.research, updatedAt: null } }, second] })).toEqual(read());
  });
  it('the plan lets its oldest finds go: the update still has the words, so the notebook stays as it was', () => {
    const plans = firstPlan({ known: records.plans[0].known.filter(({ source }) => source.from !== 'monitor') });
    expect(plans[0].known).toHaveLength(1);
    expect(read({ plans })).toEqual(read());
    // Words that code wrote, from a headline, were never an entry.
    const byCode = records.updates.map((update) => ({ ...update, line: { ...update.line, by: 'code', code: 'read_through_item' } }));
    expect(onShelf(read({ plans, updates: byCode }), 'company')).toHaveLength(1);
  });
  it('and a find whose update is not there stands on the day it was kept', () => {
    const [, found] = onShelf(read({ updates: [] }), 'company');
    expect(found).toMatchObject({ day: '2026-12-19', source: 'check', story: [{ day: '2026-12-19', text: 'Found by a nightly check.', night: true }] });
  });

  /** Research on Apple that was not followed, with the companies our own map holds for it, as the plan file keeps them. */
  const onApple = ({ sessionId = 'session-9', at = '2026-12-05T15:00:00.000Z', as = (peer) => peer } = {}) => {
    const { peers } = peerMapPeersOf('AAPL', { universe: gameUniverse, todayEt: '2026-12-05' });
    const form = { choice: { symbol: 'AAPL' }, fields: { fact: null, peers: { items: peers.map((peer) => as({ ...peer, from: 'map' })) } } };
    return { sessionId, at, known: seededKnownOf({ form, session: { exchanges: [] }, record: { findings: [] }, nowIso: at }) };
  };
  const apple = (research) => onShelf(read({ symbol: 'AAPL', name: 'Apple', plans: [], updates: [], events: [], research }), 'company');
  it('a related company is a note with its symbol beside it; where its link has no sentence, its source’s own words are the line', () => {
    const [qualcomm, ...rest] = apple([onApple()]);
    expect(rest).toEqual([]);
    expect(qualcomm).toMatchObject({ day: '2026-12-05', source: 'research', tally: 'QCOM', line: 'Qualcomm Incorporated got 10% or more of its total revenue from Apple Inc. in fiscal year 2026.', proof: { kind: 'quote', by: null }, foot: { day: '2026-11-04' } });
    expect(qualcomm.proof.text).toMatch(/^“In fiscal 2026, revenues from Apple and Samsung .*”$/);
    const [bare] = apple([onApple({ as: (peer) => ({ ...peer, link: null }) })]);
    expect(bare).toMatchObject({ id: qualcomm.id, line: qualcomm.proof.text, proof: null });
  });
  it('research done twice and never followed does not come back: only a new plan brings something back', () => {
    const [once] = apple([onApple({ sessionId: 'session-10', at: '2026-12-09T15:00:00.000Z' }), onApple()]);
    expect(told(once)).toEqual([['2026-12-05', 'Found in your research.']]);
    // Research that became a plan is the plan's own.
    const known = records.plans[0].known.slice(0, 1);
    const [fact] = onShelf(read({ research: [{ sessionId: STOPPED, at: '2026-12-01T15:00:00.000Z', known }] }), 'company');
    expect(fact.day).toBe('2026-12-11');
    const [earlier] = onShelf(read({ research: [{ sessionId: 'session-9', at: '2026-12-01T15:00:00.000Z', known }] }), 'company');
    expect(told(earlier)).toEqual([['2026-12-01', 'Found in your research.'], ['2026-12-11', 'Came back beside a new plan.'], ['2027-01-20', 'Came back beside a new plan.']]);
  });
  it('research done after a plan, and another plan’s check, bring nothing back', () => {
    const [plan, second] = records.plans;
    const [fact] = onShelf(read({ plans: [plan], research: [{ sessionId: 'session-9', at: '2027-01-05T15:00:00.000Z', known: plan.known.slice(0, 1) }] }), 'company');
    expect(told(fact)).toEqual([['2026-12-11', 'Found in your research.']]);
    const [update] = records.updates;
    const found = onShelf(read({ plans: [plan, { ...second, known: [] }], updates: [update, { ...update, updateId: 'u-2', checkId: 'c-2', planId: RUNNING, night: '2027-01-21', at: '2027-01-22T13:00:00.000Z' }] }), 'company')[1];
    expect(told(found)).toEqual([['2026-12-18', 'Found by a nightly check. It may relate to your reason.']]);
  });
  it('other words from the same page, and the same words from another page, are notes of their own', () => {
    const [fact] = records.plans[0].known;
    const known = [fact, { ...fact, text: 'The company raised its dividend.' }, { ...fact, source: { ...fact.source, url: 'https://news2.example.com/story-2' } }];
    expect(new Set(onShelf(read({ plans: firstPlan({ known }).slice(0, 1), updates: [] }), 'company').map((note) => note.id)).size).toBe(3);
  });
  it.each([['no words', { text: ' ' }], ['no address', { source: { from: 'form', publishedDate: '2026-12-01' } }], ['no day', { source: { from: 'form', url: 'https://a.example.com/1', publishedDate: null } }]])(
    'an entry with %s is left out', (_, over) => {
      const known = [{ ...records.plans[0].known[0], ...over }];
      expect(onShelf(read({ plans: firstPlan({ known }).slice(0, 1), updates: [] }), 'company')).toEqual([]);
    },
  );
});

describe('our plays', () => {
  it('a plan the player stopped is one note: what it came to, a month later, and its story', () => {
    expect(playOf(read())).toEqual({
      id: 'plan-plan-1', shelf: 'plays', day: '2026-12-11', by: 'player', byName: null, source: 'plan', planId: STOPPED, state: 'played',
      line: 'You stopped following it, down 0.4%. A month later it was 0.6% lower.', short: 'You stopped following it',
      proof: { kind: 'plan', planId: STOPPED, report: null, later: '2027-01-25' }, tally: null, foot: { label: 'The question', text: 'Will the new orders hold up?', day: null },
      how: 'Your reason: The company reported higher orders. Your wrong-if: Orders fall in the next report.', more: [],
      earlier: [{ until: '2026-12-23', state: 'following', line: 'You are following it.', short: 'You are following it' }, { until: '2027-01-25', line: 'You stopped following it, down 0.4%.' }],
      story: [
        { day: '2026-12-11', text: 'You started following it.', cameBack: false, night: false },
        { day: '2026-12-18', text: 'Deere said orders for large farm equipment rose again.', cameBack: false, night: true },
        { day: '2026-12-19', text: 'You chose to keep following.', cameBack: false, night: false },
        { day: '2026-12-23', text: 'You stopped following it, down 0.4%.', cameBack: false, night: false },
        { day: '2027-01-25', text: 'A month later it was 0.6% lower.', cameBack: false, night: false },
      ],
      take: null, isNew: false,
    });
  });
  it('its numbers are the closes the player had seen, and the one a month of market days on', () => {
    const [plan] = read().plans;
    expect(plan).toEqual({ id: STOPPED, followed: true, from: '2026-12-11', to: '2026-12-23', entry: closeOn('2026-12-10'), exit: closeOn('2026-12-22'), movePct: -0.4 });
    expect(100 * (plan.exit / plan.entry - 1)).toBeCloseTo(-0.4, 1);
    expect(100 * (closeOn('2027-01-25') / plan.exit - 1)).toBeCloseTo(-0.6, 1);
    const { dates } = records.prices;
    expect(dates.indexOf('2027-01-25') - dates.indexOf('2026-12-23')).toBe(MONTH);
  });
  it('a plan that runs says how far it has come, and begins with the player’s own words', () => {
    const notebook = read();
    expect(playOf(notebook, RUNNING)).toMatchObject({
      day: '2027-01-20', state: 'following', line: 'You are following it. So far it is up 0.1%.', short: 'You are following it', proof: { kind: 'plan', planId: RUNNING, report: null, later: null },
      earlier: [{ until: TODAY, state: 'following', line: 'You are following it.', short: 'You are following it' }],
    });
    expect(told(playOf(notebook, RUNNING))).toEqual([['2027-01-20', `It began with your words: “${WORDS_OF_THE_PLAYER}”`], ['2027-01-20', 'You started following it.']]);
    expect(notebook.plans[1]).toEqual({ id: RUNNING, followed: true, from: '2027-01-20', to: null, entry: closeOn('2027-01-19'), exit: null, movePct: null });
  });
  it('a plan its wrong-if ended says so, on the day its price crossed and in the check’s own words', () => {
    const play = playOf(read({}, ended));
    expect(play).toMatchObject({ state: 'played', line: 'Your wrong-if ended the plan, up 0.6%. A month later it was 2.4% lower.', short: 'Your wrong-if ended the plan', proof: { later: '2027-01-13' } });
    const last = told(play).slice(1);
    expect(last).toEqual([['2026-12-14', 'DE closed at $475.80 on Monday, December 14, below your wrong-if level of $488.00. This plan has ended.'], ['2027-01-13', 'A month later it was 2.4% lower.']]);
    expect(playOf(read({ plans: ended.plans.map((plan) => ({ ...plan, ended: { ...plan.ended, reason: 'its_last_day' } })) }, ended)).short).toBe('The plan ended');
    // Without that update the plan's own story has a line for it, and without either there is ours.
    const without = read({ updates: [] }, ended);
    expect(told(playOf(without))[1]).toEqual(['2026-12-14', 'Ended by its wrong-if on Monday, December 14.']);
    expect(told(playOf(read({ updates: [], plans: ended.plans.map((plan) => ({ ...plan, story: [] })) }, ended)))[1]).toEqual(['2026-12-14', 'Your wrong-if ended the plan, up 0.6%.']);
  });
  it('of the checks it tells what one found, a move with no cause, and a plan that holds again: nothing of a check that found nothing or could not read', () => {
    const toldOf = (result) => {
      const updates = LINE_CODES.map((code, n) => ({ ...records.updates[0], updateId: `u-${n}`, checkId: `c-${n}`, result, knownAdded: false, line: { by: 'code', code, text: code } }));
      return playOf(read({ updates, events: [] })).story.filter(({ night }) => night).map(({ text }) => text);
    };
    expect(toldOf('quiet')).toEqual(LINE_CODES.filter((code) => code.startsWith('quiet_moved') || code === 'back_to_holding'));
    expect(toldOf('quiet')).toHaveLength(9);
    expect([toldOf('read_through').length, toldOf('strained').length]).toEqual([LINE_CODES.length, LINE_CODES.length]);
    expect([toldOf('data_gap'), toldOf('wrong_if')]).toEqual([[], []]);
    expect(playOf(read({ updates: [{ ...records.updates[0], line: null }] })).story.some(({ night }) => night)).toBe(false);
  });
  it('tells the player’s answers to its own checks, and a stop only as its end', () => {
    const answer = (over) => [{ ...records.events[0], detail: { ...records.events[0].detail, ...over } }];
    const answersOf = (events) => told(playOf(read({ events }))).filter(([, text]) => text === 'You chose to keep following.').length;
    expect([records.events, answer({ answer: 'stop' }), answer({ updateId: 'of-another-plan' }), [{ ...records.events[0], kind: 'check_ran' }], [{ ...records.events[0], summary: null }]].map(answersOf)).toEqual([1, 0, 0, 0, 0]);
  });
  it('tells the reports that came out while it ran. Of one on the day the player began or stopped nobody knows which came first', () => {
    const reports = ['2026-11-25', '2026-12-11', '2026-12-15', '2026-12-21', '2026-12-23', '2026-12-28', '2027-01-22', '2027-02-18'];
    const notebook = read({ reports });
    expect(read({ reports: [...reports].reverse() })).toEqual(notebook);
    const reported = (note) => told(note).filter(([, text]) => text === 'Its report came out.').map(([day]) => day);
    expect([reported(playOf(notebook)), playOf(notebook).proof.report]).toEqual([['2026-12-15', '2026-12-21'], '2026-12-21']);
    expect(told(playOf(notebook)).map(([day]) => day)).toEqual(['2026-12-11', '2026-12-15', '2026-12-18', '2026-12-19', '2026-12-21', '2026-12-23', '2027-01-25']);
    expect([reported(playOf(notebook, RUNNING)), playOf(notebook, RUNNING).proof.report]).toEqual([['2027-01-22'], '2027-01-22']);
    // Code ends a plan at night, after any report of that day.
    expect(told(playOf(read({ reports: ['2026-12-14'] }, ended))).map(([day]) => day)).toEqual(['2026-12-11', '2026-12-14', '2026-12-14', '2027-01-13']);
    expect(told(playOf(read({ reports: ['2026-12-14'] }, ended)))[1][1]).toBe('Its report came out.');
  });
  it('without a price it has no number and no picture; before a month has passed, no month later', () => {
    const none = read({ prices: { dates: [], closes: [] }, kept: { own: [{ id: 'own-1', at: '2026-12-15T16:00:00.000Z', text: 'Farmers buy before spring.', planId: STOPPED }] } });
    expect(none.notes.map((note) => note.proof?.kind ?? null)).toEqual([null, null, null, 'quote', null]);
    expect(none.plans.map(({ entry, exit, movePct }) => [entry, exit, movePct])).toEqual([[null, null, null], [null, null, null]]);
    expect([STOPPED, RUNNING].map((id) => [playOf(none, id).line, playOf(none, id).proof])).toEqual([['You stopped following it.', null], ['You are following it.', null]]);
    // Its closes begin after it ended: the twentieth of them is not a month after that.
    const { dates, closes } = records.prices;
    const late = playOf(read({ prices: { dates: dates.slice(dates.indexOf('2026-12-28')), closes: closes.slice(dates.indexOf('2026-12-28')) } }));
    expect([late.line, late.proof, late.earlier.length]).toEqual(['You stopped following it.', null, 1]);
    const soon = playOf(read({ today: '2027-01-22' }));
    expect([soon.line, soon.proof.later, soon.story.at(-1).day]).toEqual(['You stopped following it, down 0.4%.', null, '2026-12-23']);
  });
  it('without a close between its first day and its last it says no number', () => {
    const at = '2026-12-11T20:30:00.000Z';
    const play = playOf(read({ plans: firstPlan({ ended: { ...records.plans[0].ended, at } }) }));
    expect([play.line, play.proof.later]).toEqual(['You stopped following it. A month later it was 0.6% lower.', '2027-01-12']);
    expect(100 * (closeOn('2027-01-12') / closeOn('2026-12-10') - 1)).toBeCloseTo(-0.6, 1);
    const fresh = read({ today: '2027-01-20', prices: pricesThrough('2027-01-19') });
    expect(playOf(fresh, RUNNING)).toMatchObject({ line: 'You are following it.', proof: { planId: RUNNING } });
  });
});

describe('what the notebook itself keeps', () => {
  const own = { id: 'own-1', at: '2026-12-15T16:00:00.000Z', text: 'Farmers buy before spring.', planId: STOPPED };
  it('the player’s own words, with the price of the plan they were written about', () => {
    const notebook = read({ kept: { own: [own, { ...own, id: 'own-2', planId: null }, { ...own, id: 'own-3', text: '' }] } });
    const notes = notebook.notes.filter((note) => note.state === 'own');
    expect(notes.map((note) => note.id)).toEqual(['own-1', 'own-2']);
    expect(notes[0]).toMatchObject({ shelf: 'plays', day: '2026-12-15', by: 'player', source: 'own', line: '“Farmers buy before spring.”', proof: { kind: 'plan', planId: STOPPED }, story: [{ day: '2026-12-15', text: 'You wrote it.' }] });
    expect(notes[1].proof).toBeNull();
  });
  it('what they made of a note, a measured habit as it is, and the day of the first look', () => {
    const [fact] = onShelf(read(), 'company');
    const habit = { id: 'habit-1', shelf: 'habits', day: '2026-12-14', isNew: true };
    const notebook = read({ kept: { since: '2026-12-09', takes: { [fact.id]: 'doubt' }, habits: [habit] } });
    expect(notebook.notes.find((note) => note.id === fact.id).take).toBe('doubt');
    expect(onShelf(notebook, 'habits')).toEqual([{ ...habit, take: null }]);
    expect([notebook.since, read().since, read({ plans: [], updates: [] }).since]).toEqual(['2026-12-09', '2026-12-11', TODAY]);
    expect(notebook.notes.map((note) => note.day)).toEqual(notebook.notes.map((note) => note.day).sort());
  });
  it('new is what was found, or ended by code, since they last looked: never what they did themselves', () => {
    const newIn = (seenAt, of = records) => read({ kept: { seenAt } }, of).notes.filter((note) => note.isNew).map((note) => note.short);
    expect(newIn('2026-12-18T20:00:00.000Z')).toEqual(['Deere said orders for large farm equipment rose again.']);
    expect(newIn('2026-12-19T14:00:00.000Z')).toEqual([]);
    expect(newIn('2026-12-18T20:00:00.000Z', ended)).toEqual(['Your wrong-if ended the plan']);
    expect(newIn(undefined)).toEqual([]);
  });
});

describe('what is still unknown', () => {
  it('is what the newest running plan asks, with the day of its next check where the checks run', () => {
    const question = { question: 'Will the new orders hold up?', act: null };
    expect(read().unknown).toEqual({ company: { ...question, how: 'Your plan asks this.' }, habits: null, plays: null });
    const due = (date) => read({ checksOn: true, plans: [records.plans[0], { ...records.plans[1], nextCheck: { date } }] }).unknown.company.how;
    expect(read({ plans: [records.plans[0], { ...records.plans[1], nextCheck: { date: '2027-01-29' } }] }).unknown.company.how).toBe('Your plan asks this.');
    const other = { ...records.plans[0].research, fields: { ...records.plans[0].research.fields, question: { text: 'An older question?' } } };
    expect(read({ plans: firstPlan({ status: 'following', ended: null, research: other }) }).unknown.company.question).toBe('Will the new orders hold up?');
    expect([due('2027-01-29'), due('2027-01-26'), due(null)]).toEqual(['Your plan asks this. Its next check is Friday, January 29.', 'Your plan asks this.', 'Your plan asks this.']);
  });
  it('on an empty shelf is the first thing there is to find, and only what the page can find', () => {
    const empty = { plans: [], updates: [], events: [] };
    expect(read(empty).unknown).toEqual({
      company: { question: 'What does Deere & Company sell, and who buys it?', how: 'The research for your first plan can find it.', act: null },
      habits: null, plays: { question: 'How do your plans on it turn out?', how: 'This shelf starts with your first plan.', act: null },
    });
    expect(read({ ...empty, acts: ['dig', 'chart'] }).unknown).toMatchObject({ company: { how: 'Dig Deeper can find it.', act: 'dig' }, habits: { question: 'What does it do when it comes back to its averages?', act: 'chart' } });
    // No plan runs, and the shelf has notes: nothing is asked there.
    expect(read({ plans: records.plans.slice(0, 1), acts: ['dig'] }).unknown).toEqual({ company: null, habits: null, plays: null });
  });
});

describe('whose records, and which', () => {
  it('reads the signed-in player’s alone, and this stock’s alone', () => {
    const empty = read({ plans: [], updates: [], events: [] });
    const theirs = (list) => list.map((one) => ({ ...one, userId: 'player-two' }));
    expect(read({ plans: theirs(records.plans) })).toEqual(empty);
    expect(onShelf(read({ plans: firstPlan({ known: [] }), updates: theirs(records.updates) }), 'company').map((note) => note.day)).toEqual(['2027-01-20']);
    expect(read({ plans: records.plans.map((plan) => ({ ...plan, choice: { ...plan.choice, symbol: 'CAT' } })) })).toEqual(empty);
    // An update of a plan that is not here says nothing here.
    expect(read({ plans: records.plans.slice(1) })).toEqual(read({ plans: records.plans.slice(1), updates: [] }));
  });
  it('comes to the same whatever order the records come in', () => {
    expect(read({ plans: [...records.plans].reverse() })).toEqual(read());
  });
  it('leaves out a plan whose days cannot be read, and every close after today', () => {
    const notebook = read({ plans: firstPlan({ ended: null }) });
    expect(notebook.plans.map((plan) => plan.id)).toEqual([RUNNING]);
    expect(read({ today: '2026-12-14' }).prices.dates.at(-1)).toBe('2026-12-14');
  });
  it('changes nothing it is handed', () => {
    const frozen = (value) => { if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(frozen); return value; };
    expect(notebookOf(frozen({ ...structuredClone({ ...records, rules: null }), rules: RULES }))).toEqual(read());
  });
  it.each([['the player', { userId: ' ' }], ['the stock', { symbol: undefined }], ['the day', { today: '27 January' }], ['the app’s rules', { rules: { ...RULES, tenthsOf: undefined } }]])(
    'refuses to work without %s', (_, over) => expect(() => read(over)).toThrow(TypeError),
  );
});

describe('the folder', () => {
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const ROOT = path.resolve(HERE, '../../..');
  const codeOf = (file) => stripComments(readFileSync(path.join(HERE, file), 'utf8'), file);
  const IMPURE = /\bDate\.now\b|\bnew Date\(\s*\)|\b(?:process|fetch|console|setTimeout|globalThis|db)\b|\bMath\.random\b|firestore|\.(?:collection|doc)\(/i;

  it('holds these files, and each loads these', () => {
    expect(readdirSync(HERE, { recursive: true }).filter((file) => file.endsWith('.js')).sort()).toEqual(['__fixtures__/deereRecords.js', 'reader.js', 'reader.test.js', 'words.js']);
    expect(importSpecifiersOf(codeOf('reader.js')).sort()).toEqual(['../evidence/publicationNames.js', '../ideaPlans/words.js', '../sharedResearch/session.js', './words.js', 'node:crypto']);
    expect(importSpecifiersOf(codeOf('words.js'))).toEqual([]);
    expect(['reader.js', 'words.js'].flatMap((file) => opaqueImportsOf(codeOf(file)))).toEqual([]);
  });
  it('names no store, no clock, no network and no setting', () => {
    expect(['reader.js', 'words.js'].map((file) => codeOf(file).match(IMPURE)?.[0] ?? null)).toEqual([null, null]);
    for (const line of ['await store.collection("a").doc("b").set({})', 'const now = Date.now();', 'new Date()', 'process.env.A', 'fetch(url)', 'getFirestore()']) expect(line).toMatch(IMPURE);
  });
  it('is loaded by nothing but its tests. THE STEP THAT READS REAL RECORDS NAMES ITSELF HERE', () => {
    const files = ['api', 'src', 'server'].flatMap((dir) => { try { return readdirSync(path.join(ROOT, dir), { recursive: true }).map((file) => path.join(dir, file)); } catch { return []; } })
      .filter((file) => /\.(js|jsx|mjs|cjs)$/.test(file) && !file.startsWith('api/_utils/stockNotebook/'));
    expect(files.length).toBeGreaterThan(1000);
    const loads = files.filter((file) => /['"`][^'"`\n]*stockNotebook\//.test(readFileSync(path.join(ROOT, file), 'utf8')));
    expect(loads).toEqual(['src/components/Research/Notebook/notebookFromRecords.jsdom.test.jsx']);
  });
  it('writes plain sentences, all of them drafts', () => {
    expect(WORDS_STATUS).toBe('draft');
    const say = (value) => (typeof value === 'string' ? [value] : typeof value === 'function' ? [-12, 0, 12, null].flatMap((n) => { try { return [value(value.length > 1 ? 'You stopped following it' : n, n)]; } catch { return []; } }) : Object.values(value).flatMap(say));
    const lines = say(WORDS);
    expect(lines.length).toBeGreaterThan(30);
    expect(lines.filter((line) => /—|–|!|\b(?:should|will|must|grow|buy now|sell now|guarantee)\b/i.test(line))).toEqual([]);
    expect([WORDS.ending('It ended', -12), WORDS.ending('It ended', 0), WORDS.ending('It ended', null), WORDS.soFar(5), WORDS.later(0), WORDS.later(41)]).toEqual([
      'It ended, down 1.2%.', 'It ended, at about the same price.', 'It ended.', 'So far it is up 0.5%.', 'A month later it was at about the same price.', 'A month later it was 4.1% higher.',
    ]);
  });
});
