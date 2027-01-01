// src/components/Flagship/model/rareMoments.test.js
//
// WHAT THE SCREENS SAY WHEN SOMETHING RARE HAPPENS. In the sample week the two
// agents never raise a plan that got to its price and never want out of a loss;
// a live game's can. And some things the dice of models.test.js throw once in a
// hundred weeks. Each is set up here by hand.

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
import { roomFor } from './freeModel';
import { groupModel } from './groupModel';
import { huddleModel } from './huddleModel';
import { lineupDay } from './lineupModel';
import { pageModel } from './pageModel';
import { teamLog } from './teamLog';

const ui = (...moves) => moves.reduce(uiReducer, START);
/** The sample week in jumps, up to a moment. */
const week = (startAt, ...moves) => { const game = createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return game.snapshot(); };
const answer = (who) => (act) => act.answer(who), play = (act) => act.play();
/** A stock's own page, with its views. */
const pageOf = (facts, symbol) => { const page = pageModel(facts, symbol, ui(['see', symbol])); return { page, analysis: analysisModel(facts, page), bombs: bombModel(facts, page), levels: levelsModel(facts, page) }; };

describe('at 2:00 PM', () => {
  it('the two can also want out of a loss, raise a plan that got there, or let it run', () => {
    const facts = week('check'), { day, step } = facts, open = facts.check(day), seven = facts.lineup(day), tie = (change) => tieModel({ ...facts, check: () => ({ ...open, ...change }) });
    const place = seven.findIndex((s, k) => facts.stockDay(s, day, step, k).pct < 0), raise = { reached: true, views: { shadow: 'bank', coach: 'raise' } };
    expect(tie({ symbol: seven[place], place }).shadow.verdict).toBe('Get out now');
    expect(tie({ ...raise, raiseTo: 2 })).toMatchObject({ shadow: { verdict: 'Bank it' }, coach: { verdict: 'Raise it' } });
    expect(tie({ ...raise, raiseTo: 2 }).coach.worth).toMatch(/^\+223 at \$\d+\.\d\d$/); // the TenBagger, as a Star
    expect(tie({ ...raise, raiseTo: null }).coach).toMatchObject({ verdict: 'Let it run', worth: 'To the close' });
  });

  it('a raised plan says its new price on the page and on the bombs, or that it runs to the close', () => {
    const { state } = week('check', answer('coach'), play, play, answer('shadow')), { symbol } = state.calls[4];
    const raised = (raiseTo) => pageOf(factsOf({ ...state, calls: { ...state.calls, 4: { ...state.calls[4], how: 'raise', raiseTo } } }), symbol), up = raised(2), on = raised(null);
    expect(up.analysis.coach.words).toContain('We raised it. I bank at the TenBagger now.');
    expect(up.bombs.plan.bank.text).toBe(`Plan banks ${up.page.plan.win}`);
    expect(up.page.plan.win).not.toBe(pageOf(factsOf(state), symbol).page.plan.win);
    expect(on.analysis.coach.words).toContain('I let it run to the close.');
    expect([on.bombs.plan.bank, on.page.plan.prices.bank, on.levels.levels.bank]).toEqual([null, null, 'The close']);
  });

  it('a call the player was away for is not one of "our own points"', () => {
    const won = (monday, friday) => huddleModel(week('check', answer(monday), play, USUAL.wednesday, play, answer(friday)), START).coach;
    expect(won('coach', 'shadow')).toEqual({ verdict: 'Good week', line: 'We made our own points on the close calls.' });
    expect(won('away', 'away')).toEqual({ verdict: 'Good week', line: 'We won it with the lineup.' });
  });
});

describe('between the days', () => {
  it('the team says a stock went to Support only when it stands there, and only when the lineup was the team\'s', () => {
    const facts = week('wednesday'), seven = facts.lineup(2);
    const fell = (stocks, more) => teamLog({ ...facts, ...more, fellOn: (d) => (d === 2 ? stocks : []) }, 99).map((x) => x.text).filter((text) => text.includes('fell hard'));
    expect(fell([seven[1], seven[5]])).toEqual([`${seven[5]} fell hard, so it went to Support`]);
    expect(fell([seven[4], seven[6]])).toEqual([`${seven[4]} and ${seven[6]} fell hard, so they went to Support`]);
    expect(fell([seven[0]])).toEqual([]);
    expect(fell([seven[5]], { state: { ...facts.state, lineups: { 2: seven } } })).toEqual([]);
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
