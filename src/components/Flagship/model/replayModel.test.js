// src/components/Flagship/model/replayModel.test.js
//
// "PLAY THE PATTERN" AS A PICTURE: what the player of Ideas is given to draw.
// Every pattern is played here on every chart of the sample week, the ones that
// are on it and the ones that are not, and the player's own files have to be
// able to draw each of them. What a picture says is read off a few by hand.

import { describe, expect, it } from 'vitest';
import { PATTERNS, PATTERN_IDS, checksOf } from '../../../flagship/patterns.js';
import { SLATE } from '../../../flagship/sample/slate.js';
import { USUAL } from '../../../flagship/__fixtures__/weeks.js';
import { besideOf, chartOf, drawnFor, markOf } from '../../CommandCenter/hub/planChartModel';
import { playOf } from '../../CommandCenter/hub/planPlayModel';
import { play, week } from '../__fixtures__/moments.js';
import { chartDay, money } from '../words';
import { nameOfPattern, sawOn, stepsOf } from './patternModel';
import { replayOf } from './replayModel';

/** Friday at 2:00 PM: every morning of the week has a chart. */
const friday = week('wednesday', USUAL.wednesday, play), MORNINGS = [0, 1, 2, 3, 4];
const startOf = (symbol, planDay) => friday.startOn(symbol, planDay);
const pictureOf = (symbol, planDay, pattern, more) => replayOf(friday, { symbol, pattern, planDay, start: startOf(symbol, planDay), ...more });
/** Every pattern on every chart of the week, each with a name to find it by. */
const ALL = SLATE.flatMap(({ symbol }) => MORNINGS.flatMap((planDay) => PATTERN_IDS.map((pattern) => ({ at: `${pattern} on ${symbol}, day ${planDay}`, symbol, planDay, pattern, chart: friday.chartOn(symbol, planDay), picture: pictureOf(symbol, planDay, pattern) }))));
/** The ones that break a rule, by name. */
const wrong = (list, rule) => list.filter((one) => !rule(one)).map((one) => one.at);
const isThere = ({ chart, pattern }) => chart.there.includes(pattern), finite = (list) => list.every(Number.isFinite);
const mean = (days) => days.reduce((sum, d) => sum + d.close, 0) / days.length;

describe('every pattern on every chart of the week', () => {
  it('is a picture, and each of the eight is there on some and not on others', () => {
    expect(ALL).toHaveLength(1600);
    expect(wrong(ALL, ({ picture, pattern }) => picture?.pattern === pattern && picture.name === PATTERNS[pattern].name)).toEqual([]);
    for (const id of PATTERN_IDS) expect([id, [...new Set(ALL.filter(({ pattern }) => pattern === id).map(isThere))].sort()]).toEqual([id, [false, true]]);
  });

  it('plays all its checks and the two prices when it is there, and else up to the check that ended it', () => {
    expect(wrong(ALL, (one) => {
      const { picture, pattern, chart } = one, made = chart.patterns[pattern].checks.length, all = checksOf(pattern).length;
      return picture.steps.length === all + 1 && picture.state === (isThere(one) ? 'found' : 'so_far') && picture.through === (isThere(one) ? all + 1 : made);
    })).toEqual([]);
    // the last step it reaches is the one that holds the prices, or the one that did not hold
    expect(wrong(ALL, (one) => { const { picture } = one, end = picture.steps[picture.through - 1]; return isThere(one) ? end.check === 'levels' && end.holds === true : end.check !== 'levels' && end.holds !== true; })).toEqual([]);
  });

  it('has the sentences of the pattern in their order, each on the day of its check', () => {
    expect(wrong(ALL, ({ picture, pattern, chart }) => {
      const words = stepsOf(chart, pattern), { steps, candles: { days } } = picture;
      return steps.every((s, k) => s.number === k + 1) && words.every((w, k) => steps[k].heading === w.heading && steps[k].line === w.line && steps[k].holds === w.holds && steps[k].day === (w.made ? w.made.day : null))
        && steps.slice(0, picture.through).every((s) => days.some((d) => d.date === s.day)) && steps[steps.length - 1].day === chart.facts.last;
    })).toEqual([]);
  });

  it('shows the last 60 days that have closed, with the averages as they stood on each of them', () => {
    expect(wrong(ALL.filter(({ pattern }) => pattern === 'climb'), ({ picture, chart }) => {
      const { candles: { days }, averages, latest } = picture, from = chart.days.length - 60;
      return days.length === 60 && days.every((d, k) => { const day = chart.days[from + k]; return d.date === day.date && d.open === day.open && d.high === day.high && d.low === day.low && d.close === day.close && d.volume === day.volume; })
        && averages.every(({ sma20, sma50 }, k) => [[sma20, 20], [sma50, 50]].every(([given, size]) => { const upTo = chart.days.slice(0, from + k + 1); return upTo.length < size ? given === null : Math.abs(given - mean(upTo.slice(-size))) < 1e-9; }))
        && latest.close.value === chart.facts.close && latest.close.text === money(chart.facts.close) && latest.sma20.text === money(chart.facts.fast) && latest.sma50.text === money(chart.facts.slow) && picture.until === chartDay(chart.facts.last, chart.facts.last);
    })).toEqual([]);
  });

  it('can be played and drawn by the player of Ideas', () => {
    expect(wrong(ALL, ({ picture }) => {
      const run = playOf(picture), drawn = chartOf(picture, { phone: true, playing: true }), { days } = picture.candles;
      return run.lights.length === picture.through && run.lights.every((l, k) => l.start < run.end && (k === 0 || l.start > run.lights[k - 1].start))
        && drawn.candles.every((c) => finite([c.x, c.high, c.low, c.top, c.tall, c.volume.top])) && finite([drawn.close.y, drawn.floor]) && picture.steps.slice(0, picture.through).every((s) => markOf(drawn, days, s) !== null)
        && (drawn.target === null) === !picture.levels.target && (drawn.stop === null) === !picture.levels.stop;
    })).toEqual([]);
  });

  it('ends on the two prices that a plan on it has that morning', () => {
    const there = ALL.filter(isThere);
    expect(there.length).toBeGreaterThan(200);
    expect(wrong(there, ({ picture, pattern, symbol, planDay }) => {
      const start = startOf(symbol, planDay), { bank, out } = friday.planOf(symbol, { style: PATTERNS[pattern].style, place: 0, start, day: planDay }), { levels: { target, stop }, tiles, steps } = picture, far = (price) => ((Math.abs(price - start) / start) * 100).toFixed(1);
      return target.value === bank && stop.value === out && target.text === money(bank) && stop.text === money(out) && tiles.target === `${far(bank)}% above the start` && tiles.stop === `${far(out)}% below the start`
        && tiles.ratio === `The target is ${((bank - start) / (start - out)).toFixed(1)} times as far as the stop.` && steps[steps.length - 1].line.includes(`${money(bank)}, the target`) && steps[steps.length - 1].line.includes(`${money(out)}, the stop`);
    })).toEqual([]);
    expect(wrong(ALL.filter((one) => !isThere(one)), ({ picture }) => JSON.stringify([picture.levels, picture.tiles, picture.steps.at(-1).line]) === JSON.stringify([{}, null, '']))).toEqual([]);
  });

  it('has the fund of the stock\'s sector on the same 20 days beside it', () => {
    expect(wrong(ALL.filter(({ pattern }) => pattern === 'reclaim'), ({ picture, chart }) => {
      const { fund } = picture, { then, last } = chart.facts, closeOn = (date) => chart.fund.days.find((d) => d.date === date).close;
      return fund.symbol === chart.fund.symbol && fund.moves.from === then.date && fund.moves.to === last && fund.base.date === then.date && fund.base.close === closeOn(then.date) && fund.closes.length === 20 && fund.closes.every((c) => c.close === closeOn(c.date) && c.date > then.date) && fund.closes.at(-1).date === last
        && besideOf(picture) !== null;
    })).toEqual([]);
  });
});

describe('one picture, read by hand', () => {
  it('GEV\'s New High on Monday', () => {
    const { steps, ...picture } = pictureOf('GEV', 0, 'newHigh');
    expect(picture).toMatchObject({ state: 'found', name: 'New High', until: 'Friday', through: 5, levels: { target: { value: 636.28, text: '$636.28' }, stop: { value: 570.69, text: '$570.69' } } });
    expect(picture.tiles).toEqual({ target: '6.4% above the start', stop: '4.6% below the start', ratio: 'The target is 1.4 times as far as the stop.' });
    expect(steps.map((s) => [s.number, s.heading, s.holds])).toEqual([[1, 'It had an old high', true], [2, 'It broke through', true], [3, 'More was traded than usual', true], [4, 'It is still above it', true], [5, 'That sets the two prices', true]]);
    expect(steps[4].line).toBe('A bold plan banks at $636.28, the target, and gets out at $570.69, the stop.');
  });

  it('without a price to start from it stops before the two prices', () => {
    const { state, through, steps, levels, tiles } = pictureOf('GEV', 0, 'newHigh', { start: null });
    expect([state, through, steps.length, steps[4], levels, tiles]).toEqual(['found', 4, 5, { number: 5, check: 'levels', heading: 'That sets the two prices', holds: null, line: '', day: friday.chartOn('GEV', 0).facts.last }, {}, null]);
  });

  it('the prices go by the kind of plan that the pattern belongs to, and by the start they are asked for', () => {
    const prices = (pattern, start) => { const { levels, steps } = pictureOf('GEV', 0, pattern, { start }); return [levels.target.value, levels.stop.value, steps.at(-1).line.split(' ')[1]]; }, [bold, safe] = [prices('newHigh', 598), prices('threeUp', 598)];
    expect([bold[2], safe[2]]).toEqual(['bold', 'safe']);
    expect(safe[0]).toBeLessThan(bold[0]);
    expect(safe[1]).toBeGreaterThan(bold[1]);
    expect(prices('newHigh', 620)[0]).toBeGreaterThan(bold[0]);
  });
});

/** A small world with one chart of straight days: `n` of them, its fund with or without prices. */
function small({ n = 70, fundDays = null, there = true } = {}) {
  const date = (k) => new Date(Date.UTC(2026, 9, 1 + k)).toISOString().slice(0, 10), days = Array.from({ length: n }, (_, k) => ({ date: date(k), open: 100, high: 101, low: 99, close: 100 + k, volume: 10, more: 'left out' }));
  const last = days[n - 1].date, then = days[n - 21], check = { id: 'stockUp', holds: true, day: last, a: 2, b: 1 }, checks = there ? [check, { ...check, id: 'sectorUp', helper: 'XLI' }, { ...check, id: 'spyUp' }] : [{ ...check, holds: false }];
  const chart = { days, facts: { last, then, fast: 159.5, slow: 144.5 }, there: there ? ['threeUp'] : [], patterns: { threeUp: { there, checks } }, fund: fundDays && { symbol: 'XLI', days: fundDays(days) } };
  return { chart, facts: { chartOn: (symbol, day) => (symbol === 'GEV' && day === 2 ? chart : null), stock: () => ({ normalDayPct: 2 }), day: 2, phase: 'before', leans: () => ({ bank: { days: 1 }, out: { days: 0.5 } }), planOf: () => ({ bank: 204, out: 198, works: 1, fails: -1 }) }, ask: { symbol: 'GEV', pattern: 'threeUp', planDay: 2, start: 200 } };
}

describe('a chart that lacks something', () => {
  it('one that nobody can read, or with fewer than 60 days, has no picture', () => {
    const { facts, ask } = small();
    expect(replayOf(facts, { ...ask, planDay: 1 })).toBeNull();
    expect([59, 60].map((n) => { const one = small({ n }); return replayOf(one.facts, one.ask)?.candles.days.length ?? null; })).toEqual([null, 60]);
  });

  it('an average starts with the first day that has enough days before it', () => {
    const { facts, ask } = small({ n: 60 }), { averages } = replayOf(facts, ask), first = (name) => averages.findIndex((a) => a[name] !== null);
    expect([first('sma20'), first('sma50'), averages[19].sma20, averages[49].sma50, averages[59]]).toEqual([19, 49, 109.5, 124.5, { sma20: 149.5, sma50: 134.5 }]); // the closes go from 100 to 159
  });

  it('the newest averages read as the rules have them, to the cent', () => {
    const { facts, ask } = small(); // the rules round theirs, so the chart's own sum could read a cent away from the sentence of a step
    expect(replayOf(facts, ask).latest).toEqual({ close: { value: 169, text: '$169.00' }, sma20: { value: 159.5, text: '$159.50' }, sma50: { value: 144.5, text: '$144.50' } });
  });

  it('a candle is its date, its four prices and what was traded', () => {
    const { facts, ask } = small();
    expect(replayOf(facts, ask).candles.days[0]).toEqual({ date: '2026-10-11', open: 100, high: 101, low: 99, close: 110, volume: 10 });
  });

  it('a fund without prices, or one that lacks the first or the last of the 20 days, is not drawn beside it', () => {
    const fundOf = (fundDays) => { const { facts, ask } = small({ fundDays }); return replayOf(facts, ask).fund; }, closes = (days) => days.map(({ date }, k) => ({ date, close: 50 + k }));
    expect(fundOf(null)).toBeNull();
    expect([fundOf((days) => closes(days).slice(50)), fundOf((days) => closes(days).slice(0, -1))]).toEqual([null, null]);
    expect(fundOf((days) => closes(days).slice(49))).toMatchObject({ symbol: 'XLI', base: { close: 99 }, closes: { length: 20 } }); // 70 days, and the 20 days start from the 50th
    expect(fundOf((days) => [...closes(days), { date: '2026-12-31', close: 500 }]).closes.at(-1)).toEqual({ date: '2026-12-09', close: 119 }); // a day that the stock itself has not seen stays out
  });

  it('one that is not there has no prices, also when the start is known', () => {
    const { facts, ask } = small({ there: false });
    expect(replayOf(facts, ask)).toMatchObject({ state: 'so_far', through: 1, levels: {}, tiles: null });
  });
});

describe('what the player draws for a step', () => {
  /** For each pattern, what each of its steps is called in the player's own file. */
  const DRAWN = {
    pullback: ['regime_stack', 'slow_rising', 'pullback_touch', 'pullback_close', 'notStretched'], reclaim: ['prior_close_at_or_under_average', 'close_above_average', 'ahead_of_sector_fund'], climb: ['regime_stack', 'pullback_close', 'higherLows'], dip: ['brokeFloor', 'closedOverFloor', 'busy'],
    newHigh: ['oldHigh', 'brokeOut', 'busier', 'stillAbove'], bounce: ['fell', 'foundLow', 'turnedUp'], knock: ['highToBeat', 'justUnder', 'higherLows'], threeUp: ['pullback_close', 'ahead_of_sector_fund', 'spyUp'],
  };
  it.each(PATTERN_IDS)('%s', (id) => expect(pictureOf('GEV', 0, id).steps.map((s) => s.check)).toEqual([...DRAWN[id], 'levels']));

  it('is the average that the step is about, the stock beside its fund, or the two prices; a name it does not know gets a ring alone', () => {
    expect(['regime_stack', 'slow_rising', 'pullback_touch', 'pullback_close', 'prior_close_at_or_under_average', 'close_above_average', 'ahead_of_sector_fund', 'levels'].map((check) => Object.keys(drawnFor(check)))).toEqual([['sma20', 'sma50'], ['sma50'], ['sma20'], ['sma20'], ['sma50'], ['sma50'], ['span', 'beside'], ['levels']]);
    for (const check of ['notStretched', 'higherLows', 'brokeFloor', 'closedOverFloor', 'busy', 'oldHigh', 'brokeOut', 'busier', 'stillAbove', 'fell', 'foundLow', 'turnedUp', 'highToBeat', 'justUnder', 'spyUp']) expect(drawnFor(check)).toEqual({});
  });
});

it('the picture of a pattern and the card beside the chart say the same', () => {
  const { chart } = ALL.find((one) => one.symbol === 'GEV' && one.pattern === 'newHigh');
  expect([nameOfPattern('newHigh'), sawOn(chart, 'newHigh').saw]).toEqual(['New High', expect.stringContaining(pictureOf('GEV', 0, 'newHigh').steps[1].line.match(/\((\$[\d.]+)\)/)[1])]);
});
