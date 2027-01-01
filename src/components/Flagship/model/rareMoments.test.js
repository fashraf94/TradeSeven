// src/components/Flagship/model/rareMoments.test.js
//
// WHAT THE SCREENS SAY WHEN SOMETHING RARE HAPPENS. In the sample week the two
// agents never want out of a loss and never let a plan run past the last bomb;
// a live game's can. And some things the dice of models.test.js and
// truths.test.js throw once in a hundred weeks. Each is set up here by hand.

import { describe, expect, it } from 'vitest';
import { coachOf } from '../../../flagship/coaches.js';
import { factsOf } from '../../../flagship/sample/facts.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { USUAL } from '../../../flagship/__fixtures__/weeks.js';
import { START, uiReducer } from '../uiState';
import { analysisModel } from './analysisModel';
import { bombModel } from './bombModel';
import { levelsModel } from './chartModel';
import { tieModel } from './checkModel';
import { onFuse } from './faceModel';
import { freeLine, freeModel, roomFor } from './freeModel';
import { groupModel } from './groupModel';
import { huddleLine } from './huddleLine';
import { huddleModel, momentOf } from './huddleModel';
import { lineupDay } from './lineupModel';
import { notesOn } from './notesModel';
import { pageModel } from './pageModel';
import { recordModel } from './recordModel';
import { sevenModel } from './sevenModel';
import { teamLog } from './teamLog';

const ui = (...moves) => moves.reduce(uiReducer, START);
/** The sample week in jumps, up to a moment. */
const week = (startAt, ...moves) => { const game = createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return game.snapshot(); };
const answer = (who) => (act) => act.answer(who), play = (act) => act.play();
/** A stock's own page, with its views. */
const pageOf = (facts, symbol) => { const page = pageModel(facts, symbol, ui(['see', symbol])); return { page, analysis: analysisModel(facts, page), bombs: bombModel(facts, page), levels: levelsModel(facts, page) }; };
/** The same week with another decision on its last day. */
const withCall = ({ state, day }, change, more) => factsOf({ ...state, ...more, calls: { ...state.calls, [day]: { ...state.calls[day], ...change } } });
/** The same day half an hour after the check, while the plans still run. */
const halfPastTwo = ({ state }) => factsOf({ ...state, phase: 'open', step: 10 });

/** Everything the screens tell about a plan that was decided at 2:00 PM, once its day is over, and the Huddle's headline from before that. */
function told(facts, symbol) {
  const { bombs, page: { plan } } = pageOf(facts, symbol), record = recordModel(facts), [note] = notesOn(facts, symbol);
  return {
    huddle: huddleModel(halfPastTwo(facts), START).title, story: bombs.story.replace(/ New prices.*/, ''), bead: bombs.bead.text, marks: [bombs.plan.bank?.text ?? null, bombs.plan.out.text], ends: [plan.off.win ? null : plan.win, plan.off.lose ? null : plan.lose],
    row: sevenModel(halfPastTwo(facts)).rows.find((r) => r.symbol === symbol).text, note: note.text, log: teamLog(facts, 99).map((x) => x.text).filter((text) => text.includes(symbol)).slice(0, 2),
    record: record.splits.rows[0].text, you: record.parts.find((p) => p.who === 'you').text,
  };
}

describe('at 2:00 PM', () => {
  it('the two can also want out of a loss, raise a plan that got there, or let it run', () => {
    const facts = week('check'), { day, step } = facts, open = facts.check(day), seven = facts.lineup(day), tie = (change) => tieModel({ ...facts, check: () => ({ ...open, ...change }) });
    const place = seven.findIndex((s, k) => facts.stockDay(s, day, step, k).pct < 0), raise = { reached: true, views: { shadow: 'bank', coach: 'raise' } };
    expect(tie({ symbol: seven[place], place }).shadow.verdict).toBe('Get out now');
    expect(tie({ ...raise, raiseTo: 2 })).toMatchObject({ shadow: { verdict: 'Bank it' }, coach: { verdict: 'Raise it' } });
    expect(tie({ ...raise, raiseTo: 2 }).coach.worth).toMatch(/^\+223 at \$\d+\.\d\d$/); // the TenBagger, as a Star
    expect(tie({ ...raise, raiseTo: null }).coach).toMatchObject({ verdict: 'Let it run', worth: 'To the close' });
  });

  /** A Friday on which NRG, signed with a Balanced plan, gets to its price just before the check: Shadow would raise it, Coach would bank it. */
  const gotThere = (...moves) => week('wednesday', (act) => act.sign('NRG', 'HOOD', 'balanced'), play, ...moves);

  it('a plan that got there can be raised: from then on every screen goes by its new price', () => {
    const raised = gotThere(answer('shadow')), { page, analysis, bombs, levels } = pageOf(halfPastTwo(raised), 'NRG'), lit = analysis.say.cards.find((c) => c.on);
    expect(analysis.say.line).toBe('Raised: it banks at the TenBagger.');
    expect([page.plan.win, lit.id, lit.win, bombs.plan.bank.text]).toEqual(['+167', 'balanced', '+167', 'Plan banks +167']);
    expect(bombs.story).toBe('Needs $188.84 for the plan to bank +167. It gets out at $170.44.');
    expect(levels.levels.bank).toBe('$188.84');
    expect([analysis.shadow.words, analysis.coach.words]).toEqual(['NRG has to go further now.', 'One team. I will watch it with you.']);
    expect(told(raised, 'NRG')).toEqual({
      huddle: 'You and Shadow: raise it', story: 'It reached $188.84, so the plan banked +167.', bead: 'Banked', marks: ['Plan banked +167', 'Get-out price'], ends: ['+167', null],
      row: '', note: 'You raised the price. It banked at the TenBagger.', log: ['NRG reached its price: banked +167', 'Raised the price on NRG, your call'],
      record: 'You sided with Shadow: raise NRG', you: 'You kept the plan on GEV and raised the price on NRG',
    });
    expect(pageOf(raised, 'NRG').analysis.coach.words).toContain('We raised it. I bank at the TenBagger now.');
  });

  it('or banked by hand: then nobody says that it was done before the plan, or that the price was not reached', () => {
    expect(told(gotThere(answer('coach')), 'NRG')).toEqual({
      huddle: 'You and Coach: bank NRG', story: 'It had reached its price. You banked it at $186.02.', bead: 'Banked', marks: ['Bank price', 'Get-out price'], ends: ['+101', null],
      row: 'Banked +101', note: 'You banked it. It kept climbing.', log: ['Banked NRG, your call', 'NRG joined, HOOD left'],
      record: 'You sided with Coach: bank NRG', you: 'You kept the plan on GEV and banked NRG',
    });
    // a plan that was still on its way was ended before it got there, and came to neither of its ends
    const early = week('check', answer('shadow'));
    expect(told(early, 'GEV')).toMatchObject({ huddle: 'You and Shadow: bank GEV', story: 'You banked it at $615.34, before the plan did.', record: 'You sided with Shadow: bank GEV' });
    expect(pageOf(halfPastTwo(early), 'GEV').page.plan.off).toEqual({ win: true, lose: true });
  });

  it('or left as it is by a standing order: it stays banked, and nobody "kept" it', () => {
    expect(told(week('wednesday', (act) => act.sign('NRG', 'HOOD', 'balanced'), (act) => act.setOrder('check', 'keep'), play), 'NRG')).toEqual({
      huddle: 'You called it ahead: leave it banked', story: 'It reached $185.67, so the plan banked +99.', bead: 'Banked', marks: ['Plan banked +99', 'Get-out price'], ends: ['+99', null],
      row: 'Banked +99', note: 'We left it banked. It kept climbing.', log: ['Left NRG banked, called ahead', 'NRG reached its price: banked +99'],
      record: 'You called ahead: leave NRG banked', you: 'You kept the plan on GEV and left NRG banked',
    });
  });

  it('a plan raised past the last bomb has no price any more: it makes what the stock makes', () => {
    const kept = week('check', answer('coach'), play, play, answer('shadow')), { symbol } = kept.state.calls[4], over = withCall(kept, { how: 'raise', raiseTo: null }), now = pageOf(halfPastTwo(over), symbol), then = pageOf(over, symbol);
    expect(now.analysis.say.line).toBe('Raised: it runs to the close.');
    expect([now.bombs.plan.bank, now.page.plan.prices.bank, now.levels.levels.bank, now.page.plan.win]).toEqual([null, null, 'The close', 'To the close']);
    expect(now.bombs.story).toBe('It runs to the close. It gets out at $177.29.');
    expect(now.analysis.plan.ends.win).toEqual({ points: '+25', line: 'and counting', off: false });
    expect(then.analysis.plan.ends).toEqual({ win: { points: '+29', line: 'at the close', off: false }, lose: { points: '\u221238', line: 'not reached', off: true } });
    expect(then.analysis.coach.words).toContain('I let it run to the close.');
    expect(told(over, symbol)).toMatchObject({ huddle: 'You and Shadow: let it run', story: 'It ran to the close and made +29.', note: 'You let it run. It made no difference.', record: `You sided with Shadow: let ${symbol} run`, you: `You kept the plan on GEV and let ${symbol} run` });
  });

  it('a small loss that is taken was "got out" everywhere: no points to call ours, and nothing banked', () => {
    const { state } = week('check'), { checkMs } = factsOf(state).check(0), facts = factsOf({ ...state, phase: 'after', step: 13, calls: { 0: { symbol: 'MU', how: 'bank', at: checkMs, by: 'you', reached: false, raiseTo: null, with: 'shadow' } } });
    expect(told(facts, 'MU')).toEqual({
      huddle: 'You and Shadow: get out', story: 'You got out at $235.77, before the plan did.', bead: 'Got out', marks: ['Bank price', 'Get-out price'], ends: ['+104', '\u221235'],
      row: 'Got out \u221215', note: 'You got out. It fell further.', log: ['Got out of MU, your call'], record: 'You sided with Shadow: get out of MU', you: 'You got out of MU',
    });
    expect(huddleModel(halfPastTwo(facts), START).shadow).toEqual({ verdict: 'We got out', line: 'MU cannot cost us more today.' });
    expect(recordModel(halfPastTwo(facts)).plans.map((p) => [p.name, p.count, p.points])).toEqual([['Banked', 0, '\u00b7'], ['Got out', 1, '\u221215'], ['Ran to the close', 0, '\u00b7']]);
  });

  it('a call the player was away for is not one of "our own points"', () => {
    const won = (monday, friday) => huddleModel(week('check', answer(monday), play, USUAL.wednesday, play, answer(friday)), START).coach;
    expect(won('coach', 'shadow')).toEqual({ verdict: 'Good week', line: 'We made our own points on the close calls.' });
    expect(won('away', 'away')).toEqual({ verdict: 'Good week', line: 'We won it with the lineup.' });
  });
});

describe('between the days', () => {
  it('the team says of every stock that fell hard where it went, and why a Star stayed one', () => {
    const facts = week('wednesday'), seven = facts.lineup(2);
    const fell = (stocks, more) => teamLog({ ...facts, ...more, fellOn: (d) => (d === 2 ? stocks : []) }, 99).map((x) => x.text).filter((text) => text.includes('fell hard'));
    expect(fell([seven[1], seven[5]])).toEqual([`${seven[5]} fell hard, so it went to Support`, `${seven[1]} fell hard. Nobody else is studied, so it stays a Star`]);
    expect(fell([seven[4], seven[6]])).toEqual([`${seven[4]} and ${seven[6]} fell hard, so they went to Support`]);
    expect(fell([seven[0], seven[1]])).toEqual([`${seven[0]} and ${seven[1]} fell hard. Nobody else is studied, so they stay Stars`]);
    // in a lineup the player made, only what was moved in it
    const own = (lowered) => ({ state: { ...facts.state, lineups: { 2: seven }, setAt: { 2: facts.now }, lowered } });
    expect(fell([seven[1], seven[5]], own({}))).toEqual([]);
    expect(fell([], own({ 2: [seven[5]] }))).toEqual([`${seven[5]} fell hard, so it went to Support`]);
  });

  it('after the last day nobody speaks of a next one, also when all seven plans are done before its close', () => {
    const allDone = (facts) => ({ ...facts, stockDay: (...asked) => { const played = facts.stockDay(...asked); return { ...played, end: played.end || { why: 'bank', at: facts.now, seen: facts.now, price: played.price } }; } });
    const noCall = ({ state }, day) => allDone(factsOf({ ...state, day, step: 11, phase: 'open', calls: {} })), monday = noCall(week('check'), 0), friday = noCall(week('wednesday', play), 4);
    expect([sevenModel(monday).dial.line, huddleModel(monday, START).coach]).toEqual(['Today is done. This counts from Tuesday.', { verdict: 'All seven are done', line: 'New prices tomorrow at 8:00.' }]);
    expect([sevenModel(friday).dial, huddleModel(friday, START).coach]).toEqual([null, { verdict: 'All seven are done', line: 'Our points are in for the week.' }]);
    expect(bombModel(friday, pageModel(friday, 'GEV', ui(['see', 'GEV']))).story).not.toMatch(/New prices/);
  });

  it('tomorrow\'s lineup belongs to the day the player asked on; a day later the tab shows today again', () => {
    const facts = week('check'), asked = ui(['showDay', 0]);
    expect(lineupDay(facts, asked)).toEqual({ shown: 1, next: true, canTrade: true });
    expect(lineupDay(factsOf({ ...facts.state, day: 1, step: 3, phase: 'open' }), asked)).toEqual({ shown: 1, next: false, canTrade: false });
  });
});

describe('the free agents', () => {
  it('whoever the player named makes room, until that stock cannot any more', () => {
    const facts = week('monday'), { choices } = facts.makesRoom(), room = (symbol) => roomFor(facts, ui(['setDrop', symbol]));
    expect(room(choices[2]).drop).toBe(choices[2]);
    expect(room(choices[2]).choices.filter((c) => c.on).map((c) => c.symbol)).toEqual([choices[2]]);
    for (const gone of ['TSLA', null]) expect(room(gone).drop).toBe(choices[0]);
  });

  it('a find whose plan waits for a price is looked at, not signed', () => {
    const wednesday = (coach, push, direction) => huddleModel(week('loadout', (act) => { act.setLoadout({ coach, push, direction, habits: coachOf(coach).starts }); act.enterDraft(); act.leaveDraftToTeam(); act.toWeek(); }, play, answer('coach'), play), START);
    expect(wednesday('momentum_chaser', 'standard', 'shop')).toMatchObject({ moment: 'sign', sign: { symbol: 'NRG', text: 'Sign NRG, drop VST' } });
    expect(wednesday('contrarian', 'aggressive', 'shop')).toMatchObject({ moment: 'sign', sign: { ask: null, text: 'Look at GEV' } });
  });
});

describe('with something missing', () => {
  const wednesday = week('wednesday');

  it('a week in which nobody named a free agent says so, and the Huddle has nothing to sign', () => {
    const facts = { ...wednesday, answer: () => ({ asks: 'up', ready: [], pool: [], shadow: null, coach: null }) }, free = freeModel(facts, START);
    expect(free).toMatchObject({ open: true, card: null, picks: null, rows: [], looking: { title: 'Nobody named one yet', line: 'They are still looking.' }, left: 'One signing a week' });
    expect(freeLine(facts, START)).toEqual({ who: 'both', text: 'We are still looking.' });
    expect([momentOf(facts), huddleModel(facts, START).sign]).toEqual(['before', null]);
    expect(huddleModel(facts, ui(['askHuddle', 'win'])).shadow.line).toBe('GEV has to carry us now.');
    // without a big gap the button on the match has nobody to speak of either
    expect(huddleLine({ ...facts, behind: false }, 'match').text).toBe('Quiet so far. I am changing nothing.');
  });

  it('a stock without a company name shows its symbol alone', () => {
    const facts = { ...wednesday, stock: (symbol) => ({ ...wednesday.stock(symbol), name: undefined }) }, page = pageModel(facts, 'GEV', ui(['see', 'GEV']));
    expect(JSON.stringify([page, analysisModel(facts, page), freeModel(facts, START)])).not.toMatch(/undefined|null for/);
    expect(analysisModel(facts, page).asks[0].question).toBe('How big is this for GEV?');
  });
});

describe('the group and the fuse', () => {
  it('the player\'s own match comes first, in whatever order the group plays them', () => {
    const facts = week('monday'), turned = groupModel({ ...facts, matches: () => [...facts.matches()].reverse() });
    expect(turned.matches.map((m) => m.mine)).toEqual([true, false]);
    expect(turned.matches).toEqual(groupModel(facts).matches);
  });

  it('a day past the last bomb, or past the last bust, stays on the fuse', () => {
    expect([onFuse(0), onFuse(1), onFuse(-1)]).toEqual([50, 70, 30]);
    expect([onFuse(2.4), onFuse(-2.4)]).toEqual([98, 2]);
    expect([onFuse(9), onFuse(-9)]).toEqual([98, 2]);
  });
});
