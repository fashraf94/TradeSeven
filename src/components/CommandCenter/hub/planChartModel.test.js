// src/components/CommandCenter/hub/planChartModel.test.js
//
// The plan page, session 1 — THE ONE DRAWING FILE'S THREE BOUNDS (the go of 23 Dec 2026, answer 4), held over every example the server's
// own functions made (__fixtures__/planPageAnswers.json) at both sizes, at rest and in the play
// (since session 2 in the Technical tab too):
//   (a) positions, sizes and colours, never text;  (b) it never decides a fact: `holds` and `day` alone;  (c) is the page's own test
//   (PlanPage.chart.jsdom.test.jsx), which reads every number on the screen.
// And that the drawing is true: a higher price stands higher, everything is on the chart, and no price tag lies over another.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pictures as ANSWERS } from '../__fixtures__/planPageAnswers.json';
import { WIDE, besideOf, chartOf, drawnFor, levelsInOrder, lineOf, markOf, placeOf, tagsOf } from './planChartModel';

const DRAWN = Object.entries(ANSWERS).filter(([, picture]) => picture.candles);
const LOOKS = [{ phone: false, playing: false }, { phone: false, playing: true }, { phone: true, playing: false }, { phone: true, playing: true }, { phone: false, technical: true }, { phone: true, technical: true }];
const TONES = ['pos', 'neg', 'gold', 'ink2'];
/** M and L with numbers, and nothing else. */
const PATH = /^(?:[ML]-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)*$/;

/** Every value in `out` that is not a finite number, null, a yes or no, a path or a colour's name. */
function notDrawing(out, at = '') {
  if (out === null || out === undefined || typeof out === 'boolean') return [];
  if (typeof out === 'number') return Number.isFinite(out) ? [] : [`${at}: ${out}`];
  if (typeof out === 'string') return TONES.includes(out) || PATH.test(out) ? [] : [`${at}: "${out}"`];
  return Object.entries(out).flatMap(([key, value]) => notDrawing(value, `${at}.${key}`));
}
const everythingOf = (picture, look) => {
  const chart = chartOf(picture, look);
  const { days } = picture.candles;
  return { chart, marks: (picture.steps ?? []).map((step) => markOf(chart, days, step)), beside: besideOf(picture), closes: lineOf(chart.closes), sma50: lineOf(chart.sma50, 12), adds: (picture.steps ?? []).map((step) => drawnFor(step.check)) };
};

describe('(a) it returns positions, sizes and colours, and never text', () => {
  it('the examples are there: every drawn state at each size', () => {
    expect(DRAWN.length).toBeGreaterThan(30);
  });
  it.each(DRAWN)('%s', (_, picture) => {
    for (const look of LOOKS) expect(notDrawing(everythingOf(picture, look))).toEqual([]);
  });
  it('the check bites: a price in words, a day or a name is not drawing', () => {
    expect(notDrawing({ stop: '$83.39' })).toEqual(['.stop: "$83.39"']);
    expect(notDrawing({ day: '2026-12-21', name: 'Stop', at: NaN })).toHaveLength(3);
  });
  it('its source writes no number in words: nothing that makes a string of one', () => {
    const code = readFileSync(new URL('./planChartModel.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(code).not.toMatch(/toFixed|toLocale|toString|String\(|Intl|\$\{[^}]*\}%|[$%]['"`]/);
  });
});

describe('the way to the target', () => {
  it('starts at the 20-session high where the target is that high, and is not there where it is another number (a Contrarian\'s)', () => {
    const found = DRAWN.filter(([, { levels }]) => levels?.target?.value != null);
    const seen = {};
    for (const [name, picture] of found) {
      const { days } = picture.candles;
      const { target, high20 } = picture.levels;
      const isTheHigh = picture.pattern !== 'failed_breakdown_reclaim';
      expect([target.value === high20.value, placeOf(days, high20.day) >= 0], name).toEqual([isTheHigh, true]);
      for (const look of LOOKS) {
        const chart = chartOf(picture, look);
        expect(chart.peak, name).toEqual(isTheHigh ? { x: chart.candles[placeOf(days, high20.day)].x, y: chart.target } : null);
      }
      seen[picture.pattern] = (seen[picture.pattern] ?? 0) + 1;
    }
    expect(Object.keys(seen).sort()).toEqual(['failed_breakdown_reclaim', 'first_close_above_average', 'pullback_resume']);
  });
});

describe('(b) it never decides a fact', () => {
  const picture = ANSWERS.naturalPullback;
  const { days } = picture.candles;
  const chart = chartOf(picture, { playing: true });
  const dip = picture.steps[2];
  const upside = { ...picture, candles: { ...picture.candles, days: days.map((day) => ({ ...day, open: day.close, close: day.open })) }, averages: picture.averages.map((day) => ({ ...day, sma20: day.sma50, sma50: day.sma20 })) };

  it('whether a step holds is `holds` alone: turn it, and the mark turns; turn the prices, and it does not', () => {
    const tone = (step, on = chart) => { const mark = markOf(on, days, step); return [mark.tone, mark.full]; };
    expect(tone(dip)).toEqual(['gold', true]);
    expect(tone({ ...dip, holds: false })).toEqual(['neg', false]);
    expect(tone({ ...dip, holds: null })).toEqual(['ink2', false]);
    expect(tone(dip, chartOf(upside, { playing: true }))).toEqual(['gold', true]);
    // Only a true is a yes.
    for (const other of [undefined, 1, 'true']) expect(tone({ ...dip, holds: other })).toEqual(['ink2', false]);
  });
  it('the day a step marks is `day` alone, and a step without one marks none', () => {
    expect(markOf(chart, days, dip).at).toBe(placeOf(days, '2026-12-18'));
    expect(markOf(chart, days, { ...dip, day: days[7].date }).at).toBe(7);
    for (const day of [null, undefined, '2019-01-02']) expect(markOf(chart, days, { ...dip, day })).toBeNull();
    expect(markOf(chart, days, null)).toBeNull();
    // Not its words, its number or its check.
    const { at, x, tone } = markOf(chart, days, dip);
    expect(markOf(chart, days, { number: 9, check: 'made_up', heading: 'x', line: 'On December 1', day: dip.day, holds: true })).toMatchObject({ at, x, tone });
  });
  it('a step it has never heard of adds nothing to its ring', () => {
    for (const check of ['a_new_check', undefined, null, 'toString', '__proto__', 'constructor']) expect(drawnFor(check)).toEqual({});
  });
  it('it knows each check on main today, by its own name', () => {
    const known = [...new Set(DRAWN.flatMap(([, p]) => (p.steps ?? []).map((step) => step.check)))].filter((check) => Object.keys(drawnFor(check)).length > 0).sort();
    expect(known).toEqual(['ahead_of_sector_fund', 'close_above_average', 'levels', 'prior_close_at_or_under_average', 'pullback_close', 'pullback_touch', 'regime_stack', 'slow_rising']);
  });
});

describe('the drawing is true', () => {
  it.each(DRAWN)('%s: a higher price stands higher, each day after the one before, and all of it is on the chart', (_, picture) => {
    const { days } = picture.candles;
    for (const look of LOOKS) {
      const chart = chartOf(picture, look);
      expect(chart.candles).toHaveLength(days.length);
      const candles = look.playing || look.technical;
      const ys = candles ? days.map((day, at) => [day.high, chart.candles[at].high]).concat(days.map((day, at) => [day.low, chart.candles[at].low])) : days.map((day, at) => [day.close, chart.closes[at][1]]);
      for (const key of ['stop', 'target']) if (chart[key] !== null) ys.push([picture.levels[key].value, chart[key]]);
      if (chart.wrong !== null) ys.push([picture.plan.wrongIf.level, chart.wrong]);
      for (const key of ['high20', 'low20']) {
        expect(key in chart).toBe(look.technical === true);
        if (chart[key]) { ys.push([picture.levels[key].value, chart[key].y]); expect(chart[key].x).toBe(chart.candles[placeOf(days, picture.levels[key].day)].x); }
      }
      ys.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < ys.length; i += 1) expect(ys[i][1]).toBeLessThanOrEqual(ys[i - 1][1]);
      for (const [, y] of ys) { expect(y).toBeGreaterThanOrEqual(chart.top); expect(y).toBeLessThanOrEqual(chart.floor); }
      for (let i = 1; i < days.length; i += 1) expect(chart.candles[i].x).toBeGreaterThan(chart.candles[i - 1].x);
      expect(chart.candles[days.length - 1].x + chart.body / 2).toBeLessThanOrEqual(WIDE);
      // The volume has a strip of its own, under every price (it is drawn with the candles).
      if (candles) expect(Math.min(...chart.candles.map((c) => c.volume.top))).toBeGreaterThan(chart.floor);
    }
  });
  it('a level is on the chart when the answer holds its value, and not when it does not', () => {
    const drawn = (name, playing = false) => { const c = chartOf(ANSWERS[name], { playing }); return ['stop', 'target', 'wrong', 'due'].filter((key) => c[key] !== null); };
    expect([drawn('T1'), drawn('T2'), drawn('T3'), drawn('T9'), drawn('T4')]).toEqual([['stop', 'target'], ['stop'], [], [], []]);
    expect([drawn('wrongIfPrice'), drawn('wrongIfRises'), drawn('wrongIfDate'), drawn('wrongIfWithheld')]).toEqual([['stop', 'target', 'wrong'], ['stop', 'target', 'wrong'], ['stop', 'target', 'due'], ['stop', 'target']]);
    // The plan's own line is the page's at rest. The play is the pattern's.
    expect([drawn('wrongIfPrice', true), drawn('wrongIfDate', true)]).toEqual([['stop', 'target'], ['stop', 'target']]);
  });
  it('the Technical tab has every level there is, and no dated mark: the plan\'s price too, and the highest and lowest of the 20 sessions from their own days', () => {
    const drawn = (name) => { const c = chartOf(ANSWERS[name], { technical: true }); return ['stop', 'target', 'wrong', 'due', 'high20', 'low20'].filter((key) => c[key] !== null); };
    expect([drawn('T1'), drawn('T2'), drawn('T3'), drawn('wrongIfPrice'), drawn('wrongIfDate')]).toEqual([
      ['stop', 'target', 'high20', 'low20'], ['stop', 'high20', 'low20'], ['high20', 'low20'], ['stop', 'target', 'wrong', 'high20', 'low20'], ['stop', 'target', 'high20', 'low20']]);
    // Without its value or its day, there is none of it to draw.
    const without = (over) => chartOf({ ...ANSWERS.T1, levels: { ...ANSWERS.T1.levels, high20: { ...ANSWERS.T1.levels.high20, ...over } } }, { technical: true }).high20;
    expect([without({ value: null, text: null }), without({ day: null }), without({ day: '2020-01-01' })]).toEqual([null, null, null]);
  });
  it('the plan\'s date is ahead of the last day, or it has no mark: a day that has come is not drawn as one to come', () => {
    const picture = ANSWERS.wrongIfDate;
    const last = picture.candles.days.at(-1).date;
    const due = (date) => chartOf({ ...picture, plan: { ...picture.plan, wrongIfDate: { date, why: null } } }).due;
    expect([due('2026-12-18'), due(last), due(null)]).toEqual([null, null, null]);
    expect([due('2026-12-22') !== null, due('2027-01-15') !== null, last]).toEqual([true, true, '2026-12-21']);
  });
  it('a longer price takes a wider column for its tag, and the chart gives it the room', () => {
    const long = (text, key = 'target') => ({ ...ANSWERS.T1, levels: { ...ANSWERS.T1.levels, [key]: { ...ANSWERS.T1.levels[key], text } } });
    for (const phone of [false, true]) {
      const usual = chartOf(ANSWERS.T1, { phone }).gutter;
      expect([chartOf(long('$8.40'), { phone }).gutter, chartOf(long('$1,084.00'), { phone }).gutter, chartOf(long('$1,084.00', 'stop'), { phone }).gutter]).toEqual([usual, usual + 14, usual + 14]);
      // What "Target", a price of seven letters and "50-day average" take, measured in Edge.
      expect(usual).toBeGreaterThanOrEqual(phone ? 97 : 112);
    }
    expect(chartOf(ANSWERS.T3).gutter).toBe(chartOf(ANSWERS.T1).gutter);
    // The highest and lowest of the 20 sessions have tags in the Technical tab alone, so they widen that chart alone.
    const looks = [{}, { playing: true }, { technical: true }].map((look) => chartOf(long('$1,084.00', 'high20'), look).gutter - chartOf(ANSWERS.T1, look).gutter);
    expect(looks).toEqual([0, 0, 14]);
  });
  it('a candle is green when it closed at or over its open, and red when it did not', () => {
    const { days } = ANSWERS.naturalTurn.candles;
    expect(chartOf(ANSWERS.naturalTurn, { playing: true }).candles.map((c) => c.tone)).toEqual(days.map((day) => (day.close >= day.open ? 'pos' : 'neg')));
  });
  it('a price that never moved is still a chart', () => {
    const flat = ANSWERS.T7;
    expect(new Set(flat.candles.days.map((day) => day.close)).size).toBe(1);
    expect(new Set(chartOf(flat).closes.map(([, y]) => y)).size).toBe(1);
  });
  it('the 20 sessions the sector step is about, from its own two days', () => {
    const chart = chartOf(ANSWERS.D1, { playing: true });
    const { days } = ANSWERS.D1.candles;
    const { from, to } = ANSWERS.D1.fund.moves;
    expect([chart.span.from, chart.span.to]).toEqual([chart.candles[placeOf(days, from)].x, chart.candles[placeOf(days, to)].x]);
    expect([chartOf(ANSWERS.fundGap, { playing: true }).span, chartOf(ANSWERS.T1, { playing: true }).span !== undefined]).toEqual([null, true]);
  });
  it('a day without an average leaves a gap in its line', () => {
    expect(lineOf([[1, 2], null, [3, 4], [5, 6]])).toBe('M1 2M3 4L5 6');
    expect(lineOf([[1, 2], [3, 4], [5, 6]], 2)).toBe('M1 2L3 4');
    expect(lineOf([], 4)).toBe('');
  });
});

describe('the price tags', () => {
  it.each(DRAWN)('%s: in the chart\'s own order, none over another, none off the card', (_, picture) => {
    for (const look of LOOKS) {
      const chart = chartOf(picture, look);
      const tags = tagsOf(chart, [{ key: 'target', y: chart.target }, { key: 'close', y: chart.close.y }, { key: 'sma50', y: chart.sma50.at(-1)?.[1] ?? null }, { key: 'stop', y: chart.stop }, { key: 'wrong', y: chart.wrong }]);
      for (let i = 1; i < tags.length; i += 1) { expect(tags[i].y).toBeGreaterThanOrEqual(tags[i - 1].y); expect(tags[i].top).toBeGreaterThanOrEqual(tags[i - 1].top + chart.tag); }
      for (const tag of tags) { expect(tag.top).toBeGreaterThanOrEqual(-chart.tag / 2); expect(tag.top + chart.tag).toBeLessThanOrEqual(chart.height); }
    }
  });
  it.each(DRAWN)('%s: every level of the Technical tab, on the phone in two lines each: none over another, none off the card', (_, picture) => {
    for (const phone of [false, true]) {
      const chart = chartOf(picture, { phone, technical: true });
      const ys = { target: chart.target, stop: chart.stop, close: chart.close.y, sma20: chart.sma20.at(-1)?.[1] ?? null, sma50: chart.sma50.at(-1)?.[1] ?? null, high20: chart.high20?.y ?? null, low20: chart.low20?.y ?? null, wrong: chart.floor };
      const tags = tagsOf(chart, Object.entries(ys).map(([key, y]) => ({ key, y, two: phone && key !== 'wrong' })));
      for (let i = 1; i < tags.length; i += 1) expect(tags[i].top).toBeGreaterThanOrEqual(tags[i - 1].top + tags[i - 1].tall);
      for (const tag of tags) { expect(tag.top).toBeGreaterThanOrEqual(-chart.tag / 2); expect(tag.top + tag.tall).toBeLessThanOrEqual(chart.height); }
    }
  });
  it('a tag of two lines has the room of two, on each layout, and one of one line the room of one', () => {
    for (const phone of [false, true]) {
      const chart = chartOf(ANSWERS.T1, { phone, technical: true });
      expect(chart.two).toBeGreaterThanOrEqual(chart.tag + 10);
      const tags = tagsOf(chart, [{ key: 'one', y: 100 }, { key: 'two', y: 200, two: true }]);
      expect(tags.map((tag) => [tag.key, tag.tall, tag.top])).toEqual([['one', chart.tag, 100 - chart.tag / 2], ['two', chart.two, 200 - chart.two / 2]]);
    }
  });
  it('five levels at one price, at the top and at the foot', () => {
    const chart = chartOf(ANSWERS.T1);
    for (const y of [chart.top, chart.floor]) {
      const tags = tagsOf(chart, [1, 2, 3, 4, 5].map((key) => ({ key, y })));
      expect(tags.map((tag) => tag.key)).toEqual([1, 2, 3, 4, 5]);
      for (let i = 1; i < 5; i += 1) expect(tags[i].top - tags[i - 1].top).toBeGreaterThanOrEqual(chart.tag);
      expect(tags[4].top + chart.tag).toBeLessThanOrEqual(chart.height);
      // Crowded at the top they go down, not off the card.
      expect(tags[0].top).toBeGreaterThanOrEqual(-chart.tag / 2);
    }
  });
});

describe('the levels in order', () => {
  it.each(DRAWN)('%s: every one the answer holds a value for, the highest first; their names, and no number', (_, picture) => {
    const valueOf = { target: picture.levels.target.value, stop: picture.levels.stop.value, close: picture.latest.close.value, sma20: picture.latest.sma20.value, sma50: picture.latest.sma50.value, high20: picture.levels.high20.value, low20: picture.levels.low20.value, wrong: picture.plan.wrongIf.level };
    const order = levelsInOrder(picture);
    expect([...order].sort()).toEqual(Object.keys(valueOf).filter((key) => valueOf[key] !== null).sort());
    for (let i = 1; i < order.length; i += 1) expect(valueOf[order[i]]).toBeLessThanOrEqual(valueOf[order[i - 1]]);
  });
  it('two at one price stand in the list\'s own order: the target, then the high it was set from', () => {
    const order = levelsInOrder(ANSWERS.T1);
    expect([ANSWERS.T1.levels.target.value === ANSWERS.T1.levels.high20.value, order.slice(0, 2)]).toEqual([true, ['target', 'high20']]);
  });
});

describe('the stock beside its sector fund', () => {
  it('both from one starting point, over the fund\'s own days; the one that moved more ends higher', () => {
    const beside = besideOf(ANSWERS.D1);
    const { moves } = ANSWERS.D1.fund;
    const end = (path) => Number(path.split(' ').at(-1));
    const start = (path) => path.match(/^M\S+ ([\d.]+)/)[1];
    expect([Number(start(beside.stock)), Number(start(beside.fund))]).toEqual([beside.start, beside.start]);
    expect(end(beside.stock) < end(beside.fund)).toBe(moves.stock.value > moves.fund.value);
    expect(beside.stock.match(/[ML]/g)).toHaveLength(ANSWERS.D1.fund.closes.length + 1);
  });
  it('the two names never sit on each other', () => {
    for (const [, picture] of DRAWN) { const beside = besideOf(picture); if (beside) expect(Math.abs(beside.names.stock - beside.names.fund)).toBeGreaterThanOrEqual(13.9); }
  });
  it('no line without the fund\'s closes, its first day, or a day the chart holds', () => {
    expect(besideOf(ANSWERS.fundGap)).toBeNull();
    const { fund } = ANSWERS.D1;
    for (const over of [null, { ...fund, base: null }, { ...fund, closes: [] }, { ...fund, base: { date: '2019-01-02', close: 1 } }]) expect(besideOf({ ...ANSWERS.D1, fund: over })).toBeNull();
  });
});
