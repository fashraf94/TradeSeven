// src/components/Flagship/model/patternModel.test.js
//
// THE PATTERNS IN WORDS. Whether a check holds is the rules' answer, and it is
// tested there (src/flagship/patterns.test.js). Here every check stands as the
// player reads it: one that holds, one that does not, and one that nobody can
// make. The numbers are made up, so each sentence can be held against its row.

import { describe, expect, it } from 'vitest';
import { PATTERNS, PATTERN_IDS, checksOf } from '../../../flagship/patterns.js';
import { boldOf, nameOfPattern, patternName, patternsModel, sawOn, stepsOf, styleOf } from './patternModel';

const FRIDAY = '2027-01-15', WEDNESDAY = '2027-01-13';
/** A chart on which these checks of a pattern were made. */
const chartWith = (made, there = []) => ({ facts: { last: FRIDAY }, there, patterns: Object.fromEntries(Object.entries(made).map(([id, checks]) => [id, { checks }])) });
/** The checks of a pattern up to one of them, all holding, with the numbers of some of them. */
const upTo = (id, last, numbers = {}) => checksOf(id).slice(0, checksOf(id).indexOf(last) + 1).map((check) => ({ id: check, holds: true, day: FRIDAY, a: 2, b: 1, ...numbers[check] }));
/** All checks of a pattern, for one that is on the chart. */
const whole = (id, numbers) => upTo(id, checksOf(id).at(-1), numbers);
/** How one check reads. */
const reads = (id, check, numbers) => { const { heading, line, holds } = stepsOf(chartWith({ [id]: upTo(id, check, { [check]: numbers }) }), id).find((s) => s.check === check); return [heading, line, holds]; };

/** Every check: its heading, and what it says when it holds (`yes`), when it does not (`no`) and when nobody knows (`unknown`), each from numbers of its own. */
const CHECKS = {
  pullback: {
    trend: { name: 'The trend is up', yes: [{ a: 104.2, b: 101 }, 'Its 20-day average ($104.20) is above its 50-day average ($101.00).'], no: [{ a: 99.9, b: 101 }, 'Its 20-day average ($99.90) is not above its 50-day average ($101.00).'] },
    rising: { name: 'The 50-day is rising', yes: [{ a: 101, b: 100.25 }, 'The 50-day average is $101.00, up from $100.25 five sessions ago.'], no: [{ a: 100, b: 100.25 }, 'The 50-day average is $100.00. Five sessions ago it was $100.25.'] },
    dipped: { name: 'It dipped to its 20-day average', yes: [{ day: WEDNESDAY, a: 103.5, b: 104.2 }, 'On Jan 13 its low was $103.50, at or under the average ($104.20).'], no: [{ day: WEDNESDAY, a: 105, b: 104.2 }, 'Its lowest price of the last three days ($105.00) stayed above the average ($104.20).'] },
    resumed: { name: 'It closed above that average', yes: [{ a: 105.1, b: 104.2 }, 'It closed at $105.10, above its 20-day average ($104.20).'], no: [{ a: 104, b: 104.2 }, 'It closed at $104.00, not above its 20-day average ($104.20).'] },
    notStretched: { name: 'It is not stretched', yes: [{ a: 105.1, b: 108 }, 'The close ($105.10) is at or under the limit of $108.00.'], no: [{ a: 109, b: 108 }, 'The close ($109.00) is over the limit of $108.00, so it has run too far already.'] },
  },
  reclaim: {
    wasUnder: { name: 'It was under its 50-day average', yes: [{ day: '2027-01-14', a: 99, b: 100 }, 'On Jan 14 it closed at $99.00, at or under the average ($100.00).'], no: [{ day: '2027-01-14', a: 101, b: 100 }, 'On Jan 14 it closed at $101.00, already above the average ($100.00).'] },
    closedOver: { name: 'It closed back above', yes: [{ a: 102, b: 100.1 }, 'It closed at $102.00, above the average ($100.10).'], no: [{ a: 100, b: 100.1 }, 'It closed at $100.00, not above the average ($100.10).'] },
    beatsSector: {
      name: 'It beats its sector', yes: [{ a: 0.352, b: 0.21, helper: 'XLK' }, "Over 20 sessions it moved +35.2%. Its sector's fund (XLK) moved +21.0%."], no: [{ a: -0.013, b: 0.021, helper: 'XLK' }, "Over 20 sessions it moved \u22121.3%. Its sector's fund (XLK) moved +2.1%."],
      unknown: [{ a: 0.052, b: null, helper: null }, "Nobody has the prices of its sector's fund, so this cannot be checked."],
    },
  },
  climb: {
    trend: { name: 'The trend is up', yes: [{ a: 104.2, b: 101 }, 'Its 20-day average ($104.20) is above its 50-day average ($101.00).'], no: [{ a: 99.9, b: 101 }, 'Its 20-day average ($99.90) is not above its 50-day average ($101.00).'] },
    resumed: { name: 'It is above its 20-day average', yes: [{ a: 105.1, b: 104.2 }, 'It closed at $105.10, above its 20-day average ($104.20).'], no: [{ a: 104, b: 104.2 }, 'It closed at $104.00, not above its 20-day average ($104.20).'] },
    higherLows: { name: 'Its lows are rising', yes: [{ a: 101, b: 99 }, 'Its lowest price of the last five days ($101.00) is above the lowest of the five before ($99.00).'], no: [{ a: 98, b: 99 }, 'Its lowest price of the last five days ($98.00) is not above the lowest of the five before ($99.00).'] },
  },
  dip: {
    brokeFloor: { name: 'It fell under its old low', yes: [{ a: 95, b: 96.5 }, 'It fell to $95.00, under its lowest price of the 20 days before ($96.50).'], no: [{ a: 97, b: 96.5 }, 'It has not fallen under its old low ($96.50). Its low was $97.00.'] },
    closedOverFloor: { name: 'It took that price back', yes: [{ a: 97, b: 96.5 }, 'It closed at $97.00, above the old low ($96.50).'], no: [{ a: 96, b: 96.5 }, 'It closed at $96.00, not above the old low ($96.50).'] },
    busy: {
      name: 'A lot was traded', yes: [{ a: 1.43, b: 1.2 }, '1.4 times as many shares as usual changed hands. It takes 1.2.'], no: [{ a: 1.199, b: 1.2 }, 'Only 1.1 times as many shares as usual changed hands. It takes 1.2.'],
      unknown: [{ a: null, b: 1.2 }, 'Nobody knows how many shares changed hands, so this cannot be checked.'],
    },
  },
  newHigh: {
    oldHigh: { name: 'It had an old high', yes: [{ day: '2027-01-04', a: 120 }, 'On Jan 4 it reached $120.00 and turned back.'], no: [{ day: '2027-01-04', a: 120 }, 'It has not closed over its old high ($120.00, Jan 4) in the last three days.'] },
    brokeOut: { name: 'It broke through', yes: [{ day: '2027-01-14', a: 121, b: 120 }, 'On Jan 14 it closed at $121.00, above that high ($120.00).'] },
    busier: {
      name: 'More was traded than usual', yes: [{ a: 1.3, b: 1 }, '1.3 times as many shares as usual changed hands that day.'], no: [{ a: 0.998, b: 1 }, 'Only 0.9 times as many shares as usual changed hands that day.'],
      unknown: [{ a: null, b: 1 }, 'Nobody knows how many shares changed hands, so this cannot be checked.'],
    },
    stillAbove: { name: 'It is still above it', yes: [{ a: 122, b: 120 }, 'It closed at $122.00, at or above the old high ($120.00).'], no: [{ a: 119, b: 120 }, 'It closed at $119.00, back under the old high ($120.00).'] },
  },
  bounce: {
    fell: { name: 'It fell hard', yes: [{ a: 150, b: 4.17, needs: 3 }, 'From $150.00 it fell 4.1 normal days.'], no: [{ a: 150, b: 2.99, needs: 3 }, 'From $150.00 it fell 2.9 normal days. It takes 3.'] },
    foundLow: { name: 'It found a low', yes: [{ day: '2027-01-14', a: 120, b: 120 }, 'On Jan 14 it fell to $120.00, its lowest price in 20 days.'], no: [{ a: 121, b: 120 }, 'Its lowest price of the last three days ($121.00) is not the lowest of the last 20 ($120.00).'] },
    turnedUp: { name: 'It turned up', yes: [{ a: 150, b: 120 }, 'It closed at $150.00, 25.0% above that low.'], no: [{ a: 120.59, b: 120 }, 'It closed at $120.59, 0.4% above that low. That is not a real turn yet.'] },
  },
  knock: {
    highToBeat: { name: 'It has a high to beat', yes: [{ day: '2027-01-06', a: 130 }, 'On Jan 6 it reached $130.00, its highest price of the 20 days before.'], no: [{ day: WEDNESDAY, a: 130 }, 'Its highest price of the 20 days before ($130.00) is too new. It is from Jan 13.'] },
    justUnder: { name: 'It is right under it', yes: [{ a: 129, b: 130 }, 'It closed at $129.00, just under that high ($130.00).'], no: [{ a: 120, b: 130 }, 'It closed at $120.00. That high ($130.00) is still too far up.'] },
    higherLows: { name: 'Its lows are rising', yes: [{ a: 126, b: 125 }, 'Its lowest price of the last five days ($126.00) is above the lowest of the five before ($125.00).'], no: [{ a: 125, b: 125 }, 'Its lowest price of the last five days ($125.00) is not above the lowest of the five before ($125.00).'] },
  },
  threeUp: {
    stockUp: { name: 'The stock points up', yes: [{ a: 105.1, b: 104.2 }, 'It closed at $105.10, above its 20-day average ($104.20).'], no: [{ a: 104, b: 104.2 }, 'It closed at $104.00, not above its 20-day average ($104.20).'] },
    sectorUp: {
      name: 'Its sector points up', yes: [{ a: 250, b: 245, helper: 'XLK' }, "Its sector's fund (XLK) closed at $250.00, above its own 20-day average ($245.00)."], no: [{ a: 240, b: 245, helper: 'XLK' }, "Its sector's fund (XLK) closed at $240.00, not above its own 20-day average ($245.00)."],
      unknown: [{ a: null, b: null, helper: null }, "Nobody has the prices of its sector's fund, so this cannot be checked."],
    },
    spyUp: {
      name: 'SPY points up', yes: [{ a: 600, b: 590, helper: 'SPY' }, 'SPY closed at $600.00, above its own 20-day average ($590.00).'], no: [{ a: 580, b: 590, helper: 'SPY' }, 'SPY closed at $580.00, not above its own 20-day average ($590.00).'],
      unknown: [{ a: null, b: null, helper: null }, 'Nobody has the prices of SPY, so this cannot be checked.'],
    },
  },
};
const ROWS = PATTERN_IDS.flatMap((id) => Object.entries(CHECKS[id]).map(([check, row]) => [id, check, row]));

describe('the checks of a pattern', () => {
  it('each of them stands in the list below, in the order of the rules', () => {
    expect(Object.fromEntries(Object.entries(CHECKS).map(([id, checks]) => [id, Object.keys(checks)]))).toEqual(Object.fromEntries(PATTERN_IDS.map((id) => [id, checksOf(id)])));
  });

  it.each(ROWS)('%s, %s: a heading, and a sentence for every answer', (id, check, { name, yes, no, unknown }) => {
    expect(reads(id, check, yes[0])).toEqual([name, yes[1], true]);
    if (no) expect(reads(id, check, { ...no[0], holds: false })).toEqual([name, no[1], false]);
    if (unknown) expect(reads(id, check, { ...unknown[0], holds: null })).toEqual([name, unknown[1], null]);
  });

  it('the newest day of a chart goes by its weekday, every other one by its date', () => {
    expect([reads('pullback', 'dipped', { a: 103.5, b: 104.2 })[1], reads('newHigh', 'brokeOut', { a: 121, b: 120 })[1]]).toEqual(['On Friday its low was $103.50, at or under the average ($104.20).', 'On Friday it closed at $121.00, above that high ($120.00).']);
  });

  it('a stock over its high is not right under it any more', () => {
    expect(reads('knock', 'justUnder', { a: 131, b: 130, holds: false })[1]).toBe('It closed at $131.00. It is not under that high ($130.00) any more.');
    expect(reads('knock', 'justUnder', { a: 130, b: 130, holds: false })[1]).toBe('It closed at $130.00. It is not under that high ($130.00) any more.');
  });

  it('a count that falls short of a limit never reads as if it reached it', () => {
    for (const a of [1.15, 1.199, 1.1999999]) expect(reads('dip', 'busy', { a, b: 1.2, holds: false })[1]).toMatch(/^Only 1\.1 times /);
    expect(reads('dip', 'busy', { a: 1.2, b: 1.2 })[1]).toMatch(/^1\.2 times /);
    for (const b of [2.95, 2.999999]) expect(reads('bounce', 'fell', { a: 150, b, needs: 3, holds: false })[1]).toMatch(/fell 2\.9 normal days\. It takes 3\.$/);
    expect([3, 2.9999999999].map((b) => reads('bounce', 'fell', { a: 150, b, needs: 3 })[1])).toEqual(Array(2).fill('From $150.00 it fell 3.0 normal days.')); // one that is even but for its last digits is even
  });

  it('after the one that ended it the others stand by name only, as nobody judged them', () => {
    const steps = stepsOf(chartWith({ pullback: upTo('pullback', 'rising', { rising: { a: 100, b: 100.25, holds: false } }) }), 'pullback');
    expect(steps.slice(0, 2).map((s) => [s.heading, s.holds, s.line.length > 0, s.made.day])).toEqual([['The trend is up', true, true, FRIDAY], ['The 50-day is rising', false, true, FRIDAY]]);
    expect(steps.slice(2)).toEqual([['dipped', 'It dipped to its 20-day average'], ['resumed', 'It closed above that average'], ['notStretched', 'It is not stretched']].map(([check, heading]) => ({ check, heading, made: null, holds: null, line: '' })));
  });
});

/** What each pattern saw, from the numbers of its checks, and why a plan on it is that bold. */
const SAW = {
  pullback: [{}, 'It was climbing, dipped to its 20-day average and turned back up.', 'Balanced, because the trend helps it, and the dip shows where it is wrong.'],
  reclaim: [{}, 'It climbed back over its 50-day average, and it beats its sector.', 'Balanced, because it is ahead of its sector already.'],
  climb: [{}, 'It is climbing, and its lows keep rising.', 'Balanced, because it follows a trend that is there already.'],
  dip: [{ brokeFloor: { a: 95, b: 96.5 } }, 'It fell under its old low ($96.50) and closed back above it.', 'Bold, because a stock that just broke down can break down again.'],
  newHigh: [{ brokeOut: { day: '2027-01-14', a: 121, b: 120 } }, 'It closed over its old high ($120.00) on Jan 14.', 'Bold, because a new high can fall back to the old one before it runs on.'],
  bounce: [{ fell: { a: 150, b: 4.17, needs: 3 } }, 'It fell 4.1 normal days, found a low and turned up.', 'Bold, because a falling stock can fall again.'],
  knock: [{ justUnder: { a: 129, b: 130 } }, 'It stands right under its old high ($130.00).', 'Bold, because this high has turned it away before.'],
  threeUp: [{}, 'The stock, its sector and SPY are all above their 20-day averages.', 'Safe, because three things help it at once.'],
};

describe('a pattern that is there', () => {
  it.each(PATTERN_IDS)('%s: what it saw, and why a plan on it is as bold as it is', (id) => {
    const [numbers, saw, why] = SAW[id];
    expect(sawOn(chartWith({ [id]: whole(id, numbers) }, [id]), id)).toEqual({ saw, why });
  });

  it('on the newest day it says so by its weekday', () => expect(sawOn(chartWith({ newHigh: whole('newHigh', { brokeOut: { a: 121, b: 120 } }) }), 'newHigh').saw).toBe('It closed over its old high ($120.00) on Friday.'));

  it('goes by its name, its kind and how bold that is', () => {
    expect(PATTERN_IDS.map((id) => [nameOfPattern(id), styleOf(id), boldOf(id)])).toEqual([
      ['Pullback and Resume', 'balanced', 1], ['Back Above Its Average', 'balanced', 1], ['Steady Climb', 'balanced', 1], ['Dip and Reclaim', 'bold', 2], ['New High', 'bold', 2], ['Bounce', 'bold', 2], ['Knocking at Its High', 'bold', 2], ['All Three Up', 'safe', 0],
    ]);
  });
});

describe('the card of all patterns', () => {
  /** The facts of one stock with a chart, on which `there` is, and every other pattern ended at its first check. */
  const factsWith = (there, rests = null) => {
    const chart = chartWith(Object.fromEntries(PATTERN_IDS.map((id) => [id, there.includes(id) ? whole(id, SAW[id][0]) : upTo(id, checksOf(id)[0], { [checksOf(id)[0]]: { holds: false } })])), there), asked = [];
    return { asked, chartOn: (symbol, day) => { asked.push(['chart', symbol, day]); return chart; }, patternOn: (symbol, style, day) => { asked.push(['pattern', symbol, style, day]); return rests; } };
  };
  const page = { symbol: 'GEV', plan: { style: 'bold' }, planDay: 2 }, ids = (rows) => rows.map((row) => row.id);

  it('has the plan\'s own first, then from careful to daring, and the ones that are not there after them', () => {
    const there = ['climb', 'newHigh', 'knock', 'threeUp'], facts = factsWith(there, 'knock'), { found, on, off, line } = patternsModel(facts, page);
    expect(there).toEqual(['climb', 'newHigh', 'knock', 'threeUp']); // the chart's own list stays as it is
    expect(facts.asked).toEqual([['chart', 'GEV', 2], ['pattern', 'GEV', 'bold', 2]]);
    expect([found, ids(on), ids(off), line]).toEqual(['4 today', ['knock', 'threeUp', 'climb', 'newHigh'], ['pullback', 'reclaim', 'dip', 'bounce'], '']);
    expect(on.map((row) => row.rests)).toEqual([true, false, false, false]);
    expect(on[0]).toEqual({ id: 'knock', name: 'Knocking at Its High', style: 'Bold', bold: 2, there: true, rests: true, line: 'It stands right under its old high ($130.00).', steps: '3 of 3' });
    expect(off[0]).toEqual({ id: 'pullback', name: 'Pullback and Resume', style: 'Balanced', bold: 1, there: false, rests: false, line: 'Its 20-day average ($2.00) is not above its 50-day average ($1.00).', steps: '0 of 5' });
  });

  it('a stock without a plan of ours has none that a plan rests on', () => {
    const facts = factsWith(['newHigh', 'threeUp'], 'newHigh'), { on } = patternsModel(facts, { ...page, plan: null });
    expect([facts.asked, ids(on), on.some((row) => row.rests)]).toEqual([[['chart', 'GEV', 2]], ['threeUp', 'newHigh'], false]);
  });

  it('with none of them there it says so and keeps all eight to play', () => {
    const { found, on, off, line } = patternsModel(factsWith([]), page);
    expect([found, on, off.length, line]).toEqual(['none today', [], 8, 'None of the eight is on its chart today. Play one to see how far it got.']);
  });

  it('one that nobody can finish says what is missing', () => {
    const chart = chartWith({ ...Object.fromEntries(PATTERN_IDS.map((id) => [id, whole(id, SAW[id][0])])), threeUp: upTo('threeUp', 'sectorUp', { sectorUp: { a: null, b: null, helper: null, holds: null } }) }, PATTERN_IDS.filter((id) => id !== 'threeUp'));
    expect(patternsModel({ chartOn: () => chart, patternOn: () => null }, page).off).toEqual([expect.objectContaining({ id: 'threeUp', line: "Nobody has the prices of its sector's fund, so this cannot be checked.", steps: '1 of 3' })]);
  });

  it('a chart that nobody can read has none to play', () => {
    expect(patternsModel({ chartOn: () => null, patternOn: () => null }, page)).toEqual({ found: 'not read yet', on: null, off: null, line: 'It takes eleven weeks of prices to read a chart. This one has fewer.' });
  });

  it('a plan\'s pattern by its name, and nothing where there is none', () => {
    const facts = { patternOn: (symbol, style, day) => (symbol === 'GEV' && style === 'bold' && day === 2 ? 'newHigh' : null) };
    expect([patternName(facts, 'GEV', 'bold', 2), patternName(facts, 'GEV', 'safe', 2), patternName(facts, 'GEV', 'bold', 1)]).toEqual(['New High', '', '']);
    expect(Object.values(PATTERNS).map((p) => p.name)).toContain(patternName(facts, 'GEV', 'bold', 2));
  });
});
