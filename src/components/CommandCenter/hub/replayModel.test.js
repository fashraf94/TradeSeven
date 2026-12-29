// src/components/CommandCenter/hub/replayModel.test.js
//
// Monitoring in tabs, the replay — what its three views say and what plays when (replayModel.js), on the server's own answers as an invited
// player is sent them. The sentences are typed out here from the approved pages. The two dates and the distance that the screen works out itself
// are held against the server's own comparison and its own rounding.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { followedDayOf } from './monitorModel';
import {
  allLinesOf, archetypeNameOf, awayOf, bestCloseOf, firstDayOf, isUptrend, levelNameOf, linesAt, marksOf, nextLinesOf, nowLinesOf, playOfReplay, replayFrameAt, replayMomentOf, replayOf, restingFrameOf, thenAndNowOf, thenLinesOf,
  VIEW, viewsOf,
} from './replayModel';

const { worlds: W } = await readWorlds(service, net);
const REPLAYED = Object.keys(W).filter((name) => W[name].replay);
const read = ({ lead, text }) => [lead, text].filter(Boolean).join(' ');
const readAll = (lines) => lines.map(read).join(' | ');
/** The replay of an example, with a part of what was sent changed: for a rule that none of them meets. */
function modelOf(name, change = (r) => r, over = {}) {
  const { panel, replay } = W[name];
  return replayOf({ replay: change(structuredClone(replay)), price: panel.price, pattern: panel.pattern?.now ?? null, followed: followedDayOf(panel), stock: 'Quanta', ...over });
}
const FROM = (model) => Math.max(0, model.follow - 45);

describe('two dates, and how far', () => {
  const DAYS = [{ date: 'd1', close: 10 }, { date: 'd2', close: 12 }, { date: 'd3', close: 9 }, { date: 'd4', close: 12 }];
  it('the first day that fits, and the best close, the first of two', () => {
    expect([firstDayOf(DAYS, (close) => close >= 12), firstDayOf(DAYS, (close) => close < 10), firstDayOf(DAYS, (close) => close > 12), firstDayOf([], () => true)]).toEqual(['d2', 'd3', null, null]);
    expect([bestCloseOf(DAYS), bestCloseOf([])]).toEqual([{ date: 'd2', close: 12 }, null]);
  });
  it('a distance: one decimal, rounded half up; two when one would read 0.0; none at the close itself (the server\'s own rule, held to it for every price in api/_utils/planUpdates/monitoringAnswers.test.js)', () => {
    expect([awayOf(103.65, 100), awayOf(96.35, 100), awayOf(100.05, 100), awayOf(100.04, 100), awayOf(100, 100), awayOf(100.001, 100)]).toEqual(['3.7%', '3.7%', '0.1%', '0.04%', null, null]);
  });
  it.each(REPLAYED)('%s: the server\'s own distances are what the same rule gives', (name) => {
    const { now, hurdles, below, passed } = W[name].replay;
    for (const level of [...hurdles, ...below, ...passed]) expect([level.code, awayOf(level.value, now.close.value) ?? '0.0%']).toEqual([level.code, level.away]);
  });
  it.each(REPLAYED)('%s: tonight alone, the screen\'s comparison and the server\'s lists agree', (name) => {
    const { replay } = W[name];
    const model = modelOf(name);
    const isPassed = (code) => replay.passed.some((level) => level.code === code);
    // reached or broken by tonight's close: the server lists it, and there is a day for it
    if (isPassed('target') && replay.since.days) expect(model.reachedOn).not.toBeNull();
    if (isPassed('stop') && replay.since.days) expect(model.brokenOn).not.toBeNull();
    // and with no day of it, it is not in the server's list
    if (replay.since.days?.length > 1 && model.reachedOn === null) expect(isPassed('target')).toBe(false);
    if (replay.since.days?.length > 1 && model.brokenOn === null) expect(isPassed('stop')).toBe(false);
  });
  it('at the target is reached; at the stop is not broken; and the night of the follow itself never counts', () => {
    const closes = (list) => (r) => { r.since.days = r.since.days.map((day, i) => ({ ...day, close: i === 0 ? 434 : list[i - 1] ?? 440 })); return r; };
    const { target, stop } = W.quiet.replay.now;
    expect([modelOf('quiet', closes([440, target.value])).reachedOn, modelOf('quiet', closes([440, target.value - 0.01])).reachedOn]).toEqual(['2026-12-24', null]);
    expect([modelOf('quiet', closes([stop.value - 0.01])).brokenOn, modelOf('quiet', closes([stop.value])).brokenOn]).toEqual(['2026-12-23', null]);
    const first = (r) => { r.since.days[0].close = 1000; return r; };
    expect([modelOf('quiet', first).reachedOn, modelOf('quiet', first).best.date]).toEqual([null, '2026-12-29']);
  });
});

describe('the marks', () => {
  const N = { close: 10, fast: 9, slow: 8, slowBefore: 7 };
  it('by the pattern\'s code: three for one that rides a trend, one for a first close over its slow average, none for a code we do not know', () => {
    const ids = (code) => marksOf(code, N).map((mark) => mark.id);
    expect(['pullback_resume', 'breakout', 'first_close_above_average', 'something_new', null].map(ids)).toEqual([['aboveFast', 'fastOver', 'rising'], ['aboveFast', 'fastOver', 'rising'], ['aboveSlow'], [], []]);
  });
  it('over is over: the same number is not; a number that is not there is not known', () => {
    const holds = (over) => marksOf('pullback_resume', { ...N, ...over }).map((mark) => mark.holds);
    expect([holds({}), holds({ close: 9 }), holds({ fast: 8, close: 10 }), holds({ slowBefore: 8 }), holds({ fast: null }), holds({ slowBefore: undefined })]).toEqual([[true, true, true], [false, true, true], [true, false, true], [true, true, false], [null, null, true], [true, true, null]]);
  });
  it('an uptrend is all three, and only of a pattern that has three', () => {
    expect([isUptrend(marksOf('pullback_resume', N)), isUptrend(marksOf('pullback_resume', { ...N, slowBefore: null })), isUptrend(marksOf('first_close_above_average', N)), isUptrend([])]).toEqual([true, false, false, false]);
  });
  it('no archetype is named in the file: it tells patterns apart by their codes', () => {
    const code = readFileSync(fileURLToPath(new URL('./replayModel.js', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    expect(code).toContain('pullback_resume');
    expect(code).not.toMatch(/diversifier|trend follower|momentum|contrarian|chaser|value hunter/i);
  });
});

describe('what the replay holds', () => {
  it('the heading is by the first night\'s own title; without that night, the button\'s words', () => {
    expect(['quiet', 'replay_part', 'diversifier', 'replay_not_kept', 'price_split_since'].map((name) => modelOf(name).title)).toEqual(['The Trend Follower\'s pattern', 'The Trend Follower\'s pattern', 'The Diversifier\'s pattern', 'Replay the pattern', 'Replay the pattern']);
    expect([archetypeNameOf('Trend Follower, Pullback and Resume'), archetypeNameOf('Alone'), archetypeNameOf(null), archetypeNameOf('')]).toEqual(['Trend Follower', 'Alone', null, null]);
  });
  it('every label is handed on as it was sent', () => {
    for (const name of REPLAYED) expect(modelOf(name).labels, name).toEqual(W[name].replay.labels);
    expect(modelOf('diversifier').labels).toEqual(['Look only', 'No results shown yet']);
  });
  it('the days are joined once: the follow\'s night, which both stretches hold, stands one time', () => {
    const model = modelOf('quiet');
    expect([model.days.length, new Set(model.days.map((day) => day.date)).size, model.days[model.follow].date, model.days.at(-1).date]).toEqual([65, 65, '2026-12-22', '2026-12-30']);
    expect(model.days.map((day) => day.date)).toEqual(model.days.map((day) => day.date).toSorted());
  });
  it('with nothing kept from that night, the days since stand alone', () => {
    const model = modelOf('replay_not_kept');
    expect([model.hasThen, model.days.map((day) => day.date), model.follow, model.steps, model.averages, viewsOf(model)]).toEqual([false, ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28', '2026-12-29', '2026-12-30'], 0, [], [], [VIEW.NOW, VIEW.NEXT]]);
    expect([modelOf('replay_too_long_ago').days, modelOf('replay_too_long_ago').follow, viewsOf(modelOf('quiet'))]).toEqual([[], -1, [VIEW.THEN, VIEW.NOW, VIEW.NEXT]]);
  });
  it('the mark where the line starts is the follow only on the follow\'s own day', () => {
    expect([modelOf('quiet').start, modelOf('quiet', undefined, { followed: '2026-12-23' }).start, modelOf('quiet', undefined, { followed: null }).start]).toEqual([{ word: 'You followed', day: 'Dec 22' }, { word: 'First close Dec 22', day: null }, { word: 'First close Dec 22', day: null }]);
  });
  it('a pattern that was not whole is played up to the first step that does not hold', () => {
    const model = modelOf('replay_part');
    expect([model.through, model.steps.slice(0, 3).map((step) => step.holds), modelOf('quiet').through, modelOf('diversifier').through]).toEqual([3, [true, true, false], 6, 5]);
  });
});

describe('when the player followed', () => {
  it('the step that is lit, with the server\'s own line; before the first one, what the chart is of', () => {
    const model = modelOf('quiet');
    const { steps } = W.quiet.replay.then.picture;
    expect([-1, 0, 5].map((step) => readAll(thenLinesOf(model, step)))).toEqual(['The Trend Follower\'s pattern, as it looked at the close of Tue Dec 22.', `${steps[0].heading}. ${steps[0].line}`, `${steps[5].heading}. ${steps[5].line}`]);
    // That sentence names the archetype: without a name there is none.
    expect(thenLinesOf({ ...model, name: null }, -1)).toEqual([]);
  });
});

describe('where it is now', () => {
  it.each([
    ['quiet', 'Up 1.7% since you followed. Still in an uptrend, 2.2% under the plan\'s target.'],
    ['weeks', 'Down 0.2% since you followed. It closed under the plan\'s stop on Wed Jan 20.'],
    ['replay_reached', 'Up 5.7% since you followed. It reached the plan\'s target on Mon Dec 28.'],
    ['replay_reached_and_back', 'Up 2.2% since you followed. It reached the plan\'s target on Mon Dec 28.'],
    ['replay_broken', 'Down 7.5% since you followed. It closed under the plan\'s stop on Mon Dec 28.'],
    ['replay_broken_and_back', 'Down 2.1% since you followed. It closed under the plan\'s stop on Thu Dec 24.'],
    ['replay_under', 'Down 2.7% since you followed, and 1.2% above the plan\'s stop. On Thu Dec 24 it was 1.6% from the target.'],
    // no move at all: the stop alone, in the third view's own words
    ['replay_same_close', 'The plan\'s stop, $416.96. 3.9% below the last close. On Tue Dec 29 it was 1.6% from the target.'],
    ['replay_part', 'Up 2.4% since you followed. Still in an uptrend, and still no dip to its 20-day average.'],
    ['replay_part_lost', 'Down 8.6% since you followed. This plan came in without a stop and a target, because its pattern was not whole.'],
    ['replay_not_kept', 'Up 1.7% since you followed. The pattern from that day was not kept, so there is nothing to compare it with.'],
    ['replay_other_rules', 'Up 1.7% since you followed. That day\'s pattern cannot be shown, so there is nothing to compare it with.'],
    ['replay_too_long_ago', 'Up 1.7% since you followed. That day is too far back to draw, so there is nothing to compare it with.'],
    ['replay_not_finished', 'That night\'s pattern is not ready yet.'],
    // the price is not shown over a split, so neither is how it moved
    ['price_split_since', 'The stock split since then, so that day\'s pattern cannot be compared with today\'s prices.'],
    ['replay_split_no_ratio', 'The stock split since then, so that day\'s pattern cannot be compared with today\'s prices.'],
    ['price_split_not_known', 'That day\'s pattern cannot be shown, so there is nothing to compare it with.'],
    // a pattern that rides no trend gets the stop's sentence; its best close was tonight's
    ['diversifier', 'Up 3.6% since you followed, and 9.1% above the plan\'s stop.'],
    ['diversifier_no_target', 'Up 3.6% since you followed, and 9.1% above the plan\'s stop.'],
    ['diversifier_broken', 'Down 6.6% since you followed. It closed under the plan\'s stop on Thu Dec 24.'],
  ])('%s: "%s"', (name, line) => expect(readAll(nowLinesOf(modelOf(name)))).toBe(line));
  const NOT_WHOLE = 'Up 2.4% since you followed. This plan came in without a stop and a target, because its pattern was not whole.';
  it('"Still" is about both nights: with only tonight, or only the first night, in an uptrend it is not said', () => {
    const thenNot = (r) => { r.then.picture.averages.at(-6).sma50 = 1000; return r; };
    const nowNot = (r) => { r.now.sma50_5ago.value = 1000; return r; };
    for (const change of [thenNot, nowNot]) {
      expect(readAll(nowLinesOf(modelOf('replay_part', change)))).toBe(NOT_WHOLE);
      expect(readAll(nowLinesOf(modelOf('quiet', change)))).toBe('Up 1.7% since you followed, and 5.5% above the plan\'s stop. On Tue Dec 29 it was 1.6% from the target.');
    }
  });
  it('"still no dip" is said only when tonight\'s first step that does not hold is that one, of the same pattern', () => {
    const { pattern } = W.replay_part.panel;
    for (const now of [null, { ...pattern.now, step: { ...pattern.now.step, number: 4 } }, { ...pattern.now, step: null }, { ...pattern.now, title: 'Diversifier, card 5' }]) expect(readAll(nowLinesOf(modelOf('replay_part', undefined, { pattern: now }))), JSON.stringify(now)).toBe(NOT_WHOLE);
  });
  it('a stop that was broken is said before a target that was reached', () => {
    const both = (r) => { r.since.days[1].close = 460; r.since.days[2].close = 400; return r; };
    expect(readAll(nowLinesOf(modelOf('quiet', both)))).toBe('Up 1.7% since you followed. It closed under the plan\'s stop on Thu Dec 24.');
  });
  it('a whole pattern that came in without a stop and a target says so without a reason it does not have', () => {
    const none = (r) => { for (const code of ['stop', 'target']) { r.now[code] = { value: null, text: null, why: 'no_levels' }; r.then.picture.levels[code] = { value: null, text: null, why: 'no_levels' }; r.then.picture.tiles[code] = null; } r.hurdles = r.hurdles.filter((l) => l.code !== 'target'); r.below = r.below.filter((l) => l.code !== 'stop'); return r; };
    expect(readAll(nowLinesOf(modelOf('quiet', none)))).toBe('Up 1.7% since you followed. This plan came in without a stop and a target.');
    expect(thenAndNowOf(modelOf('quiet', none)).map((row) => row.id)).toEqual(['price', 'aboveFast', 'fastOver', 'rising']);
  });
  it('without tonight\'s numbers it says that, once', () => {
    const none = (r) => { for (const code of ['close', 'sma20', 'sma50', 'sma50_5ago', 'high20']) r.now[code] = { value: null, text: null, why: 'row_not_kept' }; r.hurdles = []; r.below = []; r.passed = []; return r; };
    const model = modelOf('quiet', none);
    expect([readAll(nowLinesOf(model)), readAll(nextLinesOf(model, model.first))]).toEqual(['Up 1.7% since you followed. Tonight\'s numbers could not be read.', 'Quanta\'s report, expected Fri Feb 19. The one hurdle that is about the idea, not the price. | Tonight\'s numbers could not be read.']);
    // Beside it, the first night's two distances stand all the same: they were known that night.
    expect(thenAndNowOf(model).map((row) => row.now)).toEqual([null, null, null, null, null, null]);
    expect(thenAndNowOf(model).slice(4).map((row) => row.then.text)).toEqual(['3.9% below the close', '3.9% above the close']);
    // over a split they were read, and cannot be compared
    expect(readAll(nextLinesOf(modelOf('price_split_since'), 'report'))).toContain('The stock split since then');
  });
});

describe('then and now, side by side', () => {
  const table = (name, change) => thenAndNowOf(modelOf(name, change)).map((row) => [row.name, row.short, row.then?.text ?? row.then?.holds ?? null, row.now?.text ?? row.now?.holds ?? null]);
  it('a trend\'s three marks, and the two distances: the first night\'s as the server\'s ready text', () => {
    expect(table('quiet')).toEqual([
      ['Price', 'Price', '$434.00', '$441.30'], ['Above its 20-day average', 'Over 20-day', true, true], ['20-day above its 50-day', '20 over 50', true, true], ['50-day rising', '50 rising', true, true],
      ['Down to the stop', null, '3.9% below the close', '5.5%'], ['Up to the target', null, '3.9% above the close', '2.2%'],
    ]);
  });
  it('a level that was passed says so in its place', () => {
    expect([table('replay_reached').at(-1).at(-1), table('replay_broken').at(-2).at(-1), table('replay_broken').at(-1).at(-1)]).toEqual(['Reached', 'Broken', '12.3%']);
  });
  it('the other pattern\'s one mark; nothing about its sector fund, which is not sent for tonight', () => {
    expect(table('diversifier')).toEqual([['Price', 'Price', '$97.30', '$100.80'], ['Above its 50-day average', 'Over 50-day', true, true], ['Down to the stop', null, '5.8% below the close', '9.1%'], ['Up to the target', null, '6.9% above the close', '3.2%']]);
    expect(JSON.stringify(REPLAYED.map((name) => table(name)))).not.toMatch(/fund/i);
  });
  it('a plan without levels has no row for them; a number that is not there tonight says so', () => {
    expect(table('replay_part').map((row) => row[0])).toEqual(['Price', 'Above its 20-day average', '20-day above its 50-day', '50-day rising']);
    const unknown = (r) => { r.now.sma20 = { value: null, text: null, why: 'row_not_kept' }; return r; };
    expect(table('quiet', unknown).slice(1, 4).map((row) => row.at(-1))).toEqual(['Not known tonight', 'Not known tonight', true]);
  });
});

describe('next hurdles', () => {
  const ladder = (name, change) => modelOf(name, change).levels.map((level) => [level.number ?? (level.isPassed ? 'passed' : null), level.code, level.text, read(level.lines[0]), ...level.lines.slice(1).map(read)]);
  const TARGET = 'The plan\'s target, $450.84.';
  const STOP = 'The plan\'s stop, $416.96.';
  const REPORT = [2, 'report', 'Feb 19', 'Quanta\'s report, expected Fri Feb 19. The one hurdle that is about the idea, not the price.'];
  it('the price is above everything but the target', () => {
    expect(ladder('quiet')).toEqual([
      [1, 'target', '$450.84', `${TARGET} 2.2% above the last close.`, 'It came within 1.6% on Tue Dec 29.'],
      [null, 'sma20', '$435.34', 'Its 20-day average, $435.34. 1.4% below.', 'A dip to it that closes back above is what a new pattern needs.'],
      [null, 'stop', '$416.96', `${STOP} 5.5% below the last close.`, 'A close under it breaks the pattern, not the idea.'],
      [null, 'sma50', '$404.59', 'Its 50-day average, $404.59. 8.3% below the last close.'], REPORT,
    ]);
  });
  it('the target was reached: the 20-session high stands beside it, both passed, and the slow average gives way', () => {
    expect(ladder('replay_reached')).toEqual([
      ['passed', 'high20', '$457.30', 'Its 20-session high, $457.30. Passed.', 'It is now 0.3% below the last close.'], ['passed', 'target', '$450.84', `${TARGET} Reached.`, 'It is now 1.8% below the last close.'],
      [null, 'sma20', '$437.80', 'Its 20-day average, $437.80. 4.6% below.', 'A dip to it that closes back above is what a new pattern needs.'], [null, 'stop', '$416.96', `${STOP} 9.1% below the last close.`, 'A close under it breaks the pattern, not the idea.'],
      [1, ...REPORT.slice(1)],
    ]);
  });
  it('the stop was broken: it keeps its place, and the averages above are the first hurdles', () => {
    expect(ladder('replay_broken')).toEqual([
      [3, 'target', '$450.84', `${TARGET} 12.3% above the last close.`, 'It came within 5.0% on Wed Dec 23.'], [2, 'sma20', '$428.74', 'Then: back above its 20-day average, $428.74. 6.8% above.', 'That would be an uptrend again.'],
      ['passed', 'stop', '$416.96', `${STOP} Broken.`, 'It is now 3.9% above the last close.', 'That breaks the pattern, not the idea.'], [1, 'sma50', '$401.94', 'First: back above its 50-day average, $401.94. 0.1% above.'], [4, ...REPORT.slice(1)],
    ]);
  });
  it('the first hurdle is number 1, not the highest', () => {
    expect(['quiet', 'replay_broken', 'weeks', 'replay_reached', 'replay_part_lost', 'price_split_since'].map((name) => modelOf(name).first)).toEqual(['target', 'sma50', 'sma20', 'report', 'sma20', 'report']);
  });
  it('without a target the 20-session high is a hurdle too, said by its own line wherever it stands', () => {
    expect([ladder('replay_part')[0], ladder('replay_part_lost').slice(0, 2)]).toEqual([
      [1, 'high20', '$447.80', 'Its 20-session high, $447.80. 0.1% above the last close.'],
      [[2, 'high20', '$441.59', 'Its 20-session high, $441.59. 10.5% above the last close.'], [1, 'sma20', '$420.81', 'First: back above its 20-day average, $420.81. 5.3% above.', 'That would be an uptrend again.']],
    ]);
  });
  it('with more levels than there is room for, the average that comes first is always drawn; the 20-session high is the one that goes', () => {
    // It ran past its target, then fell under both averages, and it is still over the target.
    const level = (code, value, away) => ({ code, value, text: `$${value.toFixed(2)}`, away });
    const fell = (r) => {
      const lists = { hurdles: [level('sma50', 128.2, '14.5%'), level('sma20', 129.1, '15.3%'), level('high20', 130.4, '16.4%')], below: [level('stop', 96.75, '13.6%')], passed: [level('target', 108.4, '3.2%')] };
      Object.assign(r, lists);
      for (const { code, value, text } of [level('close', 112), level('sma50_5ago', 127.9), ...Object.values(lists).flat()]) r.now[code] = { value, text, why: null };
      return r;
    };
    expect(ladder('replay_reached', fell)).toEqual([
      [2, 'sma20', '$129.10', 'Then: back above its 20-day average, $129.10. 15.3% above.', 'That would be an uptrend again.'], [1, 'sma50', '$128.20', 'First: back above its 50-day average, $128.20. 14.5% above.'],
      ['passed', 'target', '$108.40', 'The plan\'s target, $108.40. Reached.', 'It is now 3.2% below the last close.'], [null, 'stop', '$96.75', 'The plan\'s stop, $96.75. 13.6% below the last close.', 'A close under it breaks the pattern, not the idea.'],
      [3, ...REPORT.slice(1)],
    ]);
  });
  it('back over its fast average is an uptrend again only when the fast one is over the slow one and the slow one rises', () => {
    const line = (change) => ladder('replay_under', change).find((level) => level[1] === 'sma20').slice(3);
    expect(line((r) => { r.now.sma50_5ago.value = 1000; return r; })).toEqual(['First: back above its 20-day average, $433.49. 2.7% above.', 'The 50-day has to rise again too.']);
    expect(line((r) => { r.now.sma50.value = 1000; return r; })).toEqual(['First: back above its 20-day average, $433.49. 2.7% above.']);
    expect(line((r) => { r.now.sma50_5ago.value = null; return r; })).toEqual(['First: back above its 20-day average, $433.49. 2.7% above.']);
  });
  it('of a pattern that rides no trend: no dip and no uptrend is spoken of', () => {
    expect(ladder('diversifier').map((level) => level.slice(1))).toEqual([
      ['target', '$104.00', 'The plan\'s target, $104.00. 3.2% above the last close.'], ['sma50', '$95.06', 'Its 50-day average, $95.06. 5.7% below the last close.'], ['sma20', '$93.19', 'Its 20-day average, $93.19. 7.5% below the last close.'],
      ['stop', '$91.65', 'The plan\'s stop, $91.65. 9.1% below the last close.', 'A close under it breaks the pattern, not the idea.'], ['report', 'Feb 10', 'Quanta\'s report, expected Wed Feb 10. The one hurdle that is about the idea, not the price.'],
    ]);
  });
  it('a distance that reads 0.0% is left out with the words that carry it', () => {
    const none = (r) => { r.hurdles[0].away = '0.0%'; return r; };
    expect(ladder('replay_part', none)[0].slice(3)).toEqual(['Its 20-session high, $447.80.']);
  });
  it('once the target was reached, how near it came is no news', () => {
    expect(ladder('replay_reached_and_back')[0].slice(3)).toEqual([`${TARGET} 1.6% above the last close.`]);
  });
  it.each(REPLAYED)('%s: four levels at most beside the report, the highest first; the numbers go up by one from the nearest', (name) => {
    const { levels } = modelOf(name);
    const priced = levels.filter((level) => level.code !== 'report');
    expect(priced.length).toBeLessThanOrEqual(4);
    expect(priced.map((level) => level.value)).toEqual(priced.map((level) => level.value).toSorted((a, b) => b - a));
    const numbered = levels.filter((level) => level.number !== null).toSorted((a, b) => a.number - b.number);
    expect(numbered.map((level) => level.number)).toEqual(numbered.map((_, i) => i + 1));
    const { close } = W[name].replay.now;
    for (const level of numbered.filter((one) => one.code !== 'report')) expect(level.value).toBeGreaterThan(close.value);
    expect(numbered.filter((one) => one.code !== 'report').map((one) => one.value)).toEqual(numbered.filter((one) => one.code !== 'report').map((one) => one.value).toSorted((a, b) => a - b));
    // with a target ahead, the high is not spoken of
    if (priced.some((level) => level.code === 'target' && !level.isPassed)) expect(priced.map((level) => level.code)).not.toContain('high20');
  });
});

describe('a level\'s name', () => {
  it('in full, and short where a phone\'s chart stands beside it; the target and the stop have one', () => {
    const names = (isShort) => ['target', 'stop', 'high20', 'sma20', 'sma50', 'report'].map((code) => levelNameOf(code, 'Quanta', isShort));
    expect([names(false), names(true)]).toEqual([['Target', 'Stop', '20-session high', '20-day average', '50-day average', 'Quanta\'s report'], ['Target', 'Stop', 'High', '20-day', '50-day', 'Report']]);
  });
});

describe('what plays', () => {
  it.each(REPLAYED)('%s: the days only come on, each stop begins after the one before it, and it ends on the first hurdle', (name) => {
    const model = modelOf(name);
    const play = playOfReplay(model, FROM(model));
    let last = -1;
    for (let t = 0; t <= play.end + 50; t += 50) {
      const frame = replayFrameAt(play, t);
      expect(frame.shown, `${t} ms`).toBeGreaterThanOrEqual(last);
      last = frame.shown;
      if (frame.view === VIEW.THEN) expect(frame.shown).toBeLessThanOrEqual(model.follow + 1);
    }
    expect([last, replayFrameAt(play, play.end)]).toEqual([model.days.length, expect.objectContaining({ view: VIEW.NEXT, level: model.first, ended: true, step: model.through - 1 })]);
    expect(play.stops.map((stop) => stop.start)).toEqual(play.stops.map((stop) => stop.start).toSorted((a, b) => a - b));
    expect(viewsOf(model)).toContain(replayFrameAt(play, 0).view);
  });
  it('a whole pattern: about half a minute; each step, the days since, then what was passed, the hurdles by number, the report', () => {
    const play = playOfReplay(modelOf('replay_broken'), 14);
    expect(play.end).toBeGreaterThan(30_000);
    expect(play.end).toBeLessThan(36_000);
    expect(play.stops.map((stop) => stop.level ?? (stop.view === VIEW.THEN ? stop.step + 1 : stop.view))).toEqual([1, 2, 3, 4, 5, 6, 'now', 'stop', 'sma50', 'sma20', 'target', 'report']);
  });
  it('a part of one stops the first view at the step that does not hold, and lights none after it', () => {
    const play = playOfReplay(modelOf('replay_part'), 14);
    expect(play.stops.filter((stop) => stop.view === VIEW.THEN).map((stop) => stop.step)).toEqual([0, 1, 2]);
    expect(replayFrameAt(play, play.end).step).toBe(2);
  });
  it('without the first night it opens on where it is now', () => {
    const play = playOfReplay(modelOf('replay_not_kept'), 0);
    expect([replayFrameAt(play, 0), play.stops.map((stop) => stop.view)]).toEqual([{ view: VIEW.NOW, shown: 0, step: -1, level: 'high20', lit: -1, ended: false }, [VIEW.NOW, VIEW.NEXT, VIEW.NEXT]]);
  });
  it('a step lights on its own day: the dip\'s day is the last one on the chart then', () => {
    const model = modelOf('quiet');
    const play = playOfReplay(model, 14);
    const dip = model.steps.findIndex((step) => step.check === 'pullback_touch');
    const frame = replayFrameAt(play, play.stops[dip].start);
    expect([frame.step, model.days[frame.shown - 1].date]).toEqual([dip, W.quiet.replay.then.picture.steps[dip].day]);
  });
  it('one press goes one stop: the moment of each is where it is lit, and past the last is the end', () => {
    const play = playOfReplay(modelOf('quiet'), 14);
    expect(play.stops.map((_, at) => replayFrameAt(play, replayMomentOf(play, at)).lit)).toEqual(play.stops.map((_, at) => at));
    expect([replayMomentOf(play, play.stops.length), replayFrameAt(play, play.end).ended, replayFrameAt(play, play.end - 1).ended]).toEqual([play.end, true, false]);
  });
  it('a view a player picks stands as when it is over', () => {
    const model = modelOf('quiet');
    const play = playOfReplay(model, 14);
    expect(restingFrameOf(play, { view: VIEW.THEN })).toMatchObject({ view: VIEW.THEN, shown: 60, step: 5, level: 'target', ended: true });
    expect(restingFrameOf(play, { view: VIEW.THEN, step: 2 })).toMatchObject({ shown: 60, step: 2 });
    expect([restingFrameOf(play, { view: VIEW.NOW }).shown, restingFrameOf(play, { view: VIEW.NEXT, level: 'stop' }).level]).toEqual([65, 'stop']);
    // and a chart with no days at all has none to show
    expect(restingFrameOf(playOfReplay(modelOf('replay_too_long_ago'), 0), { view: VIEW.NOW }).shown).toBe(0);
  });
});

describe('what stands under the chart', () => {
  it.each(REPLAYED)('%s: at each stop of the play and at each thing a player can pick there is a sentence, and it is among all that can be said, which hold the room for it', (name) => {
    const model = modelOf(name);
    const play = playOfReplay(model, FROM(model));
    const all = allLinesOf(model).map(readAll);
    const picks = [...(model.hasThen ? model.steps.map((_, step) => ({ view: VIEW.THEN, step })) : []), ...model.levels.map(({ code }) => ({ view: VIEW.NEXT, level: code })), { view: VIEW.NOW }].map((pick) => restingFrameOf(play, pick));
    for (const at of [...play.stops, ...picks, replayFrameAt(play, 0), replayFrameAt(play, play.end)]) {
      const said = readAll(linesAt(model, at));
      expect(said, JSON.stringify(at)).not.toBe('');
      expect(all, JSON.stringify(at)).toContain(said);
    }
  });
  it('each view says its own', () => {
    const model = modelOf('quiet');
    const [then, now, next] = [{ view: VIEW.THEN, step: 1 }, { view: VIEW.NOW, step: 1, level: 'stop' }, { view: VIEW.NEXT, step: 1, level: 'stop' }].map((at) => linesAt(model, at));
    expect([then, now, next]).toEqual([thenLinesOf(model, 1), nowLinesOf(model), nextLinesOf(model, 'stop')]);
    expect(new Set([then, now, next].map(readAll)).size).toBe(3);
  });
});

describe('every example, every sentence', () => {
  it.each(REPLAYED)('%s: no hole in any text', (name) => {
    const model = modelOf(name);
    const texts = [model.title, model.start.word, ...allLinesOf(model).flat().map(read), ...model.levels.map((level) => level.text), ...(model.hasThen ? thenAndNowOf(model).flatMap((row) => [row.name, row.then?.text ?? 'ok', row.now?.text ?? 'ok']) : [])];
    for (const text of texts) expect(text).not.toMatch(/undefined|null|NaN|\[object|^\s|\s$|\s{2}|\.\.|^$/);
  });
});
