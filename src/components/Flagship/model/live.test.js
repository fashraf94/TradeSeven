// src/components/Flagship/model/live.test.js
//
// WHAT ONLY A LIVE WEEK BRINGS. In the sample the two agents always split at
// 2:00 PM and every stock always has a price. In a live game they can agree,
// one of them can have no answer, and a stock can stand still all day. Those
// weeks are played by dice too, and held against the same truths. On the three
// screens they are in ../live.jsdom.test.jsx.

import { describe, expect, it, vi } from 'vitest';
import { noPriceFor, theySay, withoutPrice } from '../__fixtures__/live.js';
import { factsOf } from '../../../flagship/sample/facts.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { holdUp } from '../__fixtures__/truths.js';
import { START, uiReducer } from '../uiState';
import { aboutModel } from './aboutModel';
import { analysisModel } from './analysisModel';
import { bombModel } from './bombModel';
import { faceLabel } from './faceModel';
import { huddleModel } from './huddleModel';
import { lineupModel } from './lineupModel';
import { matchModel } from './matchModel';
import { notesOn, openNote } from './notesModel';
import { pageModel } from './pageModel';
import { recordModel } from './recordModel';
import { sevenModel } from './sevenModel';
import { teamLog } from './teamLog';

vi.setConfig({ testTimeout: 60_000 });

const lies = (weeks) => Object.entries(holdUp(weeks)).filter(([, found]) => found.lies.length);
/** Monday, played through without the player: nobody had to ask them. And the same half an hour after the check. */
function monday(views) {
  theySay(views);
  const game = createSampleGame({ startAt: 'monday', calm: true });
  game.act.play();
  const over = game.snapshot();
  expect(over.phase).toBe('after');
  return { over, open: factsOf({ ...over.state, phase: 'open', step: 10 }) };
}
/** What is told about that check: in the Huddle while the day is on, and everywhere once it is over. */
function told({ over, open }) {
  const { title, line, shadow, coach, scene } = huddleModel(open, START), [note] = notesOn(over, 'GEV'), record = recordModel(over);
  return {
    title, line, says: [shadow.verdict, coach.verdict], side: scene.side, evening: huddleModel(over, START).line, note: [note.label, note.text, note.ask], row: record.splits.rows[0].text,
    right: record.splits.counts.map((c) => `${c.right} of ${c.of}`), you: record.parts.find((p) => p.who === 'you').text, log: teamLog(over, 99).find((x) => x.at === over.checkOf(0) && /GEV/.test(x.text)).text,
  };
}
const BEFORE = ['1 of 3', '2 of 3', '2 of 3']; // who was right so far: nothing was split, so nothing is added

describe('a check at which the two say the same', () => {
  it('is theirs: they agreed, and nobody asks the player about it', () => {
    const banked = monday(() => ({ shadow: 'bank', coach: 'bank' })), kept = monday(() => ({ shadow: 'keep', coach: 'keep' }));
    expect(told(banked)).toEqual({
      title: 'They agreed: bank GEV', line: 'There was no tie to break.', says: ['Same here', 'Points are ours'], side: 'both', evening: '132 to 112. The call on GEV cost 83.',
      note: ['They agreed, Monday', 'They banked it. It kept climbing.', null], row: 'They agreed: bank GEV', right: BEFORE, you: 'No ties to break yet', log: 'Banked GEV, both agreed',
    });
    expect(told(kept)).toMatchObject({ title: 'They agreed: keep the plan', says: ['Same here', 'Plan stays on'], evening: '215 to 112. The call on GEV was worth 83.', note: ['They agreed, Monday', 'They kept the plan. It banked at the Double Bagger.', null], row: "They agreed: keep GEV's plan", log: 'Kept the plan on GEV, both agreed' });
    expect([openNote(banked.over), openNote(kept.over)]).toEqual([null, null]);
  });

  it('leaves every other sentence of the week true', () => {
    theySay(({ choices }) => ({ shadow: choices[0], coach: choices[0] }));
    expect(lies([211])).toEqual([]);
    theySay(() => ({ shadow: 'bank', coach: 'bank' }));
    expect(lies([236])).toEqual([]);
  });
});

describe('a check at which one of them has no answer', () => {
  it('changes nothing: the plan went on, and that was nobody\'s call', () => {
    for (const views of [{ shadow: 'bank', coach: null }, { shadow: null, coach: 'keep' }, { shadow: null, coach: null }]) {
      expect(told(monday(() => views)), JSON.stringify(views)).toEqual({
        title: 'The plan goes on', line: 'One of them had no answer, so nothing changes.', says: ['Watching GEV', '7 plans are open'], side: null, evening: '215 to 112.',
        note: ['One had no answer, Monday', "GEV's plan went on. It banked at the Double Bagger.", null], row: "One had no answer, so GEV's plan went on", right: BEFORE, you: 'No ties to break yet', log: "GEV's plan went on, one had no answer",
      });
    }
  });

  it('leaves a plan that had reached its price banked', () => {
    theySay((check) => (check.reached ? { shadow: 'raise', coach: null } : { shadow: 'bank', coach: 'keep' }));
    const game = createSampleGame({ startAt: 'wednesday', calm: true });
    game.act.sign('NRG', 'HOOD', 'balanced');
    game.act.play();
    const over = game.snapshot(), open = factsOf({ ...over.state, phase: 'open', step: 10 });
    expect([over.phase, huddleModel(open, START).title, notesOn(over, 'NRG')[0].text, recordModel(over).splits.rows[0].text, teamLog(over, 1)[0].text]).toEqual([
      'over', 'It stays banked', 'NRG stayed banked. It kept climbing.', 'One had no answer, so NRG stayed banked', 'NRG stayed banked, one had no answer',
    ]);
    expect(huddleModel(over, START).coach).toEqual({ verdict: 'Next week', line: 'The record shows where we lost it.' });
  });

  it('leaves every other sentence of the week true', () => {
    theySay(() => ({ shadow: 'bank', coach: null }));
    expect(lies([211])).toEqual([]);
    theySay(() => ({ shadow: null, coach: 'bank' }));
    expect(lies([236])).toEqual([]);
  });
});

describe('a stock without a price', () => {
  const noon = (symbol) => { noPriceFor(symbol); const { state } = createSampleGame({ startAt: 'monday', calm: true }).snapshot(); return withoutPrice(factsOf({ ...state, phase: 'open', step: 5 }), symbol); };

  it('says so on every screen, and shows no points and no move', () => {
    const facts = noon('GEV'), ui = uiReducer(START, ['see', 'GEV']), page = pageModel(facts, 'GEV', ui), bombs = bombModel(facts, page), [row] = matchModel(facts).rows;
    expect(faceLabel(facts, row.mine, 'your Star')).toBe('GEV, your Star, No price yet');
    expect([page.status.text, page.status.facts.map((f) => f.text), page.price, page.change]).toEqual(['No price yet', ['your Star'], '$598.00', null]);
    expect([bombs.bead, bombs.line, bombs.toGo, bombs.check, bombs.story]).toEqual([null, [], null, null, 'Needs $626.71 for the plan to bank +141. It gets out at $580.77.']);
    expect(analysisModel(facts, page).plan).toMatchObject({ now: null, win: '+141', lose: '\u221258', ends: { win: { line: 'if it works' }, lose: { line: 'if it fails' } } });
    expect(lineupModel(facts, START).cards[0].note).toBe('No price yet');
    expect(sevenModel(facts).rows[0]).toMatchObject({ done: false, made: 0, text: '' });
    expect(aboutModel(facts, START, { symbol: 'GEV', side: 'mine', how: 'look' }).line).toBe('Your Star. No price yet.');
    expect(huddleModel(facts, START).shadow).toEqual({ verdict: 'Watching GEV', line: 'It has no price yet.' });
    const theirs = matchModel(noon(row.theirs.symbol)).rows[0].theirs;
    expect(faceLabel(facts, theirs, "Maya's Star")).toBe(`${theirs.symbol}, Maya's Star, No price yet`);
  });

  it('leaves every other sentence of the week true, whosever it is', () => {
    noPriceFor('GEV', 'NRG', 'NVDA', 'RCL', 'COIN');
    expect(lies([211, 236])).toEqual([]);
  });
});
