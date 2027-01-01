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
import { START, tappedNow, uiReducer } from '../uiState';
import { aboutModel } from './aboutModel';
import { analysisModel } from './analysisModel';
import { bombModel } from './bombModel';
import { levelsModel } from './chartModel';
import { tieModel } from './checkModel';
import { faceLabel, faceOf, onFuse, standsText } from './faceModel';
import { freeHero, freeLine, freeModel, roomFor } from './freeModel';
import { groupModel } from './groupModel';
import { huddleLine } from './huddleLine';
import { huddleModel, momentOf } from './huddleModel';
import { lineupDay, lineupModel } from './lineupModel';
import { notesOn } from './notesModel';
import { pageModel } from './pageModel';
import { recordModel } from './recordModel';
import { sevenModel } from './sevenModel';
import { sheetModel } from './sheetModel';
import { spokenModel } from './spokenModel';
import { teamLog } from './teamLog';
import { money, percent } from '../words';

const ui = (...moves) => moves.reduce(uiReducer, START);
/** The sample week in jumps, up to a moment. */
const week = (startAt, ...moves) => { const game = createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return game.snapshot(); };
const answer = (who) => (act) => act.answer(who), play = (act) => act.play();
/** On Monday morning with another loadout, its draft left to that team. */
const weekAs = (coach, push, direction, ...moves) => week('loadout', (act) => { act.setLoadout({ coach, push, direction, habits: coachOf(coach).starts }); act.enterDraft(); act.leaveDraftToTeam(); act.toWeek(); }, ...moves);
/** A stock's own page, with its views. */
const pageOf = (facts, symbol) => { const page = pageModel(facts, symbol, ui(['see', symbol])); return { page, analysis: analysisModel(facts, page), bombs: bombModel(facts, page), levels: levelsModel(facts, page) }; };
/** The same week with another decision on its last day. */
const withCall = ({ state, day }, change, more) => factsOf({ ...state, ...more, calls: { ...state.calls, [day]: { ...state.calls[day], ...change } } });
/** The same day at another moment of it, while the plans still run: half an hour after the check, if nothing else is said. */
const during = ({ state }, step, more) => factsOf({ ...state, phase: 'open', step, ...more });
const halfPastTwo = (facts) => during(facts, 10);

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
  it('a stock tapped while the day ran no longer counts, not even in the first picture after it', () => {
    const facts = week('check'), from = (phase) => tappedNow({ tapped: { symbol: 'MU', phase } }, facts)?.symbol;
    expect([from('open'), from('check')]).toEqual([undefined, 'MU']);
  });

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

  it('while the two argue about a plan that got there it has not ended: every screen says that this is the player\'s call', () => {
    const facts = gotThere(), { page, analysis, bombs } = pageOf(facts, 'NRG');
    expect([facts.phase, tieModel(facts).symbol, page.plan.win, page.plan.lose, page.plan.done]).toEqual(['check', 'NRG', '+101', 'your call', false]);
    expect(analysis.plan.ends).toEqual({ win: { points: '+101', line: 'your call', off: false }, lose: { points: '\u2013', line: 'can no longer come', off: true } });
    expect([bombs.story, bombs.plan.bank.text]).toEqual(['It reached $185.67, its bank price. What happens next is your call.', 'Plan banks +101, your call']);
  });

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

  it('the raised price belongs to the plan it was raised on: another one has its own, and with the first one it is back', () => {
    const raised = gotThere(answer('shadow')), { NRG: came } = raised.state.styles;
    const then = (...styles) => { const { page, analysis, bombs } = pageOf(during(raised, 10, { styles: { ...raised.state.styles, NRG: [...came, ...styles.map((style) => ({ day: 4, step: 10, style }))] } }), 'NRG'); return [analysis.say.line, page.plan.win, analysis.say.cards.map((c) => c.win).join(' '), bombs.plan.bank.text]; };
    expect(then()).toEqual(['Raised: it banks at the TenBagger.', '+167', '+106 +167 +167', 'Plan banks +167']);
    expect(then('bold')).toEqual(['Waits for the third bomb. A big win or a big loss.', '+167', '+106 +106 +167', 'Plan banks +167']);
    expect(then('bold', 'balanced')).toEqual(then());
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

  it('a safer plan whose price is behind the stock already would end at once, and it says with what', () => {
    const monday = week('check', answer('coach')), safer = (step, symbol) => pageOf(during(monday, step), symbol).analysis.say.cards.find((c) => c.id === 'safe');
    expect(safer(10, 'GEV')).toMatchObject({ win: '+81', lose: 'ends now', ends: '+81, ends now' }); // at $617.73, and Safe banks at $617.14
    expect(safer(12, 'MU')).toMatchObject({ win: 'ends now', lose: '\u221230', ends: '\u221230, ends now' }); // at $233.39, and Safe gets out at $233.50
    const now = during(monday, 10, { styles: { GEV: [{ day: 0, step: 10, style: 'safe' }] } });
    expect(now.stockDay('GEV', 0, 11, 0)).toMatchObject({ points: 81, end: { why: 'bank' } }); // and that is what it then makes
  });

  it('the same answer twice on the same stock is said once, with how often', () => {
    const you = (who) => recordModel(weekAs('contrarian', 'standard', 'shop', play, answer(who), play, play, answer(who))).parts.find((p) => p.who === 'you').text;
    expect([you('coach'), you('shadow')]).toEqual(['You banked COST twice', 'You kept the plan on COST twice']);
  });

  it('a price that came while the two still waited for an answer is the same news: the log tells it once', () => {
    const facts = weekAs('contrarian', 'measured', 'power', play, answer('away')), { end } = facts.stockDay('GEV', 0, facts.closeStep, facts.lineup(0).indexOf('GEV'));
    expect([end.why, end.at - facts.checkOf(0), facts.state.calls[0].at - facts.checkOf(0)]).toEqual(['bank', 0, 15 * 60_000]);
    const about = (view, symbol) => teamLog(view, 99).map((x) => x.text).filter((text) => text.includes(symbol) && !text.includes('Stars'));
    expect(about(facts, 'GEV')).toEqual(['Banked GEV, you were away']);
    // a price that came before the two spoke at all is news of its own: here it was lower again when the answer came, so the plan's own price is what counts
    const late = gotThere(answer('away')), day = (...asked) => { const played = late.stockDay(...asked); return asked[0] === 'NRG' && played.end ? { ...played, end: { ...played.end, why: 'bank', at: late.checkOf(asked[1]) - 30 * 60_000, seen: late.checkOf(asked[1]) } } : played; };
    expect(about({ ...late, stockDay: day }, 'NRG').slice(0, 2)).toEqual(['Banked NRG, you were away', expect.stringMatching(/^NRG reached its price: banked \+\d+$/)]);
  });

  it('a call the player was away for is not one of "our own points"', () => {
    const won = (monday, friday) => huddleModel(week('check', answer(monday), play, USUAL.wednesday, play, answer(friday)), START).coach;
    expect(won('coach', 'shadow')).toEqual({ verdict: 'Good week', line: 'We made our own points on the close calls.' });
    expect(won('away', 'away')).toEqual({ verdict: 'Good week', line: 'We won it with the lineup.' });
    const facts = withCall(week('check', answer('away'), play, USUAL.wednesday, play, answer('away')), { by: 'plan' }); // Monday's alone made 60
    expect([facts.callWorth(0), facts.lead > 0, huddleModel(facts, START).coach.line]).toEqual([expect.objectContaining({ by: 'away', worth: 60 }), true, 'We won it with the lineup.']);
  });
});

describe('between the days', () => {
  it('the team says of every stock that fell hard where it went, and why a Star stayed one', () => {
    const facts = week('wednesday'), seven = facts.lineup(2), eight = facts.bellOf(2) - 90 * 60_000;
    const fell = (stocks, more) => teamLog({ ...facts, ...more, fellOn: (d) => (d === 2 ? stocks : []) }, 99).map((x) => x.text).filter((text) => text.includes('fell hard'));
    expect(fell([seven[1], seven[5]])).toEqual([`${seven[5]} fell hard, so it went to Support`, `${seven[1]} fell hard. Nobody else is studied, so it stays a Star`]);
    expect(fell([seven[4], seven[6]])).toEqual([`${seven[4]} and ${seven[6]} fell hard, so they went to Support`]);
    expect(fell([seven[0], seven[1]])).toEqual([`${seven[0]} and ${seven[1]} fell hard. Nobody else is studied, so they stay Stars`]);
    // a lineup the player made that same morning came after the team's: what the team did at 8:00 stands in the log as it was, whatever the player then moved
    const own = (at, lowered) => ({ lineup: (d) => (d === 2 ? [seven[5], ...seven.slice(1, 5), seven[0], seven[6]] : facts.lineup(d)), state: { ...facts.state, lineups: { 2: [] }, setAt: { 2: at }, lowered } });
    expect(fell([seven[1], seven[5]], own(eight + 30 * 60_000, {}))).toEqual(fell([seven[1], seven[5]]));
    // in one that was set ahead, only what was moved in it
    expect(fell([seven[1], seven[5]], own(eight - 12 * 60 * 60_000, {}))).toEqual([]);
    expect(fell([], own(eight - 12 * 60 * 60_000, { 2: [seven[6]] }))).toEqual([`${seven[6]} fell hard, so it went to Support`]);
  });

  it('once every plan has ended, or the closing bell has rung, nobody says that the plans run on', () => {
    const over = week('check', answer('coach')), lines = (facts) => { const { title, line } = huddleModel(facts, START); return [title, line, huddleLine(facts, 'match').text]; };
    const ended = { ...during(over, 11, { calls: {} }), stockDay: (...asked) => { const played = over.stockDay(...asked); return { ...played, end: played.end || { why: 'out', at: over.now, seen: over.now, price: played.price } }; } };
    expect(lines(ended).slice(0, 2)).toEqual(['Nothing needs you', 'Every plan has ended for today.']);
    expect(lines(during(over, 13, { day: 1 }))).toEqual(['Nothing needs you', 'That was the closing bell.', 'That was the bell. I add it up.']);
  });

  it('after the last day nobody speaks of a next one, also when all seven plans are done before its close', () => {
    const allDone = (facts) => ({ ...facts, stockDay: (...asked) => { const played = facts.stockDay(...asked); return { ...played, end: played.end || { why: 'bank', at: facts.now, seen: facts.now, price: played.price } }; } });
    const noCall = ({ state }, day) => allDone(factsOf({ ...state, day, step: 11, phase: 'open', calls: {} })), monday = noCall(week('check'), 0), friday = noCall(week('wednesday', play), 4);
    expect([sevenModel(monday).dial.line, huddleModel(monday, START).coach]).toEqual(['Today is done. This counts from Tuesday.', { verdict: 'All seven are done', line: 'New prices tomorrow at 8:00.' }]);
    expect([sevenModel(friday).dial, huddleModel(friday, START).coach]).toEqual([null, { verdict: 'All seven are done', line: 'Our points are in for the week.' }]);
    expect(bombModel(friday, pageModel(friday, 'GEV', ui(['see', 'GEV']))).story).not.toMatch(/New prices/);
  });

  it('one of ours that leaves for a signing in the evening gets no new prices in the morning', () => {
    const story = (...moves) => { const facts = week('check', answer('coach'), ...moves); return ['HOOD', 'GEV'].map((symbol) => / New prices tomorrow at 8:00 AM\.$/.test(pageOf(facts, symbol).bombs.story)); };
    expect([story(), story((act) => act.sign('NRG', 'HOOD', 'balanced'))]).toEqual([[true, true], [false, true]]);
  });

  it('a card tells a stock nobody has read from one that is being read', () => {
    const note = (...moves) => lineupModel(week('wednesday', ...moves), START).cards.find((c) => c.symbol === 'HOOD').note;
    expect([note(), note((act) => act.study('HOOD'))]).toEqual(['Not studied', 'Being studied']);
  });

  it('what Shadow only reads tonight is not studied yet, and an agent that makes it a Star for tomorrow says so', () => {
    const asks = (symbol) => (act) => act.study(symbol), evening = (symbol, ...more) => week('check', answer('coach'), asks(symbol), ...more), sheet = (facts, symbol) => sheetModel(facts, { symbol, side: 'mine', how: 'look' }, facts.day);
    const beside = (facts, symbol) => aboutModel(facts, ui(['see', symbol]), { symbol, side: 'mine', how: 'page' }), star = (facts) => lineupModel(facts, ui(['go', 'lineup'], ['showDay', facts.day])).says.shadow;
    const hood = evening('HOOD'), tonight = 'Where new traders trade. I am studying it tonight.';
    expect([sheet(hood, 'HOOD').shadow.line, beside(hood, 'HOOD').shadow.line]).toEqual([tonight, tonight]);
    expect(star(evening('AVGO'))).toEqual({ verdict: 'AVGO is my Star', line: 'Makes custom AI chips for the giants. I am studying it tonight.' });
    expect(sheet(weekAs('contrarian', 'standard', 'steady', play, answer('coach'), asks('ISRG')), 'ISRG').coach).toEqual({ verdict: 'Star for me', line: 'Shadow reads it tonight, and a Star needs that.' });
    expect(sheet(evening('HOOD', play), 'HOOD').shadow.line).toBe('Where new traders trade. I studied it this week.'); // on Wednesday that night is behind them
  });

  it('a day on which both sides made the same is nobody\'s', () => {
    const facts = week('check', answer('coach')), evening = (mine, theirs) => { const day = { ...facts, today: { mine, theirs } }, { title, line } = huddleModel(day, START); return [title, line.split('.')[0], huddleLine(day, 'match').text]; };
    expect(evening(96, 96)).toEqual(['Monday is a tie', '96 to 96', 'An even Monday. Tuesday is next.']);
    expect(evening(97, 96)).toEqual(['Monday is yours', '97 to 96', 'Good Monday. Tuesday is next.']);
    expect(evening(95, 96)).toEqual(['Monday goes to Maya', '95 to 96', 'Rough Monday. Tuesday is next.']);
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

  it('the stock the player put on the card stays there only as long as it is free', () => {
    const facts = week('monday'), put = ui(['tap', { symbol: 'CEG', side: 'free', phase: 'before', how: 'look' }]), on = (view) => [freeModel(view, put).card.symbol, freeHero(view, put)];
    expect([on(facts), on({ ...facts, sideOf: (symbol) => (symbol === 'CEG' ? 'theirs' : facts.sideOf(symbol)) })]).toEqual([['CEG', 'CEG'], ['NRG', 'NRG']]);
  });

  it('a find whose plan waits for a price is looked at, not signed', () => {
    const wednesday = (...loadout) => huddleModel(weekAs(...loadout, play, answer('coach'), play), START);
    expect(wednesday('momentum_chaser', 'standard', 'shop')).toMatchObject({ moment: 'sign', sign: { symbol: 'NRG', text: 'Sign NRG, drop VST' } });
    expect(wednesday('contrarian', 'aggressive', 'shop')).toMatchObject({ moment: 'sign', sign: { ask: null, text: 'Look at GEV' } });
  });

  it('a price the player asked to hear about is told when a close comes beyond it, and then the stock can be signed', () => {
    const team = ['contrarian', 'measured', 'power'], watch = (act) => { act.writePlan('AMD'); act.watch('AMD'); }, tapped = ui(['tap', { symbol: 'AMD', side: 'free', phase: 'before', how: 'look' }]), card = (facts) => freeModel(facts, tapped).card;
    const monday = weekAs(...team, watch), wednesday = weekAs(...team, watch, play, answer('coach'), play), told = (facts) => [huddleLine(facts, 'match').text, teamLog(facts, 99).map((x) => `${x.when} ${x.text}`).filter((text) => text.includes('waited for'))];
    expect([monday.waits('AMD').price, card(monday).can, card(monday).coach.verdict]).toEqual([207.39, 'watch', 'Not now']);
    expect([monday, weekAs(...team, watch, play, answer('coach'))].map((facts) => told(facts)[1])).toEqual([[], []]);
    expect(told(wednesday)).toEqual(['AMD closed below $207.39. Its plan can start.', ['Tue 4:00 AMD closed below $207.39, the price we waited for']]);
    expect([card(wednesday).can, card(wednesday).coach]).toEqual(['sign', { verdict: 'It can start', line: 'It closed below $207.39, as I asked.' }]);
    expect(huddleLine(weekAs(...team, play, answer('coach'), play), 'match').text).not.toContain('AMD'); // nobody asked
  });

  it('when nothing free fits the player\'s direction the list says so, and what it is then', () => {
    const facts = weekAs('momentum_chaser', 'standard', 'shop', (act) => act.ask('fit')), free = freeModel(facts, START);
    expect([facts.answer().asks, free.say, free.title, free.card.symbol]).toEqual(['none', 'Nothing free fits Shoppers. These come closest.', 'Everyone else', 'MU']);
    expect(free.rows.filter((r) => facts.fitsDirection(r.symbol))).toEqual([]);
  });

  it('one of ours whose plan has ended can only play safer from the next day, and its offer says which', () => {
    const facts = halfPastTwo(weekAs('contrarian', 'aggressive', 'steady', play, answer('coach'))), { ours } = sevenModel(facts).hint;
    expect(ours.map(({ symbol, role, ends }) => [symbol, role, ends])).toEqual([['GEV', 'Star, Tue', '+79 if it works, \u221232 if it fails'], ['PYPL', 'Core', '+51 if it works, \u221218 if it fails']]);
    expect(pageOf(facts, 'GEV').analysis.say.cards.find((c) => c.id === 'safe').ends).toBe(ours[0].ends);
  });

  it('once it has played the newcomer\'s card says what it made, and on Friday, without a signing, whom Shadow has first', () => {
    const signed = week('wednesday', (act) => act.sign('NRG', 'HOOD', 'balanced'), play, answer('coach')), passed = week('wednesday', play);
    expect(freeModel(signed, START).card).toMatchObject({ head: { text: 'Your new signing' }, joined: { line: 'On your team. HOOD left. It made you +137 points.' } });
    expect(freeModel(passed, START)).toMatchObject({ open: false, left: 'Opens again next week', card: { symbol: 'NRG', can: 'see', head: { text: "First on Shadow's list" } } });
  });
});

describe('what a screen reader says by itself', () => {
  /** What is new when one set of facts becomes the next, with the player on this tab. */
  const news = (tab, before, after) => { const at = ui(['go', tab]); return spokenModel(after, at, false, spokenModel(before, at, false, null)); };

  it('a question that changes a verdict on the same free agent has it read out again', () => {
    const asked = (question) => weekAs('degen', 'standard', 'power', (act) => act.ask(question)), says = (question) => freeModel(asked(question), ui(['go', 'free'])).card;
    expect(['beat', 'fit'].map((question) => [says(question).symbol, says(question).coach.verdict])).toEqual([['NRG', 'I like it'], ['NRG', 'Sign it']]);
    expect(news('free', asked('beat'), asked('fit')).text).toMatch(/^NRG Energy\. .* Coach: Sign it\./);
  });

  it('another lineup is told where the lineup is, and nowhere else', () => {
    const told = (tab) => news(tab, week('monday'), week('monday', (act) => act.trade('MU', 'ETN'))).text;
    expect([told('lineup'), told('match')]).toEqual(['You changed it. It counts from the bell.', 'Ready for Monday. Seven stocks, seven plans. The bell is at 9:30.']); // there the words from before stay
  });

  it('a game opened after a signing says where the week stands, and not the signing again', () => {
    expect(spokenModel(week('wednesday', (act) => act.sign('NRG', 'HOOD', 'balanced')), START, false, null).text).toMatch(/^Ready for Wednesday\. /);
  });

  it('while they look for a free agent, a stock tapped on another tab still has its words', () => {
    const facts = factsOf({ ...week('monday').state, question: 'safe', looking: true }), tap = ['tap', { symbol: 'GEV', side: 'mine', phase: 'before', how: 'look' }];
    expect(spokenModel(facts, ui(tap), false, spokenModel(facts, START, false, null)).text).toMatch(/^GE Vernova\. Shadow: /);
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

  it('each week of the group shows its own match', () => {
    const facts = week('monday'), { you } = facts.seats, second = [{ a: 0, b: you, aPoints: 612, bPoints: 498 }, { a: 1, b: 3, aPoints: 512, bPoints: 471 }], third = { ...facts, group: { ...facts.group, week: 3, played: [...facts.group.played, ...second] }, matches: () => [{ a: 0, b: 3, aPoints: 0, bPoints: 0 }, { a: 1, b: you, aPoints: 0, bPoints: 0 }] };
    expect(groupModel(facts).road.map((w) => `${w.title}: ${w.text} ${w.foe}`)).toEqual(['Week 1: Won 634\u2013521 Steady Hands', 'Week 2: This week Dip Society', 'Week 3: Next Late Tape', 'Cup: Eight teams ']);
    expect(groupModel(third).road.map((w) => `${w.title}: ${w.text} ${w.foe}`)).toEqual(['Week 1: Won 634\u2013521 Steady Hands', 'Week 2: Lost 498\u2013612 Dip Society', 'Week 3: This week Late Tape', 'Cup: Eight teams ']);
  });

  it('a stock of theirs whose plan is over says so on its page: its price goes on, and they are paid for the move it ended with', () => {
    const facts = week('check', answer('coach')), at = (day, step, symbol) => pageOf({ ...during(facts, step, { day }), rivalLineup: () => [symbol, 'UNH'], sideOf: () => 'rival' }, symbol).page;
    const told = ({ change, status }) => [change.text, status.text, ...status.facts.map((f) => `${f.ink} ${f.text}`)];
    expect(told(at(0, 13, 'GEV'))).toEqual(['5.0%', "Maya's Star", 'up banked at +4.8%', 'ink +141 points for them']);
    expect(told(at(1, 13, 'VST'))).toEqual(['4.3%', "Maya's Star", 'down got out at \u22123.8%', 'ink \u221276 points for them']);
    expect(told(at(1, 13, 'NKE'))).toEqual(['2.1%', "Maya's Star", 'up +2.1%', 'ink +57 points for them']);
  });

  it('a stock that had a bomb and a bust on one day shows both, and its button says both', () => {
    const facts = week('check', answer('coach')), symbol = facts.lineup(0)[0], faceAt = (hi, lo) => faceOf({ ...facts, stockDay: (...asked) => ({ ...facts.stockDay(...asked), hi, lo, end: null }) }, { symbol, place: 0 });
    const said = (hi, lo) => [standsText(faceAt(hi, lo).stands), faceLabel(facts, faceAt(hi, lo), 'your Star').split('%, ')[1]];
    expect([said(1.2, -0.4), said(1.2, -1.1), said(1.6, -2.3)]).toEqual(['BaggerBomb +15', 'BaggerBomb +15, Bust \u221210', 'Double Bagger +30, Meltdown \u221235'].map((text) => [text, text]));
  });

  it('a day past the last bomb, or past the last bust, stays on the fuse', () => {
    expect([onFuse(0), onFuse(1), onFuse(-1)]).toEqual([50, 70, 30]);
    expect([onFuse(2.4), onFuse(-2.4)]).toEqual([98, 2]);
    expect([onFuse(9), onFuse(-9)]).toEqual([98, 2]);
  });
});

describe('a day that goes far past the last bomb or the last bust, on the upright scale', () => {
  const PLOT = 386, px = (y) => (y * PLOT) / 100, facts = week('check'), { day } = facts, symbol = 'CEG', base = facts.closeBefore(symbol, day), { normalDayPct } = facts.stock(symbol), usual = facts.track(symbol);
  const priceAt = (x) => base * (1 + (x * normalDayPct) / 100);
  /** A free agent's page when its day went like this, in normal days and evenly spread over the half hours so far. */
  function dayLike(days) {
    const x = usual.map((_, k) => { const at = (k / (usual.length - 1)) * (days.length - 1), a = Math.min(days.length - 2, Math.floor(at)); return days[a] + (days[a + 1] - days[a]) * (at - a); }), own = (mine, theirs) => (s, ...rest) => (s === symbol ? mine : theirs(s, ...rest)), last = days[days.length - 1];
    const told = { ...facts, track: own(usual.map((t, k) => ({ ...t, price: priceAt(x[k]) })), facts.track), price: own(priceAt(last), facts.price), moveOn: own(last * normalDayPct, facts.moveOn) };
    return { ...bombModel(told, pageModel(told, symbol, ui(['see', symbol]))), last };
  }
  /** Every text on the scale as the letters themselves stand, without the air of their lines: what it says, from and to in px from the top. */
  const texts = ({ levels, bead }) => [
    ...levels.flatMap((l) => [{ text: l.text, from: px(l.y) - 6, to: px(l.y) + 5 }, ...(l.hidden ? [] : [{ text: l.price, from: px(l.y) + 10, to: px(l.y) + 18 }])]),
    { text: bead.price, from: px(bead.spot) + 2, to: px(bead.spot) + 12 }, { text: bead.text, from: px(bead.spot) + 16, to: px(bead.spot) + 24 },
  ].sort((a, b) => a.from - b.from);
  const each = Array.from({ length: 101 }, (_, n) => (n - 50) / 10), FAR = [5, 12.5, 25];

  it.each([
    ['up and up', [0, ...FAR], ...FAR.map((x) => [0, x])], ['down and down', ...FAR.map((x) => [0, -x])], ['back from far above', ...each.map((x) => [0, 5, x])], ['back from far below', ...each.map((x) => [0, -5, x])], ['both, and back', ...each.map((x) => [0, 5, -5, x])], ['a usual day', ...each.filter((x) => Math.abs(x) <= 2).map((x) => [0, x])],
  ])('no two numbers lie on each other, and everything stays in the plot: %s', (_, ...ways) => {
    for (const days of ways) {
      const model = dayLike(days), list = texts(model), said = `after ${days.join(', ')} normal days`;
      list.slice(1).forEach((t, k) => expect(t.from, `${said}: ${list[k].text} over ${t.text}`).toBeGreaterThanOrEqual(list[k].to));
      expect(Math.min(...list.map((t) => t.from)), said).toBeGreaterThanOrEqual(0);
      expect(Math.max(...list.map((t) => t.to)), said).toBeLessThanOrEqual(PLOT + 8); // under the last bust its price may stand beside the line of time
      [model.bead, model.check, ...model.line].forEach(({ y }) => { expect(y, said).toBeGreaterThan(0); expect(y, said).toBeLessThan(100); });
      expect([model.bead.price, model.bead.move], said).toEqual([money(priceAt(model.last)), percent(model.last * normalDayPct)]); // wherever it stands, it says how far the stock really went
    }
  });

  it('within one normal day the price of the moment stays between the first bomb and the first bust', () => {
    for (const x of [...each.filter((v) => Math.abs(v) < 1), 0.97, -0.97]) {
      const { levels, bead } = dayLike([0, x]), [bomb, bust] = [1, -1].map((at) => levels.find((l) => l.at === at).y);
      expect([bead.spot > bomb, bead.spot < bust], `after ${x} normal days`).toEqual([true, true]);
    }
  });

  it('a level keeps its price as long as there is room for it, and the names of two bombs never touch', () => {
    const hidden = (...days) => dayLike(days).levels.filter((l) => l.hidden).map((l) => l.at);
    expect([hidden(0, 0.4), hidden(0, 5), hidden(0, -5)]).toEqual([[], [], []]);
    expect([hidden(0, 1.7), hidden(0, -1.7)]).toEqual([[2], [-1.5]]); // the price of the moment stands there
    expect(hidden(0, 5, -5, 0.3)).toEqual([2, 1.5, 1, -1, -1.5, -2]);
    for (const days of [[0, 5], [0, 25], [0, 5, -5], [0, 25, -25]]) { const { levels } = dayLike(days); expect(px(levels[1].y) - px(levels[0].y)).toBeGreaterThan(22); }
  });
});
