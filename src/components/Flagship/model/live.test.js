// src/components/Flagship/model/live.test.js
//
// WHAT ONLY A LIVE WEEK BRINGS. In the sample the two agents always split at
// 2:00 PM, every stock always has a price, and everybody always has an answer.
// In a live game they can agree, one of them can have none, a stock can stand
// still all day, and a rival can have three stocks. Those weeks are played by
// dice too, and held against the same truths. On the three screens they are in
// ../live.jsdom.test.jsx.

import { describe, expect, it, vi } from 'vitest';
import { MISSING, lacks, noPriceFor, theySay, withoutPrice } from '../__fixtures__/live.js';
import { factsOf } from '../../../flagship/__fixtures__/sample.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { holdUp } from '../__fixtures__/truths.js';
import { START, uiReducer } from '../uiState';
import { aboutModel } from './aboutModel';
import { analysisModel } from './analysisModel';
import { bombModel } from './bombModel';
import { levelsModel } from './chartModel';
import { draftModel } from './draftModel';
import { faceLabel } from './faceModel';
import { freeLine, freeModel } from './freeModel';
import { groupModel } from './groupModel';
import { huddleLine } from './huddleLine';
import { huddleModel, usualMove } from './huddleModel';
import { lineupModel } from './lineupModel';
import { coachSheet, directionSheet, firstPage } from './loadoutModel';
import { matchModel } from './matchModel';
import { notesOn, openNote } from './notesModel';
import { pageModel } from './pageModel';
import { recordModel } from './recordModel';
import { sevenModel } from './sevenModel';
import { sheetModel } from './sheetModel';
import { stageModel } from './stageModel';
import { teamLog } from './teamLog';

vi.setConfig({ testTimeout: 60_000 });

const ui = (...moves) => moves.reduce(uiReducer, START);
const lies = (weeks, change) => Object.entries(holdUp(weeks, change)).filter(([, found]) => found.lies.length);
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
      title: 'They agreed: bank GEV', line: 'There was no tie to break.', says: ['Same here', 'Points are ours'], side: 'both', evening: '132 to 92. The call on GEV cost 87.',
      note: ['They agreed, Monday', 'They banked it. It kept climbing.', null], row: 'They agreed: bank GEV', right: BEFORE, you: 'No ties to break yet', log: 'Banked GEV, both agreed',
    });
    expect(told(kept)).toMatchObject({ title: 'They agreed: keep the plan', says: ['Same here', 'Plan stays on'], evening: '219 to 92. The call on GEV was worth 87.', note: ['They agreed, Monday', 'They kept the plan. It ran to a Double Bagger.', null], row: "They agreed: keep GEV's plan", log: 'Kept the plan on GEV, both agreed' });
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
        title: 'The plan goes on', line: 'They did not both answer, so nothing changes.', says: ['Watching GEV', '7 plans are open'], side: null, evening: '219 to 92.',
        note: ['They did not both answer, Monday', "GEV's plan went on. It ran to a Double Bagger.", null], row: "They did not both answer, so GEV's plan went on", right: BEFORE, you: 'No ties to break yet', log: "GEV's plan went on, they did not both answer",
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
      'over', 'It stays banked', 'NRG stayed banked. It kept climbing.', 'They did not both answer, so NRG stayed banked', 'NRG stayed banked, they did not both answer',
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
    const facts = noon('GEV'), page = pageModel(facts, 'GEV', ui(['see', 'GEV'])), bombs = bombModel(facts, page), [row] = matchModel(facts).rows;
    expect(faceLabel(facts, row.mine, 'your Star')).toBe('GEV, your Star, No price yet');
    expect([page.status.text, page.status.facts.map((f) => f.text), page.price, page.change]).toEqual(['No price yet', ['your Star'], '$598.00', null]);
    expect([bombs.bead, bombs.line, bombs.toGo, bombs.check, bombs.story]).toEqual([null, [], null, null, 'Needs $636.28 for the plan to bank +223. It gets out at $570.69.']);
    expect(analysisModel(facts, page).plan).toMatchObject({ now: null, win: '+223', lose: '\u2212101', ends: { win: { line: 'if it works' }, lose: { line: 'if it fails' } } });
    expect(lineupModel(facts, START).cards[0].note).toBe('No price yet');
    expect(sevenModel(facts).rows[0]).toMatchObject({ done: false, made: 0, text: '' });
    expect(aboutModel(facts, START, { symbol: 'GEV', side: 'mine', how: 'look' }).line).toBe('Your Star. No price yet.');
    expect(huddleModel(facts, START).shadow).toEqual({ verdict: 'Watching GEV', line: 'It has no price yet.' });
    const theirs = matchModel(noon(row.theirs.symbol)).rows[0].theirs;
    expect(faceLabel(facts, theirs, "Maya's Star")).toBe(`${theirs.symbol}, Maya's Star, No price yet`);
  });

  it('has not traded once the day is over: its Star says so, and nobody counts a plan that ran to the close', () => {
    noPriceFor('GEV');
    const game = createSampleGame({ startAt: 'monday', calm: true }), moment = (more) => withoutPrice(more ? factsOf({ ...game.snapshot().state, ...more }) : game.snapshot(), 'GEV');
    game.act.play();
    expect(game.snapshot().check(0).symbol).toBe('ETN'); // the two talk about another one then
    game.act.answer('coach');
    const evening = moment(), bell = moment({ phase: 'open', step: 13, calls: {} }), page = pageModel(evening, 'GEV', ui(['see', 'GEV'])), says = huddleModel(evening, START);
    expect([says.shadow, says.coach]).toEqual([{ verdict: 'GEV did not trade', line: 'My Star had no price today.' }, { verdict: 'RCL +28', line: 'I keep it as my Star tomorrow.' }]);
    expect(huddleModel(bell, START).shadow).toEqual({ verdict: 'Watching GEV', line: 'It did not trade today.' });
    expect([page.status.text, bombModel(evening, page).story, faceLabel(evening, matchModel(evening).rows[0].mine, 'your Star')]).toEqual(['It did not trade today', 'A normal day for GEV is 3.2%. It did not trade today.', 'GEV, your Star, Did not trade']);
    expect([lineupModel(evening, START).cards[0].note, sevenModel(bell).rows[0].text]).toEqual(['Did not trade', 'Did not trade']);
    expect(analysisModel(evening, page).asks.find((a) => a.id === 'week').week[0]).toMatchObject({ name: 'Mon', text: '\u00b7', how: 'no trade' });
    expect(recordModel(evening).plans.map((p) => p.count)).toEqual([0, 0, 6]);
  });

  it('leaves every other sentence of the week true, whosever it is', () => {
    noPriceFor('GEV', 'NRG', 'NVDA', 'RCL', 'COIN');
    expect(lies([211, 236])).toEqual([]);
  });
});

describe('with something missing', () => {
  /** A moment of the week, after some moves, as a live game without it would tell it, and how the two answer one of the player's questions then. */
  const at = (startAt, name, ...moves) => { lacks(MISSING[name]); const game = createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return MISSING[name].change(game.snapshot()); };
  /** The same day, some half hours after its bell. */
  const during = (facts, step) => { const later = factsOf({ ...facts.state, phase: 'open', step }); return { ...later, stock: facts.stock }; };
  const asked = (facts, id) => { const { shadow, coach } = huddleModel(facts, ui(['askHuddle', id]), 1); return [shadow, coach]; };
  const pageOf = (facts, symbol) => { const page = pageModel(facts, symbol, ui(['see', symbol])); return { page, analysis: analysisModel(facts, page), bombs: bombModel(facts, page), levels: levelsModel(facts, page) }; };
  const SILENT = { verdict: 'Still thinking', line: 'I have no answer yet.' }, LOOKING = { verdict: 'Still looking', line: 'I have not found one yet.' };

  it.each(Object.keys(MISSING))('%s: the week goes on to its end, and everything else the screens say is there and true', (name) => {
    lacks(MISSING[name]);
    expect(lies([216], MISSING[name].change)).toEqual([]);
  });

  it('a plan without a price to start from has dashes for its numbers, and no story', () => {
    const facts = at('wednesday', 'one of our stocks has no price and no last close'), { page, analysis, bombs, levels } = pageOf(facts, 'GEV'), none = { start: '\u2013', bank: '\u2013', out: '\u2013', win: '\u2013', lose: '\u2013', bead: null, off: { win: true, lose: true } };
    for (const plan of [page.plan, analysis.plan, sevenModel(facts).rows[0].plan, lineupModel(facts, START).cards[0].plan]) expect(plan).toMatchObject(none);
    expect([page.price, page.change, analysis.say.cards.map((c) => c.ends), levels.levels, levels.note]).toEqual(['\u2013', null, ['no price yet', 'no price yet', 'no price yet'], null, 'no price yet']);
    expect([bombs.plan, bombs.bead, bombs.story]).toEqual([null, null, 'A normal day for GEV is 3.2%. It has no price yet.']);
  });

  it('a free agent nobody has a price for has no plan in numbers, and no move', () => {
    // with no chart to read nobody has named it, so the player has to ask for its plan
    const facts = at('wednesday', 'a free agent has none', (act) => act.writePlan('NRG')), free = freeModel(facts, ui(['tap', { symbol: 'NRG', side: 'free', phase: facts.phase, how: 'look' }])).card, { page } = pageOf(facts, 'NRG'), about = aboutModel(facts, START, { symbol: 'NRG', side: 'free', how: 'card' });
    expect([free.symbol, free.plan.win, free.plan.out, free.lately]).toEqual(['NRG', '\u2013', '\u2013', { text: 'No price yet', span: '', way: 0, moved: false }]);
    expect([page.price, page.status.text, about.scene.move]).toEqual(['\u2013', 'A free agent with a plan', { text: '3.6% a day', way: 0 }]);
    const game = createSampleGame({ startAt: 'wednesday', calm: true });
    game.act.ask('move');
    const moving = MISSING['a free agent has none'].change(game.snapshot()), rows = freeModel(moving, ui(['tap', { symbol: 'PWR', side: 'free', phase: moving.phase, how: 'look' }])).rows;
    expect(['SHOP', 'NRG'].map((s) => rows.find((r) => r.symbol === s)).map((r) => [r.read, r.ink])).toEqual([['+3.6% Mon and Tue', 'up'], ['No price yet', null]]);
  });

  it('an agent that has named no free agent is still looking, and the other one\'s can be signed', () => {
    for (const [name, symbol, line, says] of [['only Shadow has named a free agent', 'NRG', 'I would take NRG.', { verdict: 'I found NRG', line: 'Sells power in Texas, where the data centers are going.' }], ['only Coach has named one', 'SHOP', 'I would take SHOP.', { verdict: 'I found SHOP', line: 'It just broke out. I want in early.' }]]) {
      const facts = at('wednesday', name), free = freeModel(facts, START), huddle = huddleModel(facts, START), shadows = name.includes('Shadow');
      expect([free.card.symbol, free.card.can, free.looking, freeLine(facts, START).text, huddle.scene.symbol], name).toEqual([symbol, 'sign', null, line, symbol]);
      expect([free.picks[shadows ? 'shadow' : 'coach'], free.picks[shadows ? 'coach' : 'shadow']]).toEqual([{ symbol, on: true }, { symbol: null, on: false }]);
      expect([huddle.shadow, huddle.coach]).toEqual(shadows ? [says, LOOKING] : [LOOKING, says]);
    }
  });

  it('a rival\'s empty places stay empty, and a rival without a coach has none', () => {
    const three = at('monday', 'the rival has three stocks'), none = at('monday', 'the rival has none'), alone = at('monday', 'the rival has no coach, and another team has none');
    expect([matchModel(three).rows, matchModel(none).rows].map((rows) => rows.filter((r) => r.theirs).length)).toEqual([3, 0]);
    expect(asked(none, 'rival')[0]).toEqual({ verdict: 'No Stars yet', line: 'I cannot see whom they start.' });
    expect([firstPage(alone).rival.who, groupModel(alone).rows.map((r) => r.who), asked(alone, 'rival')[1]]).toEqual(['Maya', ['You and the Trend Follower', 'Maya', 'Dev', 'House team'], { verdict: 'No coach', line: 'I cannot say how they play.' }]);
  });

  it('a coach that has not answered yet says so, wherever it would have', () => {
    const facts = at('monday', 'the coach has named no Star and no place, and has not said how bold or who makes room'), { analysis } = pageOf(facts, 'GEV'), named = { verdict: 'No Star yet', line: 'I have not named one yet.' };
    expect([huddleModel(facts, START).coach, lineupModel(facts, START).says.coach]).toEqual([named, named]);
    expect([asked(facts, 'worry')[1], sheetModel(facts, { symbol: 'GEV', side: 'mine', how: 'look' }, 0).coach, { verdict: analysis.coach.verdict, line: analysis.coach.words }]).toEqual([SILENT, SILENT, SILENT]);
    expect([analysis.say.hint, analysis.say.cards.map((c) => [c.shadow, c.coach])]).toEqual(['Shadow says Balanced', [[false, false], [true, false], [false, false]]]);
  });

  it('a check that waits for an answer is not a tie yet: the one that has answered says what it would do, and no time is left below zero', () => {
    const facts = at('check', 'an answer at the check is still on its way, after the time for it'), huddle = huddleModel(facts, START), { analysis } = pageOf(facts, 'GEV');
    expect([huddle.title, huddle.line]).toEqual(['They talk about GEV', 'One of them is still thinking. 0 minutes left.']);
    expect([huddle.shadow.verdict, huddle.shadow.worth, huddle.coach]).toEqual(['Bank it now', 'Keep +58', { how: null, ...SILENT, worth: '' }]);
    for (const tab of ['match', 'lineup', 'free', 'group']) expect(huddleLine(facts, tab, { free: freeLine(facts, START), group: { who: 'coach', text: '' } }).text).toBe('They talk about GEV. One is still thinking.');
    expect([analysis.coach.verdict, analysis.coach.words, sevenModel(facts).argued]).toEqual(['Still thinking', 'I have no answer yet.', { text: 'They talk about GEV. Once that is settled you can change the plans.', button: 'Hear what they say' }]);
  });

  it('a player who has not studied an idea yet is asked to pick one, and nobody looks for what fits it', () => {
    const facts = at('wednesday', 'the player has no direction yet'), sheet = directionSheet(facts, { what: 'direction', when: 'now', loadout: facts.loadout }), none = { id: null, name: 'None yet', words: 'Pick one, and Shadow looks there first.' };
    expect([firstPage(facts).direction, sevenModel(facts).next.direction, recordModel(facts).direction]).toEqual(['None yet', none, null]);
    expect([sheet, sheet.directions.some((d) => d.on), sheet.done]).toMatchObject([none, false, { text: 'Pick a direction', off: true }]);
    expect(freeModel(facts, START).small.map((q) => q.id)).toEqual(['beat', 'move']);
    expect(freeModel(at('wednesday', 'nobody has named one'), START).small.map((q) => q.id)).toEqual(['beat', 'fit', 'move']);
    const picked = directionSheet(facts, { what: 'direction', when: 'now', loadout: { ...facts.loadout, direction: 'shop' } });
    expect([picked.name, picked.done]).toEqual(['Shoppers', { text: 'Equip Shoppers', off: false }]);
  });

  it('a loadout says nothing of a board that is not there, nor of a next direction that nobody studies', () => {
    const facts = at('loadout', 'no stock opens the board yet'), edit = (what) => ({ what, when: 'now', loadout: facts.loadout });
    expect([firstPage(facts).opens, coachSheet(facts, edit('coach')).opens, coachSheet(facts, edit('coach')).board]).toEqual(['', '', []]);
    expect([directionSheet(facts, edit('direction')).next.name, directionSheet(at('loadout', 'no direction is being studied'), edit('direction')).next]).toEqual(['Weight loss shots', null]);
  });

  it('an agent that has named no stock in the draft is still looking, and only the wishes there are are told', () => {
    const facts = at('draft', 'the coach has named nobody for this pick'), { wants } = draftModel(facts, START), next = draftModel(at('draft', 'the coach has named nobody for the pick after it'), ui(['openRow', 'GEV'])).rows.find((r) => r.open);
    expect([wants.shadow.symbol, wants.shadow.text, wants.coach, wants.agree]).toEqual(['GEV', 'Draft GEV', { who: 'coach', symbol: null, name: 'Still looking', line: 'I have not named one yet.', state: 'quiet' }, false]);
    expect(next.after).toBe('Then your team would want MU.');
  });

  it('a stock whose normal day nobody has worked out says so, or says nothing', () => {
    const name = 'nobody has worked out how far one stock moves on a normal day', board = at('draft', name), { page, bombs, levels } = pageOf(board, 'PWR'), row = draftModel(board, START).rows.find((r) => r.symbol === 'PWR');
    expect([row.usual, usualMove(board, 'PWR').text, page.status.facts.map((f) => f.text)]).toEqual(['', '', ['as your Star']]);
    const first = { ...board, draftBoard: () => ({ ...board.draftBoard(), coach: ['PWR'] }) }; // one the coach names all the same
    expect([draftModel(first, START).wants.coach.more, draftModel(board, START).wants.coach.more]).toEqual(['', '2.8% on a normal day']);
    // the scale of its day is counted in normal days, so it stays empty, also while the stock trades
    const day = pageOf(during(at('wednesday', name), 6), 'PWR'), story = 'Nobody has worked out a normal day for PWR yet, so nobody can say where its bombs are.';
    for (const b of [bombs, day.bombs]) expect([b.about, b.story, b.started, b.line, b.bead, b.plan, b.toGo, new Set(b.levels.flatMap((l) => [l.move, l.price, l.tag]))]).toEqual(['Its normal day', story, false, [], null, null, null, new Set(['\u2013', ''])]);
    expect([bombs.from, day.bombs.from, levels.levels]).toEqual([expect.stringMatching(/^From \$/), expect.stringMatching(/^From \$/), null]);
    const theirs = { ...board, stage: 'week', sideOf: () => 'rival', rivalLineup: () => [] };
    expect([pageOf(theirs, 'PWR').analysis.shadow.verdict, aboutModel(theirs, START, { symbol: 'PWR', side: 'rival', how: 'look' }).shadow.verdict]).toEqual(['Hard to say', 'Hard to say']);
  });

  it('a chance nobody has worked out is not shown', () => {
    expect(JSON.stringify(stageModel(at('monday', 'nobody has worked out the chance'), true))).not.toMatch(/null|NaN|to win/);
  });
});
