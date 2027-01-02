// src/components/Flagship/model/answers.test.js
//
// ONE LINE, ONE ANSWER. truths.test.js holds what the screens say against the
// facts in weeks played by dice. This file reads single lines at moments of the
// sample week that anybody can look up in the game: whose points they are, of
// which day, for which place, and who says what. What a line should say is
// worked out here a second time, or stands here in words.

import { describe, expect, it } from 'vitest';
import { PICKS, seatOf } from '../../../flagship/draft.js';
import { factsOf } from '../../../flagship/__fixtures__/sample.js';
import { SLATE } from '../../../flagship/sample/slate.js';
import { USUAL } from '../../../flagship/__fixtures__/weeks.js';
import { answer, during, pageOf, play, ui, week, weekAs } from '../__fixtures__/moments.js';
import { BOMBS, BUSTS, chartWords, likedText, percent, signed, whenNext } from '../words';
import { aboutModel, aboutWhom } from './aboutModel';
import { chartModel } from './chartModel';
import { decidedVoices, decisionOn, tieModel } from './checkModel';
import { draftModel } from './draftModel';
import { draftTalk } from './draftTalkModel';
import { faceOf, underFuse } from './faceModel';
import { freeModel, nightLine } from './freeModel';
import { cupModel, groupLine, groupModel } from './groupModel';
import { huddleLine } from './huddleLine';
import { huddleModel } from './huddleModel';
import { lineupModel } from './lineupModel';
import { coachSheet, directionSheet } from './loadoutModel';
import { matchModel } from './matchModel';
import { noteBeside, notesOn, openNote } from './notesModel';
import { pageModel } from './pageModel';
import { ownPlan } from './planModel';
import { recordModel } from './recordModel';
import { sevenModel } from './sevenModel';
import { sheetModel } from './sheetModel';
import { spokenModel } from './spokenModel';
import { teamLog } from './teamLog';
import { voicesOf } from './voicesModel';

/** A number as a screen writes it, back to a number: '−57' is -57. */
const read = (text) => Number(text.replace('\u2212', '-').replace(/[+,$%]/g, ''));
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** What a place multiplies, and what every bomb up to one pays on top. */
const TIMES = [2, 2, 1.5, 1.5, 1, 1, 1], upTo = (at) => sum(BOMBS.filter((b) => b.at <= at).map((b) => b.points));
const sign = (symbol, drop, style) => (act) => act.sign(symbol, drop, style);

const monday = week('monday'), atTwo = week('check'), evening = week('check', answer('coach')), wednesday = week('wednesday');
/** Monday evening had the player asked for a Balanced plan on GEV: it came Bold, and a Balanced one banks before the close. */
const steadily = (act) => act.setStyle('GEV', 'balanced'), banked = week('monday', steadily, play, answer('coach'));
/** The mockup's week: NRG for HOOD on Wednesday, and at its end 726 to 590. */
const friday = week('wednesday', USUAL.wednesday, play), won = week('wednesday', USUAL.wednesday, play, answer('shadow')), lost = week('wednesday', sign('NRG', 'HOOD', 'bold'), play, answer('coach'));

describe('the week', () => {
  it('ends with the points of the whole week, and counts among the player\'s wins', () => {
    const { title, line } = huddleModel(won, ui());
    expect([title, line.split('. ')[0], huddleLine(won, 'match').text, groupLine(won).text]).toEqual(['You win the week', '726 to 590', 'Two wins. See what each of us added.', 'Two wins. One more to go.']);
    expect(huddleModel(lost, ui()).line).toMatch(/^582 to 590\. /);
    expect(groupLine({ ...won, group: { ...won.group, week: 1 } }).text).toBe('Two wins. Two more to go.');
  });

  it('the table has the wins first, the cup the place, and the group says whether its match is on', () => {
    expect(groupModel(monday).rows.map((r) => `${r.name} ${r.record}`)).toEqual(['Gap & Go 1\u20130', 'Dip Society 1\u20130', 'Late Tape 0\u20131', 'Steady Hands 0\u20131']);
    expect([monday, atTwo, evening, won].map((facts) => groupModel(facts).when)).toEqual(['Opens 9:30 AM', 'Live', 'Day closed', 'Final']);
    const own = (facts) => [cupModel(facts).line.match(/^You are (\w+) /)[1], ...cupModel(facts).matches.flatMap((m) => m.sides).filter((s) => s.you).map((s) => s.where)];
    expect([own(monday), own(wednesday)]).toEqual([['1st', '1st Harbor'], ['2nd', '2nd Harbor']]);
  });
});

describe('tomorrow\'s lineup', () => {
  const at = (facts, ...moves) => ui(['go', 'lineup'], ['showDay', facts.day], ...moves), tap = (symbol, facts) => ['tap', { symbol, side: 'mine', phase: facts.phase, how: 'look' }];

  it('is tomorrow\'s: its title, its Stars, and what the Huddle beside it says about a stock', () => {
    expect([evening.lineup(0).indexOf('ETN'), evening.lineup(1).indexOf('ETN')]).toEqual([5, 3]); // a Support today, a Core tomorrow
    expect([lineupModel(evening, at(evening)).title, lineupModel(evening, ui()).title]).toEqual(["Tuesday's lineup", "Monday's lineup"]);
    for (const [facts, role] of [[evening, 'Core'], [during(evening, 6), 'Support']]) { // also while today still runs, and MU has not cost it its place yet
      const { line, plan } = aboutModel(facts, at(facts, tap('ETN', facts)), { symbol: 'ETN', side: 'mine', how: 'look' }), card = lineupModel(facts, at(facts)).cards.find((c) => c.symbol === 'ETN');
      expect([line, plan.when, plan.win, card.role], facts.phase).toEqual([`Your ${role}. Uptrend holding.`, "Tuesday's plan", card.plan.win, role]);
    }
    const { says } = lineupModel(week('check', answer('coach'), (act) => act.study('AVGO')), at(evening));
    expect([says.shadow.verdict, lineupModel(evening, ui()).says.shadow.verdict]).toEqual(['AVGO is my Star', 'GEV is my Star']);
  });

  it('set ahead it stands in the log under its own day', () => {
    const set = (...moves) => teamLog(week(...moves, (act) => act.trade('MU', 'ETN')), 1)[0];
    expect([set('check', answer('coach')), set('monday')]).toMatchObject([{ text: "You set Tuesday's lineup", you: true }, { text: 'You changed the lineup', you: true }]);
  });

  it('a stock Shadow reads tonight can be a Star from the next day, and a new one a day after it joined', () => {
    const asked = week('monday', (act) => act.study('HOOD'));
    expect(sheetModel(asked, { symbol: 'HOOD', side: 'mine', how: 'denied' }, 0).shadow).toEqual({ verdict: 'Not yet', line: 'I am reading it tonight. From Tuesday it can be a Star.' });
    expect(huddleModel(week('wednesday', sign('NRG', 'HOOD', 'bold')), ui()).shadow).toEqual({ verdict: 'Give me a night', line: 'I read up on it. By Thursday it can be a Star.' });
  });
});

describe('the free agents', () => {
  const asked = (question, ...moves) => week('wednesday', ...moves, (act) => act.ask(question)), free = (facts, ...moves) => freeModel(facts, ui(['go', 'free'], ...moves));

  it('who is moving is told with the days it goes by, and in the color of its way', () => {
    const facts = asked('move'), { rows } = free(facts), ran = (symbol) => facts.moveOn(symbol, 0) + facts.moveOn(symbol, 1);
    expect(rows.length).toBeGreaterThan(8);
    rows.forEach(({ symbol, read: text, ink }) => expect([text, ink], symbol).toEqual([`${percent(ran(symbol))} Mon and Tue`, ran(symbol) > 0 ? 'up' : 'down']));
    expect(new Set(rows.map((r) => r.ink))).toEqual(new Set(['up', 'down']));
    const evenings = free(week('check', answer('coach'), (act) => act.ask('move'))).rows; // after the first day there is only that one
    evenings.forEach((r) => expect(r.read, r.symbol).toMatch(/% on Monday$/));
  });

  it('a row says what the stock\'s own page says its plan pays and costs, and ours stands there as it plays', () => {
    for (const question of ['beat', 'fit', 'up', 'safe']) {
      const facts = asked(question), { rows, room } = free(facts), written = rows.filter((r) => r.has && !r.ours);
      expect(written.length, question).toBeGreaterThan(1);
      written.forEach(({ symbol, win, lose }) => { const { plan } = pageModel(facts, symbol, ui(['see', symbol])); expect([win, lose], `${question}, ${symbol}`).toEqual([plan.win, plan.lose]); expect(read(win)).toBeGreaterThan(0); });
      if (question !== 'beat') continue;
      const ours = rows.find((r) => r.ours), card = lineupModel(facts, ui()).cards.find((c) => c.symbol === room.drop);
      expect([ours.symbol, ours.win, ours.lose, card.role]).toEqual(['HOOD', card.plan.win, card.plan.lose, 'Core']);
    }
  });

  it('a night with a stock is over in the morning it was asked for', () => {
    const study = (from) => nightLine(factsOf({ ...wednesday.state, study: { NRG: from } }), 'NRG');
    expect([1, 2, 3, 5].map(study)).toEqual(['Shadow studied it. It can be a Star.', 'Shadow studied it. It can be a Star.', 'Shadow studies it tonight. It can be a Star from Thursday.', 'Shadow studies it tonight. It can be a Star next week.']);
  });

  it('while they look they say what for, and the other way out goes the way the score asks', () => {
    const looks = (question) => free(factsOf({ ...wednesday.state, question, looking: true })).looking.line;
    expect([looks('safe'), looks('up')]).toEqual(['Only calm ones, with a safe plan.', 'Only big movers, with a bold plan.']);
    expect([free(wednesday).oursTitle, free(evening).oursTitle]).toEqual(['Or play one of ours bolder', 'Or play one of ours safer']);
  });

  it('a find has the color of who found it', () => {
    const { shadow, coach } = wednesday.answer(), card = (symbol) => free(wednesday, ['tap', { symbol, side: 'free', phase: 'before', how: 'look' }]).card;
    expect([shadow, coach, card(shadow).tint, card(coach).tint]).toEqual(['NRG', 'SHOP', 'shadow', 'coach']);
  });
});

describe('a stock\'s own page, the plan', () => {
  const askedOn = (facts, symbol, id) => pageOf(facts, symbol).analysis.asks.find((a) => a.id === id), by = { shadow: 'Shadow', coach: 'Coach' }, LABEL = { safe: 'Safe', balanced: 'Balanced', bold: 'Bold' };

  it('what a stock of the rival\'s can do to us counts for the place they play it in', () => {
    monday.rivalLineup(0).forEach((symbol, place) => {
      const { normalDayPct } = monday.stock(symbol), { costs } = pageOf(monday, symbol).analysis.theirs;
      expect(costs.map((c) => c.name)).toEqual(['BaggerBomb', 'Double Bagger', 'TenBagger']);
      // a percent is ten points, a Star's twice that, and the bombs on the way there come on top
      costs.forEach(({ points }, k) => expect(Math.abs(read(points) - (BOMBS[k].at * normalDayPct * 10 * TIMES[place] + upTo(BOMBS[k].at))), `${symbol}: ${points}`).toBeLessThanOrEqual(1));
    });
  });

  it('how we played it this week adds up to what it made for us, each day in the place it had then', () => {
    const moved = [];
    for (const symbol of won.roster(4)) {
      const { question, week: days } = askedOn(won, symbol, 'week'), ours = [0, 1, 2, 3, 4].filter((d) => won.lineup(d).includes(symbol));
      expect(question).toBe('How did we play it this week?');
      expect(sum(ours.map((d) => read(days[d].text))), symbol).toBe(won.made(symbol));
      days.forEach((d, k) => expect(d.text.endsWith('%'), `${symbol} on ${d.name}`).toBe(!ours.includes(k))); // on the other days it only moved
      if (new Set(ours.map((d) => TIMES[won.lineup(d).indexOf(symbol)])).size > 1) moved.push(symbol);
    }
    expect([moved.length > 2, askedOn(won, 'NRG', 'week').week.map((d) => d.text)]).toEqual([true, ['+0.9%', '+2.6%', '+24', '+24', '+239']]);
  });

  it('is the plan of the day it will play next, and says which, here and on the stock\'s sheet', () => {
    const titles = (facts) => [pageOf(facts, 'GEV').analysis.plan.title, sheetModel(facts, { symbol: 'GEV', side: 'mine', how: 'look' }, facts.day).plan.when];
    expect([monday, atTwo, evening, wednesday].map(titles)).toEqual([["Monday's plan", null], ["Monday's plan", null], ["Tuesday's plan", "Tuesday's plan"], ["Wednesday's plan", null]]);
  });

  it('names what it rests on, here and on the stock\'s sheet: that morning\'s pattern of its kind, that there is none, or nothing for a chart nobody has read', () => {
    const on = (facts, symbol) => sheetModel(facts, { symbol, side: 'mine', how: 'look' }, facts.day).plan.rests, both = (facts, symbol) => [on(facts, symbol), pageOf(facts, symbol).analysis.why.pattern?.name ?? null];
    for (const facts of [monday, atTwo, evening, wednesday]) for (const symbol of facts.roster(facts.day)) { const [sheet, page] = both(facts, symbol); expect(sheet, `${symbol} on ${facts.now}`).toBe(page ?? `No ${facts.styleAt(symbol)} pattern today`); }
    expect([monday, evening, wednesday].map((facts) => on(facts, 'VST'))).toEqual(['Pullback and Resume', 'Pullback and Resume', 'Pullback and Resume']);
    expect(on({ ...monday, chartOn: () => null, patternOn: () => null }, 'GEV')).toBe(null);
  });

  it('a stock signed in the evening is ours from the next day, and the one it replaces has nothing left to change', () => {
    const facts = week('check', answer('coach'), sign('NRG', 'HOOD', 'bold')), bell = during(facts, 13);
    expect(pageOf(facts, 'NRG').page.status).toEqual({ text: 'Yours from Tuesday', ink: 'teal', facts: [{ text: 'takes the place of HOOD', ink: null }] });
    const say = (symbol) => { const { canChange, from } = sheetModel(bell, { symbol, side: 'mine', how: 'look' }, 0).plan; return [canChange, from]; }; // with the closing bell Monday's plans are over
    expect([say('GEV'), say('HOOD')]).toEqual([[true, 'Today is done. This counts from Tuesday.'], [false, null]]);
  });

  it('before the bell it says what the place multiplies', () => {
    const says = [0, 2, 6].map((place) => pageOf(monday, monday.lineup(0)[place]).page.status.facts.map((f) => f.text));
    expect(says).toEqual([['your Star', 'points count twice'], ['your Core', 'points count 1.5 times'], ['your Support', 'points count once']]);
  });

  it('Shadow says why a stock moves once it has read up on it, and counts last night among its nights', () => {
    const asked = (act) => act.study('HOOD'), shadow = (...moves) => { const { words, from, watching } = pageOf(week('check', answer('coach'), ...moves), 'HOOD').analysis.shadow; return [words, from, watching]; }, { fact, drives, watch } = monday.stock('HOOD');
    expect([shadow(), shadow(asked), shadow(asked, play)]).toEqual([[fact, 'not studied yet', null], [fact, 'reading it tonight', null], [drives, '1 night of study', watch]]);
    expect(pageOf(monday, 'GEV').analysis.shadow.from).toBe('3 nights of study');
  });

  it('the coach\'s checks are counted by those that say yes', () => {
    for (const symbol of ['GEV', 'CEG', 'ANET', 'AMD']) { const { side, checks } = askedOn(wednesday, symbol, 'check'); expect(side, symbol).toBe(`${wednesday.coachChecks(symbol).filter((c) => c.ok).length} of ${checks.length}`); }
    expect(['GEV', 'CEG', 'ANET', 'AMD'].map((symbol) => askedOn(wednesday, symbol, 'check').side)).toEqual(['3 of 3', '1 of 3', '2 of 3', '0 of 3']);
  });

  it('a plan that ends with the next price shows that end\'s points, and only those', () => {
    const now = during(evening, 12, { styles: { MU: [{ day: 0, step: 12, style: 'safe' }] } }), { ends } = pageOf(now, 'MU').analysis.plan; // it stands under its own way out
    expect(ends).toEqual({ lose: { points: '\u221230', line: 'ends now', off: false }, win: { points: '\u2013', line: 'can no longer come', off: true } });
  });

  it('a plan raised to the close that got out on the way shows no points for the close', () => {
    const { state, checkOf } = atTwo, calls = { 0: { symbol: 'MU', how: 'raise', at: checkOf(0), by: 'you', reached: false, raiseTo: null, with: 'shadow' } };
    const over = factsOf({ ...state, phase: 'open', step: 13, calls, styles: { MU: [{ day: 0, step: 0, style: 'safe' }] } }), { end, points } = over.stockDay('MU', 0, 13, 3), { ends } = pageOf(over, 'MU').analysis.plan;
    expect(end.why).toBe('out');
    expect(ends).toMatchObject({ lose: { points: signed(points), off: false }, win: { points: '\u2013', line: 'to the close', off: true } });
  });

  it('a plan that waits says on which side of its price it starts, in every sentence about it', () => {
    for (const [team, symbol, price, side] of [[['momentum_chaser', 'standard', 'power'], 'AMD', '$220.45', 'above'], [['contrarian', 'measured', 'power'], 'NRG', '$146.70', 'below']]) {
      const facts = weekAs(...team, (act) => act.writePlan(symbol)), { page, analysis, bombs } = pageOf(facts, symbol);
      expect(facts.price(symbol) < read(price), symbol).toBe(side === 'above');
      expect([page.wait.above, analysis.plan.startWord, analysis.coach.words.split(' first')[0]]).toEqual([side === 'above', `Starts ${side}`, `It has to close ${side} ${price}`]);
      // nothing is drawn on a day the plan does not play, and the story says what it waits for
      expect([bombs.plan, bombs.story]).toEqual([null, expect.stringMatching(new RegExp(`Its plan starts ${side} \\${price}\\.$`))]);
    }
  });

  it('each vote is the one of whose name stands before it, and the coach writes the trade of the plan that counts', () => {
    let split = 0;
    for (const symbol of wednesday.lineup(2)) {
      const { shadow, coach } = wednesday.stylesOf(symbol), { say } = pageOf(wednesday, symbol).analysis;
      expect(say.hint, symbol).toBe(shadow === coach ? `Both say ${LABEL[shadow]}` : `${by.shadow} says ${LABEL[shadow]}, ${by.coach} says ${LABEL[coach]}`);
      if (shadow !== coach) split += 1;
    }
    expect(split).toBeGreaterThan(1);
    const trade = (style) => pageOf(week('monday', (act) => act.setStyle('GEV', style)), 'GEV').analysis.coach.words.replace('Climbing for weeks. My kind of stock. ', '');
    expect(['safe', 'balanced', 'bold'].map(trade)).toEqual(['I bank at the BaggerBomb, and I leave early if SPY or its sector turns.', 'I bank at the Double Bagger and get out before a Bust.', 'I go for the TenBagger and get out just under the old high.']);
  });

  it('points that still change stand there as now, and after the last price as at the close', () => {
    const now = (facts) => pageOf(facts, 'RCL').analysis.plan.now.text;
    expect([now(atTwo), now(during(evening, 13))]).toEqual(['+18 now', '+28 at the close']);
  });

  it('right after the player\'s word on a plan nobody asks for another one', () => {
    const { analysis: { coach, say } } = pageOf(during(evening, 10), 'GEV');
    expect([coach.verdict, say.hint, say.cards.filter((c) => c.shadow || c.coach)]).toEqual(['Plan stays on', '', []]);
  });

  it('a stock the player follows in Ideas is marked as followed, and so is a plan they carried on', () => {
    const on = (symbol, ...moves) => { const { on: marked, text } = pageOf(week('wednesday', ...moves), symbol).analysis.idea; return [marked, text]; };
    expect([on('GEV'), on('HOOD'), on('HOOD', (act) => act.carry('HOOD'))]).toEqual([[true, 'You follow GEV in Ideas too'], [false, 'Carry this plan on in Ideas'], [true, 'It goes on in Ideas after Friday']]);
  });
});

describe('the bombs', () => {
  const lastOf = (path) => path.split('L').at(-1).replace('M', '').split(' ').map(Number), tagsOf = ({ levels }) => Object.fromEntries(levels.filter((l) => l.tag).map((l) => [l.name, [l.tag, l.good]]));

  it('the way to the next bomb and to the next bust is counted from where the stock is now', () => {
    for (const step of [3, 9, 12]) for (const symbol of ['GEV', 'MU', 'VST']) {
      const { toGo, levels, bead, start } = pageOf(during(evening, step), symbol).bombs, [up, down] = levels.filter((l) => l.next), now = read(bead.price);
      const away = (level) => (Math.abs(read(level.price) - now) / read(start)) * 100;
      for (const [text, level] of [[toGo.up, up], [toGo.down, down]]) { expect(Math.abs(parseFloat(text) - away(level)), `${symbol} ${step}: ${text}`).toBeLessThan(0.06); expect(text).toContain(level.text); }
    }
  });

  it('once a plan has ended, the stock stands where it ended, and the rest of its day is only drawn faintly', () => {
    const { bombs } = pageOf(banked, 'GEV'), [left, y] = lastOf(bombs.played);
    expect([bombs.title, bombs.bead.price, bombs.bead.text, bombs.plan.bank.text]).toEqual(['Monday \u00b7 30-minute closes', '$626.71', 'Banked', 'Plan banked +141']);
    expect(y).toBeCloseTo(bombs.plan.bank.y, 1); // the line stops at the plan's own price
    expect([left < 100, lastOf(bombs.after)[0]]).toEqual([true, 100]);
    expect(bombs.line.at(-1).price).toBeGreaterThan(read(bombs.bead.price)); // it went on climbing without us
  });

  it('a bomb is got and a bust is hit, and only what is good for us stands there as good', () => {
    expect([evening, banked].map((facts) => tagsOf(pageOf(facts, 'GEV').bombs))).toEqual(['got it', 'the plan banked here'].map((last) => ({ 'Double Bagger': [last, true], BaggerBomb: ['got it', true] })));
    const low = { ...atTwo, stockDay: (...o) => ({ ...atTwo.stockDay(...o), lo: -1 }) }; // the same day, had it been a Bust down before
    expect(tagsOf(pageOf(low, 'GEV').bombs)).toMatchObject({ BaggerBomb: ['next', false], Bust: ['hit', false], Crash: ['next', false] });
  });

  it('the list has the price the plan gets out at, and what that is from the start', () => {
    const { list, bombs } = pageOf(monday, 'GEV'), out = list.find((row) => row.kind === 'out');
    expect([out.price, out.move, out.points, bombs.start]).toEqual(['$570.69', '\u22124.6%', '\u2212101', '$598.00']);
  });

  it('says from which day a plan counts, and which of its prices it has passed already', () => {
    const story = (facts, symbol) => pageOf(facts, symbol).bombs.story, safe = (symbol, step) => story(during(evening, step, { styles: { [symbol]: [{ day: 0, step, style: 'safe' }] } }), symbol);
    expect(story(week('check', answer('coach'), sign('NRG', 'HOOD', 'bold')), 'NRG')).toBe('A normal day for NRG is 3.6%. Its plan starts on Tuesday.');
    expect([safe('GEV', 12), safe('MU', 12)]).toEqual(['It has passed $617.14 already, so the plan banks +107 right away.', 'It has fallen past $233.50 already, so the plan gets out at \u221230 right away.']);
  });
});

describe('the chart', () => {
  it('a plan pays the way from its start to its bank price, and risks the one to its way out', () => {
    for (const symbol of monday.lineup(0)) {
      const { analysis: { plan }, levels: { levels } } = pageOf(monday, symbol), [start, bank, out] = [read(levels.from.replace('from ', '')), read(levels.bank), read(levels.out)], part = (size) => `${size.toFixed(2)} \u00b7 ${((size / start) * 100).toFixed(1)}%`;
      expect([levels.bank, levels.out]).toEqual([plan.bank, plan.out]);
      expect([levels.reward, levels.risk, levels.ratio], symbol).toEqual([`$${part(bank - start)}`, `$${part(start - out)}`, ((bank - start) / (start - out)).toFixed(1)]);
    }
    expect(pageOf(monday, 'GEV').levels.levels).toMatchObject({ reward: '$38.28 \u00b7 6.4%', risk: '$27.31 \u00b7 4.6%' });
  });

  it('the average is the one of the newest twenty closes, and the low the one of the last twelve days before the week', () => {
    for (const symbol of ['GEV', 'MU', 'NRG']) {
      const days = wednesday.candles(symbol), before = days.filter((c) => c.day === undefined), { average, levels, marks } = chartModel(wednesday, pageModel(wednesday, symbol, ui(['see', symbol])), '1D');
      const newest = average.sma20.reduce((a, b) => (a.date > b.date ? a : b));
      expect(newest.date, symbol).toBe(days.at(-1).date);
      expect(newest.value, symbol).toBeCloseTo(sum(days.slice(-20).map((c) => c.close)) / 20, 1);
      expect([levels.support[0].price, levels.resistance[0].price], symbol).toEqual([Math.min(...before.slice(-12).map((c) => c.low)), Math.max(...before.map((c) => c.high))]);
      expect(marks.plan.words).toEqual({ stop: 'Get out', target: 'Bank' });
      expect(marks.plan.stop < marks.plan.close && marks.plan.close < marks.plan.target).toBe(true);
    }
  });

  it('a stock nobody has written a plan for has no prices yet, also on the board', () => {
    const board = week('draft'), none = SLATE.map((x) => x.symbol).find((symbol) => !board.hasPlan(symbol));
    for (const [facts, symbol] of [[board, none], [wednesday, 'DECK']]) expect(pageOf(facts, symbol).levels, symbol).toMatchObject({ levels: null, note: 'no plan yet', empty: { title: 'No plan, so no prices yet' } });
    expect(pageOf(wednesday, 'TSLA').levels).toMatchObject({ levels: null, note: 'not ours' });
  });
});

describe('the day while it runs', () => {
  it('a stock that is down says how far it is from its next bust', () => {
    const facts = during(evening, 9), face = faceOf(facts, { symbol: 'MU', place: facts.lineup(0).indexOf('MU') }), { normalDayPct } = facts.stock('MU');
    expect(face.pct).toBeLessThan(0);
    expect(underFuse(facts, face)).toEqual({ is: 'near', text: `${(normalDayPct + face.pct).toFixed(1)}% to Bust` });
  });

  it('the coach says in percent of the price how far the nearest bomb is', () => {
    const said = [];
    for (let step = 1; step < 13; step += 1) {
      const facts = during(evening, step), { text } = huddleLine(facts, 'match'), [, symbol, far, name] = text.match(/^([A-Z]+) is ([\d.]+)% from a (.+)\.$/) || [];
      if (!symbol) continue;
      said.push(symbol);
      const { pct } = facts.stockDay(symbol, 0, step, facts.lineup(0).indexOf(symbol));
      expect(Number(far), `${step}: ${text}`).toBeCloseTo(BOMBS.find((b) => b.name === name).at * facts.stock(symbol).normalDayPct - pct, 1);
    }
    expect(said.length).toBeGreaterThan(6);
  });

  it('it names the stock with the most bombs, not the one with the fewest', () => {
    const two = { GEV: 2, VST: 1 }, open = { ...during(evening, 6), stockDay: (symbol, ...o) => { const day = evening.stockDay(symbol, ...o); return { ...day, end: null, x: 0, now: { ...day.now, x: 0 }, hi: two[symbol] ?? 0 }; } };
    expect(huddleLine(open, 'match').text).toBe('GEV has its TenBagger. Holding.');
  });

  it('what each answer pays at 2:00 PM is what the plan itself says, also after a Bust', () => {
    const low = { ...atTwo, stockDay: (...o) => ({ ...atTwo.stockDay(...o), lo: -1 }) };
    for (const [facts, pays] of [[atTwo, '+223'], [low, '+213']]) {
      const { shadow, coach } = tieModel(facts), { plan } = sheetModel(facts, { symbol: 'GEV', side: 'mine', how: 'look' }, 0);
      expect([shadow, coach].find((side) => side.how === 'keep').worth).toBe(`${pays} at $636.28`);
      expect(plan.win).toBe(pays);
    }
  });

  it('an order to bank a stock that is down takes no loss: its plan went on, whatever came of it later', () => {
    const calls = { 0: { symbol: 'MU', how: 'bank', at: evening.checkOf(0), by: 'order', reached: false, raiseTo: null, with: null } };
    const facts = during(evening, 13, { calls, styles: { MU: [{ day: 0, step: 0, style: 'safe' }] } });
    expect([facts.stockDay('MU', 0, 13, 3).end.why, decisionOn(facts, 0)]).toEqual(['out', 'keep']);
  });
});

describe('the draft', () => {
  const board = week('draft'), all = monday.state.picks, YOU = monday.seats.you;
  /** The draft with so many picks made, while somebody else is on the clock. */
  const after = (picks, draft) => factsOf({ ...board.state, picks: all.slice(0, picks), draft: { ...board.state.draft, running: true, ...draft } });
  const rowOf = (facts, symbol) => draftModel(facts, ui(['openRow', symbol])).rows.find((row) => row.symbol === symbol);

  it('compares the stocks by what each would make as a Star', () => {
    expect([rowOf(board, 'GEV').plan.win, rowOf(board, 'GEV').plan.lose]).toEqual([pageOf(monday, 'GEV').analysis.plan.win, '\u2212101']);
  });

  it('at every pick it says the round, whose turn it is and how long until yours', () => {
    for (let pick = 0; pick < PICKS; pick += 1) {
      const { count, head: { title, line } } = draftModel(after(pick), ui()), round = Math.floor(pick / 4) + 1, hand = (r) => r % 2 === 1, next = all.findIndex((_, p) => p > pick && seatOf(p) === YOU), at = `pick ${pick}`;
      expect(count, at).toBe(`Round ${round} of 7`);
      if (seatOf(pick) === YOU) { expect(title, at).toBe(hand(round) ? 'Your pick' : "Your team's pick"); continue; } // you pick in the first round, your team in the second, and so on
      const who = { 0: 'Maya', 1: 'Dev' }[seatOf(pick)], yours = hand(Math.floor(next / 4) + 1), away = next - pick;
      expect(title, at).toBe(who ? `${who}${hand(round) ? '' : "'s team"} is picking` : 'The house team is picking');
      expect(line, at).toBe(next < 0 ? 'Your seven are in. One more pick to go.' : away === 1 ? `${yours ? 'You are' : 'Your team is'} up next.` : `${away} picks until ${yours ? 'you' : 'your team'}.`);
    }
  });

  it('says whether the two want the same stock or split', () => {
    const line = (by) => draftModel(after(5, { talk: { symbol: 'VST', by, said: 'who' } }), ui()).head.line;
    expect(['both', 'shadow', 'coach'].map(line)).toEqual(['They want the same stock.', 'They split, so they take turns.', 'They split, so they take turns.']);
  });

  it('an open row has each agent\'s own words, and whom the team would want then, each of them once', () => {
    for (const { symbol } of SLATE) {
      const row = rowOf(board, symbol);
      if (!row) continue;
      expect([row.shadow.startsWith(board.stock(symbol).fact), row.coach], symbol).toEqual([true, board.coachLine(symbol)]);
    }
    expect(['GEV', 'RCL'].map((symbol) => rowOf(board, symbol).after)).toEqual(['Then your team would want MU or RCL.', 'Then your team would want GEV.']);
  });

  it('nobody says what would come after a stock that is gone', () => {
    const talk = (...move) => { const { line, after: then, actions } = draftTalk(board, ui(move)); return [line, then, actions]; };
    expect([talk('openRow', 'TSLA'), talk('see', 'NVDA')]).toEqual([['Maya took it.', '', []], ['Dev took it.', '', []]]);
  });

  it('whose first choice a stock is, for each of the two', () => {
    const first = (who) => { const row = pageOf(board, board.draftBoard()[who][0]).analysis; return [row.shadow.verdict, row.coach.verdict]; };
    const [shadow, coach] = [board.draftBoard().shadow[0], board.draftBoard().coach[0]];
    expect(shadow).not.toBe(coach);
    expect([first('shadow')[0], first('coach')[1]]).toEqual(['My pick', 'My pick']);
    expect([first('coach')[0], first('shadow')[1]]).not.toContain('My pick');
  });
});

describe('the loadout\'s sheets', () => {
  const edit = (change) => ({ what: 'coach', when: 'now', loadout: { ...monday.loadout, ...change } }), names = (sheet) => sheet.board.map((b) => b.symbol);

  it('show the board of what is on the sheet, not of what the player has on', () => {
    const now = names(coachSheet(monday, edit())), cautious = coachSheet(monday, edit({ coach: 'guardian' })), shopping = directionSheet(monday, edit({ direction: 'shop' }));
    expect([now, names(cautious), cautious.opens, names(shopping)]).toEqual([['GEV', 'MU', 'VST'], ['CAT', 'ETN', 'GEV'], 'CAT, ETN and GEV', ['COST', 'RCL', 'AMZN']]);
  });
});

describe('the Huddle', () => {
  const says = (facts, question) => { const { shadow, coach } = huddleModel(facts, { ...ui(), question }); return [shadow, coach].map(({ verdict, line }) => `${verdict}. ${line}`); };
  const on = (facts, more) => factsOf({ ...facts.state, ...more }), closed = (facts, day) => on(facts, { day, phase: 'after', step: 13 });

  it('is about one thing at a time: a tie before anything else, then somebody to sign or to study, else the day itself', () => {
    const sign = (act) => act.sign('NRG', 'HOOD', 'balanced'), kept = week('check', answer('coach')), is = (facts) => { const { moment, title } = huddleModel(facts, ui()); return [moment, title]; };
    expect([
      week('monday'), during(week('monday'), 5), week('check'), during(kept, 11), kept, week('wednesday'), week('wednesday', (act) => act.passOnSigning()), week('wednesday', sign), week('wednesday', sign, (act) => act.study('NRG')), week('wednesday', play, answer('shadow')),
    ].map(is)).toEqual([
      ['before', 'Ready for Monday'], ['quiet', 'Nothing needs you'], ['tie', 'They split on GEV'], ['called', 'You and Coach: keep the plan'], ['after', 'Monday is yours'],
      ['sign', 'We trail by 76'], ['before', 'Ready for Wednesday'], ['study', 'One night with NRG'], ['before', 'Ready for Wednesday'], ['over', 'Maya takes the week'],
    ]);
  });

  it('each agent names its own Star', () => {
    expect([huddleLine(monday, 'match').text, ...says(monday).map((text) => text.split('.')[0])]).toEqual(['RCL is my Star. The bell is at 9:30 AM.', 'GEV is my Star', 'RCL is my Star']);
  });

  it('a Star\'s day is a good one, a quiet one or one that cost us, as its points say', () => {
    expect([evening, closed(friday, 2), closed(wednesday, 1)].map((facts) => says(facts)[0])).toEqual(['GEV +145. My Star did the work today.', 'GEV +28. My Star was quiet today.', 'GEV \u221214. My Star cost us today.']);
  });

  it('on Friday evening Shadow says what came of the stock it found', () => {
    const signed = (made) => says({ ...won, made: () => made })[0];
    expect([says(won)[0], signed(-12)]).toEqual(['NRG +287. Nobody drafted it. We found it.', 'NRG \u221212. I found it, and it did not work out.']);
  });

  it('a Star carries us if it keeps moving, and one that is down if it turns', () => {
    const facts = during(evening, 6), down = { ...facts, stockDay: (...o) => ({ ...facts.stockDay(...o), pct: -0.8 }) };
    expect([facts, down].map((f) => says(f, 'win')[0])).toEqual(['Yes. GEV carries us if it keeps moving.', 'Yes. GEV carries us if it turns.']);
  });

  it('a newcomer that cost us points is not how we catch up', () => {
    const behind = (made) => ({ ...on(friday, { day: 3, phase: 'open', step: 4 }), lead: -40, behind: true, made: () => made });
    expect([says(behind(30), 'win')[0], says(behind(-5), 'win')[0]]).toEqual([expect.stringContaining('NRG is how we catch up.'), expect.stringContaining('has to carry us now.')]);
  });

  it('of a rival that starts one stock it says what there is to say about one', () => {
    const of = (...symbols) => says({ ...monday, rivalLineup: () => symbols }, 'rival')[0];
    expect([of('TSLA', 'UNH'), of('TSLA', 'COST'), of('TSLA'), of()]).toEqual(['TSLA and UNH. Their two Stars. Both had been falling.', 'TSLA and COST. Their two Stars. Watch them.', 'TSLA. Their Star. Watch it.', 'No Stars yet. I cannot see whom they start.']);
  });

  it('two who agreed say so about what they wanted: to go on, or to end it', () => {
    const agreed = (how, step) => decidedVoices(during(banked, step, { calls: { 0: { symbol: 'GEV', how, at: evening.checkOf(0), by: 'both', with: 'coach', reached: false, raiseTo: null } } }), 'GEV').shadow.line;
    expect([agreed('keep', 11), agreed('keep', 13), agreed('bank', 11)]).toEqual(['We both wanted this.', 'We both wanted to go on.', 'We both wanted this.']);
  });

  it('the clock of a tie counts one minute as one', () => {
    expect([0, 13, 14].map((minutes) => tieModel({ ...atTwo, now: atTwo.now + minutes * 60_000 }).left)).toEqual(['15 minutes left', '2 minutes left', '1 minute left']);
  });

  it('beside the screen it talks about the stock on it, but not about the one they argue about or just decided', () => {
    const decided = during(evening, 11), whom = (facts, symbol) => aboutWhom(facts, ui(['see', symbol]), null)?.symbol ?? null;
    expect([whom(atTwo, 'GEV'), whom(decided, 'GEV'), whom(decided, 'MU')]).toEqual([null, null, 'MU']);
  });

  it('a stock without a price has none yet while the day runs, and did not trade once it is over', () => {
    const none = (step) => { const facts = during(evening, step); return { ...facts, stockDay: (...o) => ({ ...facts.stockDay(...o), status: 'no_data', end: null }) }; };
    expect([9, 13].map((step) => aboutModel(none(step), ui(), { symbol: 'MU', side: 'mine', how: 'look' }).line)).toEqual(['Your Core. No price yet.', 'Your Core. It did not trade today.']);
  });

  it('beside a stock stands a note about that stock, never one about another', () => {
    const note = (symbol) => aboutModel(friday, ui(), { symbol, side: 'mine', how: 'look' }).note;
    expect([note('RCL').label, note('GEV').label, note('ETN')]).toEqual(['Your note, week 1', 'Your call with Coach, Monday', null]);
    expect(noteBeside(friday, 'RCL', true).label).toBe('Your call on GEV, Monday'); // while they split the last choice of the same kind counts, whatever stock it was about
  });

  it('the ring is full at the last bomb, and a rival\'s has the rival\'s color', () => {
    const ring = (symbol, side) => { const { fill, tint } = aboutModel(atTwo, ui(), { symbol, side, how: 'look' }).scene; return [fill, tint]; };
    expect([ring('GEV', 'mine'), ring('MU', 'mine'), ring('TSLA', 'rival')]).toEqual([[0.453125, 'teal'], [0, 'teal'], [0, 'rival']]); // up 2.9%, which is 0.9 of its normal days, and the last bomb is at two
  });

  it('of two nights asked for, the second is the one that is read out', () => {
    const asked = (...symbols) => week('wednesday', ...symbols.map((symbol) => (act) => act.study(symbol))), [one, two] = [asked('SHOP'), asked('SHOP', 'DECK')];
    const was = spokenModel(one, ui(), true, null), next = spokenModel(two, ui(), true, was);
    expect([next.by, next.text]).toEqual(['study', expect.stringContaining(two.stock('DECK').name)]);
  });

  it('all seven together are red when they lost', () => {
    const total = (facts) => sevenModel(facts).totals.map(({ points, way }) => [points, way]);
    expect([total(during(evening, 13)), total(on(wednesday, { day: 1, phase: 'open', step: 13 }))]).toEqual([[['+219', 1]], [['\u221230', -1]]]);
  });

  it('the standing orders name the hour of the checks only while they all have the same one', () => {
    const text = (facts) => sevenModel(facts).orders[0].text, early = { ...monday, checkOf: (day) => { const at = monday.checkOf(day); return day === 4 && at ? at - 3 * 3_600_000 : at; } };
    expect([text(monday), text(early)]).toEqual(['If they want to change a plan at 2:00', 'If they want to change a plan at the check']);
  });
});

describe('the record and the notes', () => {
  const settled = (symbol, how, by = 'you', facts = evening) => factsOf({ ...facts.state, calls: { 0: { symbol, how, at: facts.checkOf(0), by, with: 'coach', reached: false, raiseTo: null } } });

  it('the newest word comes first, and the question is about the newest call', () => {
    const facts = weekAs('contrarian', 'standard', 'shop', play, answer('coach'), play, play, answer('coach'));
    expect(notesOn(facts, 'COST').map((n) => n.label)).toEqual(['Your call with Coach, Friday', 'Your call with Coach, Monday']);
    expect([openNote(facts).label, openNote(won).label]).toEqual(['Your call on COST, Friday', 'Your call on NRG, Friday']);
  });

  it('each answer to "what do we do next time" has the reason that fits how it turned out', () => {
    const asks = (facts, symbol) => notesOn(facts, symbol)[0].ask.map((a) => a.note);
    expect(asks(settled('AVGO', 'bank'), 'AVGO')).toEqual(['It slipped after 2:00. Bank it again.', 'I was too careful. Keep the plan next time.']);
    expect(asks(settled('GEV', 'bank'), 'GEV')).toEqual(['The points were safe. Bank it again.', 'It kept climbing. Keep the plan next time.']);
    expect(asks(settled('MU', 'bank'), 'MU')).toEqual(['It fell further after 2:00. Get out again.', 'I was too careful. Keep the plan next time.']);
    // on a day that closes at one the check is at eleven
    const short = settled('AVGO', 'bank');
    expect(asks({ ...short, checkOf: (day) => short.checkOf(day) - 3 * 3_600_000 }, 'AVGO')[0]).toBe('It slipped after 11:00. Bank it again.');
  });

  it('a signing that has not played yet has no points, not even none', () => {
    const worth = (facts) => { const { worthText, way } = notesOn(facts, 'NRG').find((n) => n.key === 'NRG:signed'); return [worthText, way]; };
    expect([worth(week('check', answer('coach'), sign('NRG', 'HOOD', 'bold'))), worth(won)]).toEqual([['', 0], ['+287', 1]]);
  });

  it('each split stands under its own day', () => {
    expect(recordModel(won).splits.rows.map((r) => `${r.when} ${r.symbol} ${r.worth}`)).toEqual(['Fri NRG +82', 'Mon GEV +87', 'Wk 1 VST +24', 'Wk 1 RCL +37', 'Wk 1 GEV \u221231']);
  });

  it('a call of the player\'s counts once the day has closed, and so says its line until then', () => {
    const line = (facts) => recordModel(facts).parts.find((p) => p.who === 'you').text;
    expect([line(during(evening, 11)), line(during(settled('GEV', 'keep', 'order'), 11)), line(evening)]).toEqual(['Your call on GEV counts at the close', 'Your call on GEV counts at the close', 'You kept the plan on GEV']);
  });

  it('a bar is as long as its points are many, lost ones too', () => {
    const { parts } = recordModel(wednesday), most = Math.max(...parts.map((p) => Math.abs(p.made)));
    expect(parts.some((p) => p.lost)).toBe(true);
    parts.forEach((p) => expect(p.share, p.who).toBeCloseTo((Math.abs(p.made) / most) * 100));
  });

  it('the player has a hand in the end of a plan only when they changed it', () => {
    const log = (facts) => teamLog(facts, 12).filter((l) => /its price|its exit/.test(l.text)).map((l) => [l.text.split(' ')[0], l.you]);
    expect([log(evening), log(banked), log(weekAs('contrarian', 'measured', 'power', play, answer('coach')))]).toEqual([[], [['GEV', true]], [['MU', false]]]); // the last team came with a safe plan on it
    expect(log(during(banked, 13, { styles: { ...banked.state.styles, MU: [{ day: 0, step: 0, style: 'safe' }] } }))).toEqual([['GEV', true], ['MU', true]]);
  });
});

describe('the Record by pattern', () => {
  const by = (facts) => recordModel(facts).patterns, brief = (facts) => by(facts).map((p) => `${p.id} ${p.plans.length} ${p.points}`), one = (facts, key) => by(facts).flatMap((p) => p.plans).find((p) => p.key === key);

  it('has the pattern with the most plans first, of two with as many the one that made more, and the plans without one at the end', () => {
    expect(brief(evening)).toEqual(['newHigh 3 +181', 'pullback 2 +8', 'threeUp 1 +18', 'climb 1 +12']);
    expect(brief(won)).toEqual(['climb 13 +159', 'newHigh 12 +260', 'pullback 6 \u22124', 'threeUp 2 +48', 'none 2 +263']);
    expect(brief({ ...evening, patternOn: (symbol) => ({ MU: 'pullback', ETN: 'climb' }[symbol] ?? null) })).toEqual(['climb 1 +12', 'pullback 1 \u221231', 'none 5 +238']);
    const lone = { ...evening, patternOn: (symbol) => (symbol === 'GEV' ? 'newHigh' : null) };
    expect(by(lone).map((p) => [p.id, p.name, p.style, p.bold, p.plans.length, p.points])).toEqual([['newHigh', 'New High', 'Bold', 2, 1, '+145'], ['none', 'No pattern', '', null, 6, '+74']]);
  });

  it('counts how the plans ended, in the order banked, got out, ran to the close', () => {
    const careful = weekAs('guardian', 'measured', 'shop', play, answer('coach'), play, play, answer('coach'));
    expect(by(careful)[0]).toMatchObject({ id: 'threeUp', name: 'All Three Up', style: 'Safe', bold: 0, line: '9 banked, 2 got out, 18 ran to the close' });
    expect(by(won).find((p) => p.id === 'pullback').line).toBe('1 got out, 5 ran to the close');
    expect([one(careful, '4:SHOP').text, one(careful, '4:ETN').text, one(careful, '1:SHOP').text, one(careful, '1:KO').text, one(careful, '0:KO').text]).toEqual(['Banked at $176.31', 'Got out at $377.13', 'Left when SPY turned', 'Safe. Left when SPY turned', 'Safe. Ran to the close']);
  });

  it('has the newest plan first, each with the morning and the start it can be played again from', () => {
    const { plans } = by(won).find((p) => p.id === 'pullback');
    expect(plans.map((p) => p.key)).toEqual(['2:VST', '1:MU', '1:HOOD', '1:VST', '0:MU', '0:VST']);
    expect(plans[3]).toEqual({ key: '1:VST', symbol: 'VST', name: 'Vistra', when: 'Tue', day: 'Tuesday', planDay: 1, start: won.startOn('VST', 1), pattern: 'pullback', text: 'Got out at $185.59', points: '\u221244', way: -1 });
    expect(one(won, '4:NRG')).toMatchObject({ pattern: null, text: 'Bold. Banked at $188.84', points: '+239', way: 1 });
  });

  it('a plan that still runs is not in it, one that has ended already is', () => {
    expect([by(monday), by(atTwo)]).toEqual([[], []]);
    const over = (step) => by(during(won, step, { day: 1, seen: step })).flatMap((p) => p.plans).filter((p) => p.planDay === 1).map((p) => p.symbol).sort();
    expect([over(4), over(5), over(12), over(13)]).toEqual([[], ['VST'], ['VST'], ['AVGO', 'ETN', 'GEV', 'HOOD', 'MU', 'RCL', 'VST']]); // at the close every one of them is over
  });
});

describe('the words', () => {
  it('a day is tomorrow only when no day without trading lies between', () => {
    const shut = { dateOf: (d) => ['2027-02-01', '2027-02-02', '2027-02-04', '2027-02-05'][d] };
    expect([0, 1, 2, 3].map((d) => whenNext(shut, d))).toEqual(['tomorrow', 'on Thursday', 'tomorrow', '']);
  });

  it('the match has both sides\' points of each day, each rival stock in its own place', () => {
    const { days } = matchModel(wednesday), { rows } = matchModel(atTwo);
    expect(days.slice(0, 2).map((d) => `${d.mine} to ${d.theirs}`)).toEqual(['219 to 92', '\u221230 to 173']);
    rows.forEach(({ place, theirs }) => expect(theirs.points, theirs.symbol).toBe(atTwo.rivalDay(theirs.symbol, 0, 9, place).points));
    expect([sum(rows.map((r) => r.mine.points)), sum(rows.map((r) => r.theirs.points))]).toEqual([124, 59]);
  });

  it('what a chart looks like, in full and short enough for a small card', () => {
    const words = (symbol) => [chartWords(monday, symbol), chartWords(monday, symbol, 'short')];
    expect(['GEV', 'ANET', 'PLTR', 'KO', 'TSLA'].map(words)).toEqual([['Uptrend holding', 'Climbing'], ['Pullback, turning up', 'Turning up'], ['Breaking out', 'Breaking out'], ['Going sideways', 'Sideways'], ['Still falling', 'Falling']]);
    const { cards } = lineupModel(monday, ui()), says = (symbol) => cards.find((c) => c.symbol === symbol).note;
    expect([says('GEV'), says('MU'), says('ETN')]).toEqual(['Uptrend holding', 'Uptrend holding', 'Climbing']); // a Star, a Core and a Support
  });

  it('a screen reader hears who likes a stock, also when both do', () => {
    expect([[1, 1], [1, 0], [0, 1], [0, 0]].map(([shadow, coach]) => likedText({ shadow, coach }))).toEqual([', both like it', ', Shadow likes it', ', Coach likes it', '']);
  });

  it('the coach says why a stock that is not its kind is a Star for it all the same', () => {
    const facts = weekAs('contrarian', 'standard', 'shop');
    expect(pageOf(facts, 'COST').analysis.coach).toMatchObject({ verdict: 'Star for me', words: expect.stringContaining('We have studied it, and a Star needs that.') });
  });

  it('the coach says on which side of its price a stock closed', () => {
    const came = (above) => voicesOf({ ...wednesday, coachMood: () => 0, cameTo: () => ({ day: 1, at: 0, price: 207.39, above }) }, { symbol: 'AMD', side: 'free' }).coach.line;
    expect([came(true), came(false)]).toEqual(['It closed above $207.39, as I asked.', 'It closed below $207.39, as I asked.']);
  });

  it('a stock of somebody else\'s goes against its chart only from half a normal day on', () => {
    const line = (days) => voicesOf({ ...atTwo, dayMove: () => days * atTwo.stock('COST').normalDayPct }, { symbol: 'COST', side: 'taken' }).coach.line;
    expect([line(0.3), line(0), line(-0.3), line(-0.5), line(-1)]).toEqual(['It has been climbing.', 'It has been climbing.', 'It has been climbing.', 'It is down today.', 'It is down today.']);
  });
});

describe('a plan as a picture', () => {
  it('the bead stands where the plan ended, not where the stock went after that', () => {
    const early = week('check', answer('shadow')), { bead, prices: { start, out } } = ownPlan(early, { symbol: 'GEV', place: 0, day: 0, live: early.stockDay('GEV', 0, 13, 0) }), down = ((start - out) / start) * 100;
    // from its way out up to two normal days of 3.2%; it was banked at 2.9%
    expect(bead).toBeCloseTo(((2.9 + down) / (6.4 + down)) * 100, 1);
  });

  it('it is rising above its start only, and its words stay inside the picture', () => {
    const plan = (facts, symbol) => pageOf(facts, symbol).analysis.plan, late = plan(during(evening, 12), 'GEV');
    expect([plan(atTwo, 'GEV').rising, plan(atTwo, 'MU').rising]).toEqual([true, false]);
    expect([late.bead > 80, late.now.at]).toEqual([true, 76]);
  });
});
