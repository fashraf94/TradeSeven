// src/components/Flagship/model/realWords.test.js
//
// WHAT THE SCREENS SAY IN A REAL WEEK and never in the sample: a clock that
// waits for prices, pauses and goes from day to day; teams that are the
// computer's; a cup nobody has played in; a first day that starts at its
// opening price. And that the sample says none of it.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEEK, byHand, firstMorning } from '../../../flagship/__fixtures__/real.js';
import { createRealGame } from '../../../flagship/real/realGame.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { weekSessions } from '../../../flagship/week.js';
import { START } from '../uiState';
import { dayName, inAbout, percent, weekName, whose } from '../words';
import { analysisModel } from './analysisModel';
import { levelsModel } from './chartModel';
import { draftModel } from './draftModel';
import { cupModel, groupModel, managerOf } from './groupModel';
import { firstPage } from './loadoutModel';
import { pageModel } from './pageModel';
import { clockHelp, stageModel } from './stageModel';

afterEach(() => { vi.useRealTimers(); });
const clockOf = (facts) => stageModel(facts, true).clock;

describe('words of their own', () => {
  it('name a week by its days, a wait in round minutes, and whose something is', () => {
    expect(['2026-12-14', '2026-12-28', '2026-03-30', '2026-01-05'].map((monday) => weekName(weekSessions(monday)))).toEqual(['Dec 14 to 18', 'Dec 28 to 31', 'Mar 30 to Apr 2', 'Jan 5 to 9']);
    expect([125_000, 100_000, 90_000, 89_000, 60_000, 31_000, 30_000, 2500].map(inAbout)).toEqual(['in about 2 minutes', 'in about 2 minutes', 'in about 2 minutes', 'in about a minute', 'in about a minute', 'in about a minute', 'in a few seconds', 'in a few seconds']);
    expect(['Maya', 'Steady Hands'].map(whose)).toEqual(["Maya's", "Steady Hands'"]);
  });
});

describe('the clock', () => {
  it('waits for the prices, and says for how long', () => {
    const prices = byHand(), game = createRealGame({ week: WEEK, prices }), { act: on } = game, now = () => game.snapshot();
    expect(firstPage(now())).toMatchObject({ enter: { text: 'The draft opens in about 2 minutes', off: true }, opens: 'Change what you like while the real prices come in.' });
    prices.some(40); game.catchUp();
    expect(firstPage(now()).enter).toEqual({ text: 'The draft opens in a few seconds', off: true });
    prices.days(); game.catchUp();
    expect(firstPage(now())).toMatchObject({ enter: { text: 'Enter the draft', off: false } });
    expect(firstPage(now()).opens).toMatch(/^It opens your board with /);
    on.enterDraft(); on.toWeek();
    const waits = clockOf(now());
    expect(waits).toMatchObject({ text: 'Mon 9:10 AM', icon: null, off: true, label: 'Monday can start in about 2 minutes, once the prices are in' });
    // the line under it says so on Match, before any help, and nowhere else
    expect([clockHelp(waits, 'match', true, 'Tap'), clockHelp(waits, 'lineup', false, 'Tap'), clockHelp(waits, 'match', false, 'Tap')]).toEqual([{ text: 'Monday can start in about 2 minutes' }, null, { text: 'Monday can start in about 2 minutes' }]);
    prices.bars(); game.catchUp();
    expect(clockOf(now())).toMatchObject({ icon: 'play', off: false, label: 'Start Monday', wait: '' });
    expect([clockHelp(clockOf(now()), 'match', true, 'Click'), clockHelp(clockOf(now()), 'match', false, 'Click')]).toEqual([{ text: 'Click the clock to play the day', moves: true }, null]);
  });

  it('pauses, goes on, and leads from evening to evening, with a stop on Wednesday morning', () => {
    vi.useFakeTimers();
    const { act: on, now } = firstMorning({ calm: false }), said = [], look = () => { const { icon, label, off, paused } = clockOf(now()); said.push([icon, label, off, paused]); };
    on.play(); vi.advanceTimersByTime(2000); look();
    on.play(); look();
    on.play(); look();
    for (let n = 0; n < 1000 && !now().over; n += 1) { const { phase } = now(); if (phase === 'check') on.answer('coach'); else if (phase !== 'open') { look(); on.play(); } vi.advanceTimersByTime(600); }
    look();
    expect(said).toEqual([
      ['pause', 'Pause Monday', false, false], ['play', 'Go on with Monday', false, true], ['pause', 'Pause Monday', false, false],
      ['play', 'Start Tuesday', false, false], ['play', 'Go to Wednesday', false, false], ['play', 'Start Wednesday', false, false], ['play', 'Start Thursday', false, false], ['play', 'Start Friday', false, false], ['again', 'Play the week again', false, false],
    ]);
  });

  it('of the sample does none of that', () => {
    vi.useFakeTimers();
    const game = createSampleGame({ startAt: 'monday' }), now = () => game.snapshot(), leave = game.subscribe(() => {});
    expect([firstPage(createSampleGame().snapshot()).enter, clockOf(now())]).toMatchObject([{ text: 'Enter the draft', off: false }, { label: 'Start Monday', wait: '' }]);
    game.act.play(); vi.advanceTimersByTime(2000);
    const runs = clockOf(now());
    game.act.play(); // a press while it runs does nothing
    expect([runs, clockOf(now())]).toMatchObject(Array(2).fill({ icon: 'live', label: 'Monday is on', off: true, paused: false }));
    leave();
  });
});

describe('teams of the computer', () => {
  it('are named with their coach, and nobody is made up behind them', () => {
    const { now } = firstMorning(), { rows, road } = groupModel(now());
    expect(rows.map((r) => r.who).sort()).toEqual(['Computer, Capital Preserver', 'Computer, Contrarian', 'Computer, Diversifier', 'You and the Trend Follower']);
    expect(road.slice(1).map((w) => [w.title, w.text])).toEqual([['Week 2', 'Next'], ['Week 3', 'Later'], ['Cup', 'Eight teams']]);
    expect(firstPage(now()).rival).toEqual({ name: 'Steady Hands', who: 'Computer, Capital Preserver', record: '0\u20130' });
    expect([managerOf({ manager: 'Maya', coach: 'contrarian' }), managerOf({ manager: 'House team', coach: 'guardian' }, true)]).toEqual(['Maya and the Contrarian', 'House team']); // as in the sample
  });

  it('pick by themselves in every round of the draft', () => {
    vi.useFakeTimers();
    const prices = byHand(); prices.bars();
    const game = createRealGame({ week: WEEK, prices }), titles = new Set(), leave = game.subscribe(() => {});
    game.act.enterDraft(); game.act.leaveDraftToTeam();
    for (let n = 0; n < 200 && game.snapshot().state.picks.length < 28; n += 1) { titles.add(draftModel(game.snapshot(), START, 8).head.title); vi.advanceTimersByTime(90); }
    expect([...titles].filter((t) => /picking/.test(t)).sort()).toEqual(['Dip Society is picking', 'Late Tape is picking', 'Steady Hands is picking']);
    leave();
  });

  it('have not played in the cup before the first bell, and then it is who leads', () => {
    const { act: on, now } = firstMorning(), before = JSON.stringify(cupModel(now()));
    expect(cupModel(now()).line).toBe('The top two of your group go through.');
    expect(before).toContain('Nobody yet');
    expect(before).not.toContain('"team":"Gap & Go"');
    on.play();
    expect(JSON.stringify(cupModel(now()))).not.toContain('Nobody yet');
  });
});

describe('a first day, which starts at its opening price', () => {
  it('says that the price is not known before the bell, and where the move is counted from after it', () => {
    const { act: on, now } = firstMorning(), symbol = now().lineup(0)[0], page = () => pageModel(now(), symbol, START), plan = () => analysisModel(now(), page()).plan;
    expect([plan().startWord, plan().meta.text]).toEqual(['Starts near', 'Set at the bell']);
    expect(JSON.stringify(levelsModel(now(), page()))).toContain('from about $');
    on.play(); // to Monday's 2:00 PM, or its close
    const { today, change, status } = page(), whole = percent(Math.abs(now().dayMove(symbol))).replace('+', '');
    expect([JSON.stringify(status).includes(`${percent(today.pct)} since the open`), change.text, percent(today.pct).includes(whole)]).toEqual([true, whole, false]); // the one on top counts from the last close
    expect([plan().startWord, JSON.stringify(levelsModel(now(), page())).includes('about')]).toEqual(['Start', false]);
    while (now().day < 1 || now().phase === 'check') if (now().phase === 'check') on.answer('coach'); else on.play();
    expect([dayName(now(), now().day), JSON.stringify(page()).includes('since the open')]).toEqual(['Tuesday', false]);
  });
});
