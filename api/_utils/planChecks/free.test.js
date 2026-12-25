// api/_utils/planChecks/free.test.js
//
// The free step (free.js, beta task 3.2): what code decides with no model. Every expected value is written by hand.
// Prices are decimals that do not sit on a binary fraction (42.93, 14.31), so a float comparison would show.

import { describe, it, expect } from 'vitest';
import {
  GAPS, GAP_LINE_ORDER, PRICE_TEST_STOPS, closesOf, dateTestOf, gapKeyOf, gapLineCodeOf, gapsRuledOf, headlineOf, marketDayOnOrAfter, marketDaysAfter, movesOf, newsOf, nightMoveOf, paidTurnOf,
  priceStopCauseOf, priceStopHides, priceTestOf, reportsOf, threeMovesOf,
} from './free.js';
import { splitFactorsOf, levelCentsAt, compareCloseToCents, restatedTo } from './source.js';

// 47.70 less 10% is 42.93; 88.20 plus 20% is 105.84 (the form's own function, to the cent)
const FALLS = { state: 'filled', check: 'price', value: { percent: 10, direction: 'falls', close: 47.7, closeDate: '2027-02-01', level: 42.93 } };
const RISES = { state: 'filled', check: 'price', value: { percent: 20, direction: 'rises', close: 88.2, closeDate: '2027-02-01', level: 105.84 } };
const closes = (...list) => ({ state: 'read', sessions: list.map(([date, close]) => ({ date, close })), splits: [] });
// the "not trusted" list as the caller hands it in: a function for this stock. `listing(spans)` answers as the
// repo's own function does (the first listed span that touches the days asked); NONE lists nothing.
const listing = (spans) => (from, to) => spans.find((s) => s.from <= to && s.to >= from) ?? null;
const NONE = listing([]);
const test = (o) => priceTestOf({ symbol: 'DE', wrongIf: FALLS, night: '2027-02-04', testedTo: null, notTrusted: NONE, ...o });

describe('the calendar walk', () => {
  it('the market days after a day, up to a night, across a holiday; never a guessed day', () => {
    expect(marketDaysAfter('2027-02-11', '2027-02-16')).toEqual(['2027-02-12', '2027-02-16']);
    expect(marketDaysAfter('2027-02-12', '2027-02-12')).toEqual([]);
    expect(marketDaysAfter('2027-02-12', '2027-02-14')).toEqual([]);
    expect(marketDaysAfter('soon', '2027-02-12')).toBe(null);
    expect(marketDaysAfter('2027-02-12', null)).toBe(null);
  });
  it('the first market day on or after a day: the day itself when it is one, else the next; Presidents Day is skipped', () => {
    expect(marketDayOnOrAfter('2027-02-11')).toBe('2027-02-11');
    expect(marketDayOnOrAfter('2027-02-13')).toBe('2027-02-16'); // a Saturday; Monday the 15th is the holiday
    expect(marketDayOnOrAfter('2027-02-15')).toBe('2027-02-16');
    expect(marketDayOnOrAfter('soon')).toBe(null);
  });
});

describe('the price wrong-if (ruling 3): closes only, at the level counts, a cent short does not', () => {
  it('does not apply to any other kind, or to a wrong-if that is not set', () => {
    for (const wrongIf of [null, undefined, { state: 'not_set' }, { state: 'filled', check: 'news', value: null }, { state: 'filled', check: 'date', value: { date: '2027-02-03' } }, { state: 'needs_input', check: 'price', value: FALLS.value }]) {
      expect(priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf, night: '2027-02-04', prices: closes(['2027-02-02', 1]) })).toEqual({ applies: false });
    }
  });
  it('falls: one cent above the level is not a hit, and every day is tested', () => {
    expect(test({ prices: closes(['2027-02-02', 44.1], ['2027-02-03', 42.94], ['2027-02-04', 43]) })).toEqual({
      applies: true, level: 42.93, levelDay: '2027-02-01', direction: 'falls', hit: null, tested: ['2027-02-02', '2027-02-03', '2027-02-04'], testedTo: '2027-02-04', gaps: [], restatedBy: [],
    });
  });
  it('falls: exactly at the level is a hit, said as "at"; the first close that meets it wins and the test stops there', () => {
    const out = test({ prices: closes(['2027-02-02', 44.1], ['2027-02-03', 42.93], ['2027-02-04', 30]) });
    expect(out.hit).toEqual({ day: '2027-02-03', close: 42.93, level: 42.93, side: 'at' });
    expect(out.tested).toEqual(['2027-02-02', '2027-02-03']);
    expect(test({ prices: closes(['2027-02-02', 42.92], ['2027-02-03', 50], ['2027-02-04', 50]) }).hit).toEqual({ day: '2027-02-02', close: 42.92, level: 42.93, side: 'below' });
  });
  it('rises: a cent short is not a hit; at and above are', () => {
    const rises = (c) => priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf: RISES, night: '2027-02-02', prices: closes(['2027-02-02', c]) }).hit;
    expect(rises(105.83)).toBe(null);
    expect(rises(105.84)).toEqual({ day: '2027-02-02', close: 105.84, level: 105.84, side: 'at' });
    expect(rises(105.85)).toEqual({ day: '2027-02-02', close: 105.85, level: 105.84, side: 'above' });
    // and a fall, however deep, never meets a "rises" level
    expect(rises(1)).toBe(null);
  });
  it('a level the form never set is set by the form\'s own function from the close it was measured on', () => {
    const noLevel = { ...FALLS, value: { percent: 10, direction: 'falls', close: 47.7, closeDate: '2027-02-01' } };
    const out = priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf: noLevel, night: '2027-02-02', prices: closes(['2027-02-02', 42.93]) });
    expect(out.level).toBe(42.93);
    expect(out.hit).toMatchObject({ side: 'at' });
  });
  it('only the days after the last day tested are tested', () => {
    const out = test({ testedTo: '2027-02-03', prices: closes(['2027-02-02', 1], ['2027-02-03', 1], ['2027-02-04', 43]) });
    expect([out.hit, out.tested, out.testedTo]).toEqual([null, ['2027-02-04'], '2027-02-04']);
  });
  it('a reverse split whose ratio is stored as a rounded number (1 for 3 is 0.333…): a close exactly on the restated level is a hit, said as "at"', () => {
    // level 10.00 before the split is 30.00 after it; the stored ratio is the double nearest one third
    const rises = { state: 'filled', check: 'price', value: { percent: 20, direction: 'rises', close: 8.33, closeDate: '2027-02-01', level: 10 } };
    const falls = { state: 'filled', check: 'price', value: { percent: 10, direction: 'falls', close: 11.11, closeDate: '2027-02-01', level: 10 } };
    const split = [{ date: '2027-02-03', kind: 'exact', ratio: 1 / 3 }];
    const run = (wrongIf, close) => priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf, night: '2027-02-03', testedTo: null, prices: { ...closes(['2027-02-02', 10.5], ['2027-02-03', close]), splits: split } }).hit;
    expect(priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf: rises, night: '2027-02-03', testedTo: null, prices: { ...closes(['2027-02-02', 9.5], ['2027-02-03', 30]), splits: split } }).hit).toEqual({ day: '2027-02-03', close: 30, level: 30, side: 'at' });
    expect(run(falls, 30)).toEqual({ day: '2027-02-03', close: 30, level: 30, side: 'at' });
    expect(run(falls, 30.01)).toBe(null);
    expect(run(falls, 29.99)).toEqual({ day: '2027-02-03', close: 29.99, level: 30, side: 'below' });
    // one for seven, and the line's level is the level that was tested: never "above" a level it prints as equal
    const seventh = [{ date: '2027-02-03', kind: 'exact', ratio: 1 / 7 }];
    expect(priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf: falls, night: '2027-02-03', testedTo: null, prices: { ...closes(['2027-02-02', 10.5], ['2027-02-03', 70]), splits: seventh } }).hit).toEqual({ day: '2027-02-03', close: 70, level: 70, side: 'at' });
  });
  it('a restated level is a cent value, rounded half up, and the close is tested against that same cent: two for one, 435.55 becomes 217.78', () => {
    const wrongIf = { state: 'filled', check: 'price', value: { percent: 10, direction: 'falls', close: 483.94, closeDate: '2027-02-01', level: 435.55 } };
    const split = [{ date: '2027-02-03', kind: 'exact', ratio: 2 }];
    const run = (close) => priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf, night: '2027-02-03', testedTo: null, prices: { ...closes(['2027-02-02', 440], ['2027-02-03', close]), splits: split } }).hit;
    expect(run(217.78)).toEqual({ day: '2027-02-03', close: 217.78, level: 217.78, side: 'at' });
    expect(run(217.79)).toBe(null);
    expect(run(217.77)).toEqual({ day: '2027-02-03', close: 217.77, level: 217.78, side: 'below' });
  });
  it('a split before the last day tested still restates the level: the level is always restated from its own day', () => {
    const split = [{ date: '2027-02-03', kind: 'exact', ratio: 3 }];
    const out = test({ testedTo: '2027-02-03', prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 15], ['2027-02-04', 14.31]), splits: split } });
    expect(out.hit).toEqual({ day: '2027-02-04', close: 14.31, level: 14.31, side: 'at' });
    expect(out.tested).toEqual(['2027-02-04']);
  });
  it('a day whose price was not in is tested when it comes in, however many later days were tested meanwhile', () => {
    // the first check: the 3rd is missing, the 4th is there. The next check starts after the 2nd, not after the 4th.
    const firstCheck = test({ prices: closes(['2027-02-02', 44], ['2027-02-04', 44]) });
    expect([firstCheck.tested, firstCheck.testedTo]).toEqual([['2027-02-02', '2027-02-04'], '2027-02-02']);
    // the 3rd's price came in later, and it was at the level: the next check finds it
    const next = test({ night: '2027-02-05', testedTo: firstCheck.testedTo, prices: closes(['2027-02-02', 44], ['2027-02-03', 42.93], ['2027-02-04', 44], ['2027-02-05', 44]) });
    expect(next.hit).toEqual({ day: '2027-02-03', close: 42.93, level: 42.93, side: 'at' });
    // the newest day missing: tested through the day before, and the next check starts there
    const late = test({ prices: closes(['2027-02-02', 44], ['2027-02-03', 44]) });
    expect(late.testedTo).toBe('2027-02-03');
    expect(test({ night: '2027-02-05', testedTo: late.testedTo, prices: closes(['2027-02-04', 42.9], ['2027-02-05', 44]) }).hit).toMatchObject({ day: '2027-02-04', side: 'below' });
  });
  it('an exact split after the level\'s day restates the level by its ratio: three for one, 42.93 becomes 14.31', () => {
    const split = [{ date: '2027-02-03', kind: 'exact', ratio: 3 }];
    const at = test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 14.31], ['2027-02-04', 14.5]), splits: split } });
    expect(at.hit).toEqual({ day: '2027-02-03', close: 14.31, level: 14.31, side: 'at' });
    expect(at.restatedBy).toEqual([{ date: '2027-02-03', ratio: 3 }]);
    const short = test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 14.32], ['2027-02-04', 14.5]), splits: split } });
    expect([short.hit, short.tested]).toEqual([null, ['2027-02-02', '2027-02-03', '2027-02-04']]);
    // before the split the level is as it was written: 14.31 there would be far below it, 44 is not
    expect(test({ prices: { ...closes(['2027-02-02', 42.93], ['2027-02-03', 15], ['2027-02-04', 15]), splits: split } }).hit).toMatchObject({ day: '2027-02-02', level: 42.93, side: 'at' });
    // a split on or before the level's day, or after the night, changes nothing
    const outside = [{ date: '2027-02-01', kind: 'exact', ratio: 3 }, { date: '2027-02-05', kind: 'exact', ratio: 3 }];
    expect(test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 14.31], ['2027-02-04', 43]), splits: outside } }).hit).toMatchObject({ day: '2027-02-03', level: 42.93, side: 'below' });
  });
  it('a split with no exact ratio stops the test at its day: a gap by name, never a hit from a close after it', () => {
    const indicated = test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 14], ['2027-02-04', 14]), splits: [{ date: '2027-02-03', kind: 'indicated' }] } });
    expect(indicated).toMatchObject({ hit: null, tested: ['2027-02-02'], testedTo: '2027-02-02', gaps: [{ code: 'price_split_no_ratio', symbol: 'DE', day: '2027-02-03' }] });
    const unknown = test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 44], ['2027-02-04', 14]), splits: [{ date: '2027-02-04', kind: 'unknown' }] } });
    expect(unknown).toMatchObject({ hit: null, tested: ['2027-02-02', '2027-02-03'], gaps: [{ code: 'price_splits_unknown', symbol: 'DE', day: '2027-02-04' }] });
    // an "exact" answer with no usable ratio is no exact answer
    for (const ratio of [0, -2, null, undefined, 'two', Infinity]) {
      expect(test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 14], ['2027-02-04', 14]), splits: [{ date: '2027-02-03', kind: 'exact', ratio }] } }).hit, String(ratio)).toBe(null);
    }
    // a hit before the split's day still stands
    expect(test({ prices: { ...closes(['2027-02-02', 42.93], ['2027-02-03', 14]), splits: [{ date: '2027-02-03', kind: 'indicated' }] } }).hit).toMatchObject({ day: '2027-02-02', side: 'at' });
    // a split with no ratio ON the level's own day is already in the close the level was measured from: it stops nothing
    const onLevelDay = test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 42.5]), splits: [{ date: '2027-02-01', kind: 'indicated' }] } });
    expect(onLevelDay).toMatchObject({ hit: { day: '2027-02-03', close: 42.5, level: 42.93, side: 'below' }, tested: ['2027-02-02', '2027-02-03'], gaps: [] });
    // and one after the night stops nothing either
    expect(test({ prices: { ...closes(['2027-02-02', 44], ['2027-02-03', 44], ['2027-02-04', 44]), splits: [{ date: '2027-02-05', kind: 'unknown' }] } })).toMatchObject({ hit: null, tested: ['2027-02-02', '2027-02-03', '2027-02-04'], gaps: [] });
  });
  it('a stock on the "not trusted" list between the level\'s day and the night: a gap by name, and no day is tested (ruling 3, the addition)', () => {
    // the stock is listed for 1 Dec 2026 (the shape of the repo's own entries: a kind and a first and last day)
    const listed = listing([{ kind: 'stock_dividend_likely', from: '2026-12-01', to: '2026-12-01' }]);
    const wrongIf = { ...FALLS, value: { ...FALLS.value, closeDate: '2026-11-30' } };
    const out = priceTestOf({ symbol: 'CBSH', wrongIf, night: '2026-12-02', notTrusted: listed, prices: closes(['2026-12-01', 1], ['2026-12-02', 1]) });
    expect(out).toMatchObject({ applies: true, hit: null, tested: [], gaps: [{ code: 'price_not_trusted', kind: 'stock_dividend_likely', from: '2026-12-01', to: '2026-12-01' }] });
    // the same days on a stock that is not listed are tested; and the listed stock after its listed day is too
    expect(priceTestOf({ symbol: 'DE', wrongIf, night: '2026-12-02', notTrusted: NONE, prices: closes(['2026-12-01', 1], ['2026-12-02', 1]) }).hit).toMatchObject({ day: '2026-12-01' });
    const later = { ...FALLS, value: { ...FALLS.value, closeDate: '2026-12-02' } };
    expect(priceTestOf({ symbol: 'CBSH', wrongIf: later, night: '2026-12-03', notTrusted: listed, prices: closes(['2026-12-03', 1]) }).hit).toMatchObject({ day: '2026-12-03' });
    // the list is asked from the level's day, not from the last day tested: once listed, the test stays a gap
    const after = priceTestOf({ symbol: 'CBSH', wrongIf, night: '2026-12-03', testedTo: '2026-12-02', notTrusted: listed, prices: closes(['2026-12-03', 1]) });
    expect(after).toMatchObject({ hit: null, tested: [], gaps: [{ code: 'price_not_trusted' }] });
  });
  it('the list is the caller\'s to hand in: with no function the list was not read, and no day is tested', () => {
    for (const notTrusted of [undefined, null, 'none', {}, []]) {
      // a close far under the level: it would be a hit, and is not judged
      expect(test({ notTrusted, prices: closes(['2027-02-02', 1]) }), String(notTrusted)).toMatchObject({ applies: true, hit: null, tested: [], gaps: [{ code: 'price_not_trusted', kind: 'list_not_read', from: '2027-02-01', to: '2027-02-04' }] });
    }
  });
  it('prices that were not read, or a day with none stored, are gaps by name; the days that are there are still tested', () => {
    expect(test({ prices: { state: 'failed' } })).toMatchObject({ hit: null, tested: [], gaps: [{ code: 'prices_not_in', symbol: 'DE', why: 'not_read' }] });
    expect(test({ prices: undefined }).gaps).toEqual([{ code: 'prices_not_in', symbol: 'DE', why: 'not_read' }]);
    // the night's own price is not in yet: tested through the day before, and the night is tested by the next check
    expect(test({ prices: closes(['2027-02-02', 44], ['2027-02-03', 44]) })).toMatchObject({ hit: null, tested: ['2027-02-02', '2027-02-03'], testedTo: '2027-02-03', gaps: [{ code: 'prices_not_in', symbol: 'DE', days: ['2027-02-04'] }] });
    // a day inside with none: named, and the test goes on past it
    expect(test({ prices: closes(['2027-02-02', 44], ['2027-02-04', 44]) })).toMatchObject({ hit: null, tested: ['2027-02-02', '2027-02-04'], testedTo: '2027-02-02', gaps: [{ code: 'price_missing_day', symbol: 'DE', days: ['2027-02-03'] }] });
    // a close that is not a positive number is no close
    expect(test({ prices: closes(['2027-02-02', 0], ['2027-02-03', -3], ['2027-02-04', NaN]) })).toMatchObject({ hit: null, tested: [] });
    // and a hit on a later day still stands when an earlier one is missing
    expect(test({ prices: closes(['2027-02-04', 42.93]) }).hit).toMatchObject({ day: '2027-02-04', side: 'at' });
  });
  it('a wrong-if with no direction, no level to work out, or no day: a standing gap, never a guess', () => {
    for (const value of [{ ...FALLS.value, direction: 'sideways' }, { direction: 'falls', closeDate: '2027-02-01' }, { ...FALLS.value, closeDate: 'last week' }, null]) {
      expect(priceTestOf({ notTrusted: NONE, symbol: 'DE', wrongIf: { ...FALLS, value }, night: '2027-02-04', prices: closes(['2027-02-02', 1]) })).toMatchObject({ applies: true, hit: null, tested: [], gaps: [{ code: 'price_level_unset' }] });
    }
  });
});

describe('the exact comparison (source.js): the nightly prices\' own split rule and exact decimals', () => {
  it('a day before a split carries the split\'s ratio; the day of it and after carry 1', () => {
    expect(Object.fromEntries(splitFactorsOf(['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04'], [{ date: '2027-02-03', ratio: 3 }])))
      .toEqual({ '2027-02-01': 3, '2027-02-02': 3, '2027-02-03': 1, '2027-02-04': 1 });
    // two splits multiply
    expect(Object.fromEntries(splitFactorsOf(['2027-02-01', '2027-02-03', '2027-02-05'], [{ date: '2027-02-02', ratio: 2 }, { date: '2027-02-04', ratio: 5 }])))
      .toEqual({ '2027-02-01': 10, '2027-02-03': 5, '2027-02-05': 1 });
  });
  it('the level in whole cents on a later day, rounded half up, with no float between: 42.93 over 3 is 1431 cents', () => {
    expect(levelCentsAt({ level: 42.93, levelFactor: 3, toFactor: 1 })).toBe(1431);
    expect(levelCentsAt({ level: 435.54, levelFactor: 1, toFactor: 1 })).toBe(43554);
    expect(levelCentsAt({ level: 435.54, levelFactor: 2, toFactor: 1 })).toBe(21777);
    expect(levelCentsAt({ level: 435.55, levelFactor: 2, toFactor: 1 })).toBe(21778); // 217.775: half goes up
    expect(levelCentsAt({ level: 435.53, levelFactor: 2, toFactor: 1 })).toBe(21777); // 217.765: half goes up
    expect(levelCentsAt({ level: 10, levelFactor: 3, toFactor: 1 })).toBe(333); // 3.333…
    expect(levelCentsAt({ level: 20, levelFactor: 3, toFactor: 1 })).toBe(667); // 6.666…
    expect(levelCentsAt({ level: 10, levelFactor: 1 / 3, toFactor: 1 })).toBe(3000); // the stored double of one third
    expect(levelCentsAt({ level: 3.3, levelFactor: 3, toFactor: 1 })).toBe(110);
    // two splits: the level's day carries 10, the close's day 5
    expect(levelCentsAt({ level: 42.93, levelFactor: 10, toFactor: 5 })).toBe(2147); // 21.465: half goes up
  });
  it('a close against a level in cents, exactly', () => {
    expect(compareCloseToCents(14.31, 1431)).toBe(0);
    expect(compareCloseToCents(14.3, 1431)).toBe(-1);
    expect(compareCloseToCents(14.32, 1431)).toBe(1);
    expect(compareCloseToCents(435.55, 43554)).toBe(1);
    expect(compareCloseToCents(0.1 + 0.2, 30)).toBe(1); // 0.30000000000000004 is above 30 cents, and says so
    expect(compareCloseToCents(14.3099, 1431)).toBe(-1); // a close with more than two places is compared as it is
    expect(restatedTo({ price: 435.54, priceFactor: 2, toFactor: 1 })).toBe(217.77);
  });
});

describe('the date wrong-if (ruling 1): the day passing is said once, by code', () => {
  const wrongIf = { state: 'filled', check: 'date', value: { date: '2027-02-12' } };
  it('the day before: not reached; the day of and after: reached, and `first` only until it was said', () => {
    expect(dateTestOf({ wrongIf, night: '2027-02-11' })).toEqual({ applies: true, day: '2027-02-12', reached: false, first: false });
    expect(dateTestOf({ wrongIf, night: '2027-02-12' })).toEqual({ applies: true, day: '2027-02-12', reached: true, first: true });
    expect(dateTestOf({ wrongIf, night: '2027-02-16' })).toEqual({ applies: true, day: '2027-02-12', reached: true, first: true });
    expect(dateTestOf({ wrongIf, night: '2027-02-16', alreadySaid: true })).toEqual({ applies: true, day: '2027-02-12', reached: true, first: false });
  });
  it('does not apply to another kind, or to a date that is not one', () => {
    expect(dateTestOf({ wrongIf: FALLS, night: '2027-02-16' })).toEqual({ applies: false });
    expect(dateTestOf({ wrongIf: { ...wrongIf, value: { date: 'March' } }, night: '2027-02-16' })).toEqual({ applies: false });
    expect(dateTestOf({ wrongIf: null, night: '2027-02-16' })).toEqual({ applies: false });
  });
});

describe('the reports no earlier check recorded (F-1\'s duty: compared against what was recorded, never a fixed window)', () => {
  const counted = [{ symbol: 'DE', as: 'stock' }, { symbol: 'CNH', as: 'peer' }];
  const r = (date, o = {}) => ({ date, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 4.77, epsEstimate: 5.2, ...o });
  // the plan was made on Monday 1 Feb 2027, a market day
  const run = (bySymbol, o = {}) => reportsOf({ counted, earnings: { state: 'read', bySymbol }, night: '2027-02-12', madeSession: '2027-02-01', seen: [], ...o });
  it('a report on or after the market day the plan was made and not after the night, not yet recorded, is new; its figures are earnings per share only', () => {
    const out = run({ DE: { state: 'read', reports: [r('2027-02-11')] }, CNH: { state: 'read', reports: [] } });
    expect(out).toEqual({
      fresh: [{ kind: 'report', id: 'DE|2027-01-31|2027-02-11', symbol: 'DE', as: 'stock', date: '2027-02-11', period: '2027-01-31', timing: 'BeforeMarket', epsActual: 4.77, epsEstimate: 5.2, figures: 'earnings_per_share_only' }],
      waiting: [], gaps: [],
    });
  });
  it('before the plan was made, after the night, or already recorded: not new', () => {
    const both = { DE: { state: 'read', reports: [r('2027-01-29'), r('2027-02-16'), r('2027-02-11')] }, CNH: { state: 'read', reports: [] } };
    expect(run(both, { seen: ['DE|2027-01-31|2027-02-11'] }).fresh).toEqual([]);
    expect(run(both).fresh.map((x) => x.date)).toEqual(['2027-02-11']);
  });
  it('a report on the very day the plan was made is read, as the wake job wakes for it (D-10 of task 3.1)', () => {
    const made = { DE: { state: 'read', reports: [r('2027-02-01')] }, CNH: { state: 'read', reports: [] } };
    expect(run(made).fresh.map((x) => x.date)).toEqual(['2027-02-01']);
    // a plan made on a Saturday was made, to the market, on the next market day: a report on the Friday before is not its
    // own, one on the weekend or the Monday is
    const weekend = { DE: { state: 'read', reports: [r('2027-02-05'), r('2027-02-06', { period: '2026-10-31' }), r('2027-02-08', { period: '2026-07-31' })] }, CNH: { state: 'read', reports: [] } };
    expect(run(weekend, { madeSession: '2027-02-08' }).fresh.map((x) => x.date)).toEqual(['2027-02-08', '2027-02-06']);
    // with no readable day the plan was made, no report is taken as the plan's (said nowhere as "no report": runCheck refuses first)
    expect(run(made, { madeSession: null }).fresh).toEqual([]);
  });
  it('a report moved to a new day is new again: it is named by symbol, period and day', () => {
    const out = run({ DE: { state: 'read', reports: [r('2027-02-12')] }, CNH: { state: 'read', reports: [] } }, { seen: ['DE|2027-01-31|2027-02-10'] });
    expect(out.fresh.map((x) => x.id)).toEqual(['DE|2027-01-31|2027-02-12']);
  });
  it('figures not out: a gap by name, and the report waits (it is not handed on)', () => {
    const out = run({ DE: { state: 'read', reports: [r('2027-02-11', { epsActual: null })] }, CNH: { state: 'read', reports: [r('2027-02-10', { period: '2026-12-31', epsActual: 0.41, epsEstimate: null })] } });
    expect(out.fresh.map((x) => [x.symbol, x.as, x.epsEstimate])).toEqual([['CNH', 'peer', null]]);
    expect(out.waiting.map((x) => x.id)).toEqual(['DE|2027-01-31|2027-02-11']);
    expect(out.gaps).toEqual([{ code: 'figures_not_out', symbol: 'DE', period: '2027-01-31', day: '2027-02-11', reportId: 'DE|2027-01-31|2027-02-11' }]);
    // a figure that is not a number is not out
    for (const epsActual of [undefined, '4.77', NaN]) expect(run({ DE: { state: 'read', reports: [r('2027-02-11', { epsActual })] }, CNH: { state: 'read', reports: [] } }).fresh).toEqual([]);
  });
  it('a symbol that was not read is never "no report": a gap for each, by name', () => {
    expect(run({ DE: { state: 'read', reports: [] }, CNH: { state: 'failed', reason: 'vendor' } }).gaps).toEqual([{ code: 'earnings_not_read', symbol: 'CNH' }]);
    expect(run({ DE: { state: 'read', reports: [] } }).gaps).toEqual([{ code: 'earnings_not_read', symbol: 'CNH' }]);
    expect(reportsOf({ counted, earnings: { state: 'failed' }, night: '2027-02-12', madeSession: '2027-02-01' }).gaps.map((g) => [g.code, g.symbol])).toEqual([['earnings_not_read', 'DE'], ['earnings_not_read', 'CNH']]);
    expect(reportsOf({ counted, earnings: undefined, night: '2027-02-12', madeSession: '2027-02-01' }).gaps).toHaveLength(2);
  });
  it('the three symbols the calendar does not know are a standing gap, whatever the read says of them (R-3)', () => {
    for (const symbol of ['GEF-B', 'MKC-V', 'HEI-A']) {
      const out = reportsOf({ counted: [{ symbol, as: 'stock' }], earnings: { state: 'read', bySymbol: { [symbol]: { state: 'read', reports: [r('2027-02-11')] } } }, night: '2027-02-12', madeSession: '2027-02-01' });
      expect(out).toEqual({ fresh: [], waiting: [], gaps: [{ code: 'earnings_unknown', symbol, reason: 'vendor_code_unknown' }] });
    }
  });
  it('the newest report first', () => {
    const out = run({ DE: { state: 'read', reports: [r('2027-02-09', { period: '2026-10-31' }), r('2027-02-11')] }, CNH: { state: 'read', reports: [r('2027-02-10')] } });
    expect(out.fresh.map((x) => x.date)).toEqual(['2027-02-11', '2027-02-10', '2027-02-09']);
  });
});

describe('the headlines no finished reading has seen', () => {
  const item = (newsId, publishedAt, o = {}) => ({ newsId, title: `Deere (DE) item ${newsId}`, url: `https://finance.example.com/${newsId}`, source: 'finance.example.com', publishedAt, body: null, ...o });
  const run = (items, o = {}) => newsOf({ symbol: 'DE', news: { state: 'read', items }, startDay: '2027-02-01', nowIso: '2027-02-12T12:00:00.000Z', seen: [], ...o });
  it('new: published on or after the start day, not after the check\'s time, and not seen; the newest first', () => {
    const out = run([
      item('a', '2027-02-10T15:00:00Z'), item('b', '2027-02-11T15:00:00Z'), item('seen', '2027-02-11T16:00:00Z'),
      item('early', '2027-01-31T15:00:00Z'), item('late', '2027-02-12T12:00:01Z'), item('startday', '2027-02-01T15:00:00Z'),
    ], { seen: ['seen'] });
    expect(out.fresh.map((i) => i.id)).toEqual(['b', 'a', 'startday']);
    expect(out.known).toEqual(['a', 'b', 'seen', 'early', 'late', 'startday']);
    expect([out.state, out.over, out.gaps]).toEqual(['read', [], []]);
  });
  it('the start day is the US Eastern day: 3:30 AM UTC on 1 Feb is still 31 Jan there', () => {
    expect(run([item('x', '2027-02-01T03:30:00Z')]).fresh).toEqual([]);
    expect(run([item('x', '2027-02-01T05:30:00Z')]).fresh.map((i) => i.publishedDate)).toEqual(['2027-02-01']);
  });
  it('more than twenty: the twenty newest go on, the rest are named as over', () => {
    const many = Array.from({ length: 23 }, (_, k) => item(`n${String(k).padStart(2, '0')}`, `2027-02-${String(2 + (k % 9)).padStart(2, '0')}T${String(10 + Math.floor(k / 9)).padStart(2, '0')}:00:00Z`));
    const out = run(many);
    expect(out.fresh).toHaveLength(20);
    expect(out.over).toHaveLength(3);
    // the three oldest are 2 Feb 10:00, 2 Feb 11:00 and 2 Feb 12:00: n00, n09 and n18
    expect(out.over.map((i) => i.id).sort()).toEqual(['n00', 'n09', 'n18']);
    for (let k = 1; k < out.fresh.length; k += 1) expect(out.fresh[k - 1].publishedAt >= out.fresh[k].publishedAt).toBe(true);
  });
  it('an item with no id, title, link or time is not used; a failed read is a gap by name, never "no news"', () => {
    expect(run([item('', '2027-02-10T15:00:00Z'), item('t', '2027-02-10T15:00:00Z', { title: ' ' }), item('u', '2027-02-10T15:00:00Z', { url: null }), item('d', 'yesterday')])).toMatchObject({ fresh: [], known: [] });
    expect(newsOf({ symbol: 'DE', news: { state: 'failed', reason: 'timeout' }, startDay: '2027-02-01', nowIso: '2027-02-12T12:00:00.000Z' }))
      .toEqual({ state: 'failed', fresh: [], over: [], known: [], gaps: [{ code: 'news_not_read', symbol: 'DE', reason: 'timeout' }] });
    expect(newsOf({ symbol: 'DE', news: null, startDay: '2027-02-01', nowIso: '2027-02-12T12:00:00.000Z' }).gaps).toEqual([{ code: 'news_not_read', symbol: 'DE', reason: 'not_read' }]);
    expect(newsOf({ symbol: 'DE', news: { state: 'read' }, startDay: '2027-02-01', nowIso: '2027-02-12T12:00:00.000Z' }).state).toBe('failed');
  });
  it('a body under 200 characters is no text; one over 8,000 is cut at a word break; the whole length and a hash are kept, never the whole body', () => {
    const short = headlineOf(item('s', '2027-02-10T15:00:00Z', { body: 'x'.repeat(199) }));
    expect([short.body, short.bodyCut, short.bodyLength]).toEqual([null, false, 199]);
    const just = headlineOf(item('j', '2027-02-10T15:00:00Z', { body: 'y'.repeat(200) }));
    expect([just.body.length, just.bodyCut]).toEqual([200, false]);
    const long = headlineOf(item('l', '2027-02-10T15:00:00Z', { body: `${'word '.repeat(1599)}lastwordthatcrossestheline and more` }));
    // 1,599 five-character words are 7,995 characters; the next word would cross 8,000, so the cut is before it.
    // The whole body is those 7,995 and the 35 characters of the tail: 8,030.
    expect([long.body.length, long.bodyCut, long.bodyLength, long.body.endsWith('word')]).toEqual([7994, true, 8030, true]);
    expect(long.bodyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(headlineOf(item('n', '2027-02-10T15:00:00Z')).bodyHash).toBe(null);
    const title = headlineOf(item('t', '2027-02-10T15:00:00Z', { title: `${'title '.repeat(60)}end` }));
    expect(title.title.length).toBeLessThanOrEqual(300);
    expect(title.title.endsWith('title')).toBe(true);
    expect(headlineOf(item('k', '2027-02-10T15:00:00Z'))).toMatchObject({ kind: 'headline', id: 'k', publishedDate: '2027-02-10', source: 'finance.example.com' });
  });
});

describe('the moves: the unusual days, and the three moves side by side (addition 2)', () => {
  const s = (date, close, move, unusual, fund = [141.3, 0.001], market = [702.1, 0.001]) => ({ date, close, move, unusual, fund: { symbol: 'XLI', close: fund[0], move: fund[1] }, market: { symbol: 'SPY', close: market[0], move: market[1] } });
  const sessions = [s('2027-02-09', 500, 0.001, false), s('2027-02-10', 460, -0.08, true, [140, -0.009], [700, -0.003]), s('2027-02-11', 500, 0.087, true), s('2027-02-12', 520, 0.04, false, [142.713, 0.01], [709.121, 0.01])];
  it('the days after the last check whose stored fact says "unusual", the newest first', () => {
    expect(movesOf({ sessions, sinceDay: '2027-02-09', night: '2027-02-12' })).toEqual([
      { kind: 'move', id: 'move:2027-02-11', day: '2027-02-11', move: 0.087, fundSymbol: 'XLI', fundMove: 0.001, marketSymbol: 'SPY', marketMove: 0.001 },
      { kind: 'move', id: 'move:2027-02-10', day: '2027-02-10', move: -0.08, fundSymbol: 'XLI', fundMove: -0.009, marketSymbol: 'SPY', marketMove: -0.003 },
    ]);
    expect(movesOf({ sessions, sinceDay: '2027-02-10', night: '2027-02-12' }).map((m) => m.day)).toEqual(['2027-02-11']);
    expect(movesOf({ sessions, sinceDay: '2027-02-09', night: '2027-02-10' }).map((m) => m.day)).toEqual(['2027-02-10']);
    // "unusual" is the stored fact, exactly true: a large move not marked is not one
    expect(movesOf({ sessions: [s('2027-02-12', 300, -0.4, 'yes'), s('2027-02-11', 300, -0.4, undefined)], sinceDay: '2027-02-09', night: '2027-02-12' })).toEqual([]);
    expect(movesOf({ sessions: null, sinceDay: '2027-02-09', night: '2027-02-12' })).toEqual([]);
  });
  it('the night\'s own move, for a check woken for a move', () => {
    expect(nightMoveOf({ sessions, night: '2027-02-12' })).toMatchObject({ day: '2027-02-12', move: 0.04, fundMove: 0.01, marketMove: 0.01 });
    expect(nightMoveOf({ sessions, night: '2027-02-16' })).toBe(null);
  });
  it('each of the three from its close on the span\'s first day to its close on the night; nothing compared', () => {
    const base = { date: '2027-02-09', close: 500, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } };
    const out = threeMovesOf({ symbol: 'DE', base, sessions, splits: [], night: '2027-02-12' });
    expect(out.from).toBe('2027-02-09');
    expect(out.to).toBe('2027-02-12');
    expect(out.stock).toMatchObject({ symbol: 'DE', fromClose: 500, toClose: 520 });
    expect(out.stock.move).toBeCloseTo(0.04, 10);
    expect(out.fund.move).toBeCloseTo(0.01, 10);
    expect(out.market.move).toBeCloseTo(0.01, 10);
    expect(Object.keys(out).sort()).toEqual(['from', 'fund', 'market', 'stock', 'to']);
  });
  it('an exact split between the two days restates the stock\'s earlier close; one with no ratio leaves its move unsaid', () => {
    const base = { date: '2027-02-09', close: 1000, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } };
    const exact = threeMovesOf({ symbol: 'DE', base, sessions, splits: [{ date: '2027-02-11', kind: 'exact', ratio: 2 }], night: '2027-02-12' });
    // 1,000 before a two-for-one is 500 after it; 520 over 500 is +4%
    expect(exact.stock.fromCloseRestated).toBe(500);
    expect(exact.stock.move).toBeCloseTo(0.04, 10);
    const none = threeMovesOf({ symbol: 'DE', base, sessions, splits: [{ date: '2027-02-11', kind: 'indicated' }], night: '2027-02-12' });
    expect(none.stock).toMatchObject({ move: null, reason: 'split_no_ratio' });
    expect(none.fund.move).toBeCloseTo(0.01, 10);
  });
  it('a close that is missing leaves that move unsaid, with the reason', () => {
    expect(threeMovesOf({ symbol: 'DE', base: null, sessions, splits: [], night: '2027-02-12' })).toMatchObject({ from: null, stock: { move: null, reason: 'no_price' }, fund: { move: null }, market: { move: null } });
    expect(threeMovesOf({ symbol: 'DE', base: { date: '2027-02-09', close: 500 }, sessions: [], splits: [], night: '2027-02-12' }).stock).toMatchObject({ move: null, reason: 'no_price', fromClose: 500, toClose: null });
  });
  it('"over the same closes": a fund or a market symbol that changed between the two days has no move to state', () => {
    const out = threeMovesOf({
      symbol: 'DE', night: '2027-02-12', splits: [],
      base: { date: '2027-02-09', close: 500, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 700 } },
      sessions: [{ date: '2027-02-12', close: 510, fund: { symbol: 'XLK', close: 280 }, market: { symbol: 'SPY', close: 707 } }],
    });
    expect(out.fund).toEqual({ symbol: 'XLK', fromSymbol: 'XLI', fromClose: null, toClose: 280, move: null, reason: 'symbol_changed' });
    expect(out.market).toMatchObject({ symbol: 'SPY', fromClose: 700, toClose: 707 });
    expect(out.market.move).toBeCloseTo(0.01, 10);
  });
  it('the night\'s closes, for the next check to measure from', () => {
    expect(closesOf({ sessions, night: '2027-02-12' })).toEqual({ date: '2027-02-12', close: 520, fund: { symbol: 'XLI', close: 142.713 }, market: { symbol: 'SPY', close: 709.121 } });
    expect(closesOf({ sessions, night: '2027-02-16' })).toBe(null);
    expect(closesOf({ sessions: [{ date: '2027-02-12', close: 520 }], night: '2027-02-12' })).toEqual({ date: '2027-02-12', close: 520, fund: null, market: null });
  });
});

describe('a strained plan\'s paying turns: its first three checks, then every second one', () => {
  it('the row, check by check', () => {
    // strainedChecks is how many checks in the row came before this one
    const row = Array.from({ length: 10 }, (_, before) => paidTurnOf({ state: 'strained', strainedChecks: before }));
    expect(row.map((t) => t.ordinal)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(row.map((t) => t.allowed)).toEqual([true, true, true, false, true, false, true, false, true, false]);
  });
  it('a plan never rests two checks running: after a rest the next check pays, whatever its number in the row', () => {
    // a gap leaves the count where it was, so without this a lasting gap would hold a plan on its rest turn for good
    expect(paidTurnOf({ state: 'strained', strainedChecks: 3 }, { restedLast: true })).toEqual({ allowed: true, ordinal: 4 });
    expect(paidTurnOf({ state: 'strained', strainedChecks: 5 }, { restedLast: true })).toEqual({ allowed: true, ordinal: 6 });
    expect(paidTurnOf({ state: 'strained', strainedChecks: 3 }, { restedLast: false })).toEqual({ allowed: false, ordinal: 4 });
    for (const restedLast of [undefined, null, 1, 'true']) expect(paidTurnOf({ state: 'strained', strainedChecks: 3 }, { restedLast }).allowed, String(restedLast)).toBe(false);
  });
  it('a plan that is not strained always may; a count that is not one reads as none', () => {
    for (const state of ['holding', 'not_checked', 'broken', undefined]) expect(paidTurnOf({ state, strainedChecks: 3 })).toEqual({ allowed: true, ordinal: null });
    for (const strainedChecks of [undefined, null, -1, 2.5, '3']) expect(paidTurnOf({ state: 'strained', strainedChecks })).toEqual({ allowed: true, ordinal: 1 });
  });
});

describe('the gaps as ruled (ruling 8)', () => {
  it('the table, gap by gap, written by hand', () => {
    const table = {
      news_not_read: [true, true], figures_not_out: [true, true], prices_not_in: [true, true], earnings_not_read: [true, true], reading_not_finished: [true, true],
      budget: [true, false], paused: [true, false],
      // too many reservations open at once: the budget's, but it clears in minutes, so the check is tried again
      budget_busy: [true, true],
      // an unusual move whose fund's or market's move is not stored: recorded, never the result (ruling 2 on session 1)
      moves_not_stored: [false, false],
      // the price test cannot run: the result is a gap (said once, check.js), nothing is brought forward
      price_level_unset: [true, false], price_not_trusted: [true, false], price_split_no_ratio: [true, false], price_splits_unknown: [true, false], calendar_short: [true, false],
      // a reading given up after three failures on the same things (ruling 11 on session 1): shown once, never brought forward
      reading_given_up: [true, false],
      earnings_unknown: [false, false], price_missing_day: [false, false],
      // a fund's own split inside the stretch, or no answer whether it had one: that side is not known (25 Dec 2026)
      fund_own_split: [false, false], fund_split_unknown: [false, false],
    };
    expect(Object.fromEntries(Object.entries(GAPS).map(([code, g]) => [code, [g.result, g.forward]]))).toEqual(table);
    // every gap with a line is in the order the line is chosen by; the gaps with no line are these, by name
    expect(Object.entries(GAPS).filter(([, g]) => g.line !== null).map(([code]) => code).sort()).toEqual([...GAP_LINE_ORDER].sort());
    expect(Object.entries(GAPS).filter(([, g]) => g.line === null).map(([code]) => code).sort()).toEqual(['earnings_unknown', 'fund_own_split', 'fund_split_unknown', 'moves_not_stored', 'price_missing_day']);
    // every gap that can be the result has a line: no update is ever without one (ruling 8 on session 1)
    for (const [code, g] of Object.entries(GAPS)) if (g.result) expect(g.line, code).not.toBe(null);
    // each gap's line, written by hand
    expect(Object.fromEntries(Object.entries(GAPS).filter(([, g]) => g.line !== null).map(([code, g]) => [code, g.line]))).toEqual({
      news_not_read: 'gap_news', figures_not_out: 'gap_figures', prices_not_in: 'gap_prices', budget: 'gap_budget', paused: 'gap_paused',
      budget_busy: 'gap_reading', earnings_not_read: 'gap_reading', reading_not_finished: 'gap_reading', reading_given_up: 'gap_reading_short',
      price_split_no_ratio: 'price_test_stopped', price_not_trusted: 'price_test_stopped',
      price_splits_unknown: 'price_test_not_run', price_level_unset: 'price_test_not_run', calendar_short: 'price_test_not_run',
    });
    // nothing that is not a result is ever brought forward
    for (const [code, g] of Object.entries(GAPS)) if (!g.result) expect(g.forward, code).toBe(false);
  });
  const DE_FIGURES = { code: 'figures_not_out', symbol: 'DE', reportId: 'DE|2027-01-31|2027-02-11' };
  const CNH_FIGURES = { code: 'figures_not_out', symbol: 'CNH', reportId: 'CNH|2026-12-31|2027-02-16' };
  it('each gap is named by its code, its symbol and its report', () => {
    expect(gapKeyOf(DE_FIGURES)).toBe('figures_not_out|DE|DE|2027-01-31|2027-02-11');
    expect(gapKeyOf({ code: 'news_not_read', symbol: 'DE' })).toBe('news_not_read|DE|');
    expect(gapKeyOf({ code: 'reading_not_finished' })).toBe('reading_not_finished||');
  });
  it('a gap that can heal brings the next check forward, and its own count goes up', () => {
    const ruledGap = { ...DE_FIGURES, result: true, forward: true, standing: false, run: 1 };
    expect(gapsRuledOf([DE_FIGURES], { gapRuns: {} })).toEqual({
      gaps: [ruledGap], isGapResult: true, forward: true, gapRuns: { 'figures_not_out|DE|DE|2027-01-31|2027-02-11': 1 }, lineGap: ruledGap, resultGap: ruledGap,
    });
    expect(gapsRuledOf([{ code: 'news_not_read', symbol: 'DE' }], { gapRuns: { 'news_not_read|DE|': 2 } })).toMatchObject({ forward: true, gapRuns: { 'news_not_read|DE|': 3 }, isGapResult: true });
  });
  it('after three in a row a gap brings nothing forward; figures that never came stand, a failed read is still the result', () => {
    const runs = { [gapKeyOf(DE_FIGURES)]: 3, 'news_not_read|DE|': 3 };
    const spent = gapsRuledOf([DE_FIGURES, { code: 'news_not_read', symbol: 'DE' }], { gapRuns: runs });
    expect(spent.gaps.map((g) => [g.code, g.result, g.forward, g.standing, g.run])).toEqual([['figures_not_out', false, false, true, 3], ['news_not_read', true, false, false, 3]]);
    expect([spent.forward, spent.gapRuns, spent.isGapResult, spent.lineGap.code]).toEqual([false, runs, true, 'news_not_read']);
    expect(gapsRuledOf([DE_FIGURES], { gapRuns: runs })).toMatchObject({ forward: false, isGapResult: false, lineGap: null, resultGap: null });
    expect(gapsRuledOf([DE_FIGURES], { gapRuns: { [gapKeyOf(DE_FIGURES)]: 7 } })).toMatchObject({ forward: false, gapRuns: { [gapKeyOf(DE_FIGURES)]: 7 } });
  });
  it('each gap has its own three: one report whose figures never came does not use up the checks owed to another', () => {
    const both = gapsRuledOf([DE_FIGURES, CNH_FIGURES], { gapRuns: { [gapKeyOf(DE_FIGURES)]: 3 } });
    expect(both.gaps.map((g) => [g.symbol, g.result, g.forward, g.run])).toEqual([['DE', false, false, 3], ['CNH', true, true, 1]]);
    expect([both.forward, both.isGapResult, both.lineGap.symbol]).toEqual([true, true, 'CNH']);
    expect(both.gapRuns).toEqual({ [gapKeyOf(DE_FIGURES)]: 3, [gapKeyOf(CNH_FIGURES)]: 1 });
    // a different gap on the same stock is its own gap too
    expect(gapsRuledOf([{ code: 'news_not_read', symbol: 'DE' }], { gapRuns: { [gapKeyOf(DE_FIGURES)]: 3 } })).toMatchObject({ forward: true, gapRuns: { 'news_not_read|DE|': 1 } });
  });
  it('a gap that is gone starts again from none; a gap that cannot heal never moves the schedule and keeps no count', () => {
    expect(gapsRuledOf([], { gapRuns: { 'news_not_read|DE|': 3 } })).toEqual({ gaps: [], isGapResult: false, forward: false, gapRuns: {}, lineGap: null, resultGap: null });
    expect(gapsRuledOf([{ code: 'budget' }], { gapRuns: { 'news_not_read|DE|': 2 } })).toMatchObject({ isGapResult: true, forward: false, gapRuns: {}, lineGap: { code: 'budget', run: null } });
    expect(gapsRuledOf([{ code: 'earnings_unknown' }, { code: 'price_missing_day' }])).toMatchObject({ isGapResult: false, forward: false, gapRuns: {}, lineGap: null, resultGap: null, gaps: [{ standing: true }, { standing: true }] });
  });
  it('a price test that cannot run is the result and has the line, ahead of any other gap, until it has been said; once said it is standing (ruling 2 on session 1)', () => {
    expect(PRICE_TEST_STOPS).toEqual(['price_split_no_ratio', 'price_not_trusted', 'price_splits_unknown', 'price_level_unset', 'calendar_short']);
    for (const code of PRICE_TEST_STOPS) {
      expect(gapsRuledOf([{ code, symbol: 'DE' }]), code).toMatchObject({ isGapResult: true, forward: false, lineGap: { code }, resultGap: { code }, gaps: [{ result: true, forward: false, standing: false }] });
      // said by an earlier check for the same cause: recorded, not the result, no line
      expect(gapsRuledOf([{ code, symbol: 'DE', said: true }]), code).toMatchObject({ isGapResult: false, forward: false, lineGap: null, resultGap: null, gaps: [{ code, result: false, forward: false, standing: true }] });
    }
    // it is said on the first check that meets it, whatever else is a gap that night; the other gap still brings the check forward
    expect(gapsRuledOf([{ code: 'news_not_read', symbol: 'DE' }, { code: 'price_split_no_ratio', symbol: 'DE' }])).toMatchObject({ isGapResult: true, forward: true, lineGap: { code: 'price_split_no_ratio' }, resultGap: { code: 'price_split_no_ratio' } });
    // once said, the other gap is the result and has the line
    expect(gapsRuledOf([{ code: 'price_split_no_ratio', symbol: 'DE', said: true }, { code: 'news_not_read', symbol: 'DE' }])).toMatchObject({ isGapResult: true, forward: true, lineGap: { code: 'news_not_read' }, resultGap: { code: 'news_not_read' } });
    // `said` is the price test's alone to hand in: on a gap that is never the result it changes nothing
    expect(gapsRuledOf([{ code: 'earnings_unknown', said: true }])).toMatchObject({ isGapResult: false, gaps: [{ standing: true }] });
  });
  it('the line a gap is said with: a cause that lasts, any other cause; the list that was not read is not a lasting cause', () => {
    expect(gapLineCodeOf({ code: 'price_split_no_ratio' })).toBe('price_test_stopped');
    expect(gapLineCodeOf({ code: 'price_not_trusted', kind: 'stock_dividend_likely' })).toBe('price_test_stopped');
    expect(gapLineCodeOf({ code: 'price_not_trusted', kind: null })).toBe('price_test_stopped');
    expect(gapLineCodeOf({ code: 'price_not_trusted', kind: 'list_not_read' })).toBe('price_test_not_run');
    for (const code of ['price_splits_unknown', 'price_level_unset', 'calendar_short']) expect(gapLineCodeOf({ code }), code).toBe('price_test_not_run');
    expect([gapLineCodeOf({ code: 'news_not_read' }), gapLineCodeOf({ code: 'reading_given_up' }), gapLineCodeOf({ code: 'moves_not_stored' })]).toEqual(['gap_news', 'gap_reading_short', null]);
    // the cause the next check compares: the gap's code, and for the list whether it was read
    expect([priceStopCauseOf({ code: 'price_split_no_ratio' }), priceStopCauseOf({ code: 'price_not_trusted', kind: 'stock_dividend_likely' }), priceStopCauseOf({ code: 'price_not_trusted', kind: 'list_not_read' })])
      .toEqual(['price_split_no_ratio', 'price_not_trusted', 'price_not_trusted:list_not_read']);
  });
  it('a move with a part that is not stored is never the result', () => {
    expect(gapsRuledOf([{ code: 'moves_not_stored', symbol: 'DE' }])).toMatchObject({ isGapResult: false, forward: false, lineGap: null, resultGap: null, gaps: [{ result: false, forward: false, standing: true, run: null }] });
  });
  it('when two gaps could be the line, the earlier in the order is said', () => {
    expect(gapsRuledOf([{ code: 'reading_not_finished' }, { code: 'budget' }, { code: 'prices_not_in' }, { code: 'figures_not_out' }]).lineGap.code).toBe('figures_not_out');
    expect(gapsRuledOf([{ code: 'paused' }, { code: 'budget' }]).lineGap.code).toBe('budget');
    // a reading given up is said once, by the check that shows its things: ahead of every gap that is said again
    expect(gapsRuledOf([{ code: 'reading_not_finished' }, { code: 'reading_given_up' }]).lineGap.code).toBe('reading_given_up');
    expect(gapsRuledOf([{ code: 'news_not_read' }, { code: 'reading_given_up' }]).lineGap.code).toBe('reading_given_up');
    expect(gapsRuledOf([{ code: 'reading_given_up' }, { code: 'price_split_no_ratio' }]).lineGap.code).toBe('price_split_no_ratio');
    expect(GAP_LINE_ORDER).toEqual([
      'price_split_no_ratio', 'price_not_trusted', 'price_splits_unknown', 'price_level_unset', 'calendar_short', 'reading_given_up',
      'news_not_read', 'figures_not_out', 'prices_not_in', 'budget', 'paused', 'budget_busy', 'earnings_not_read', 'reading_not_finished',
    ]);
  });
  it('a night stopped at an earlier step of the price test cannot tell whether a later step\'s cause still lasts', () => {
    const LIST = 'price_not_trusted:list_not_read';
    // the steps in the test's own order: the level, the "not trusted" list, the calendar, the splits
    const hidden = (met, before) => priceStopHides(met, before);
    // the list not read: it never saw a listed span, the calendar or a split
    expect(['price_not_trusted', 'calendar_short', 'price_splits_unknown', 'price_split_no_ratio'].map((b) => hidden(LIST, b))).toEqual([true, true, true, true]);
    // it did get past the level: a level that was unset is known to be set now
    expect([hidden(LIST, 'price_level_unset'), hidden(LIST, LIST)]).toEqual([false, false]);
    // a level that is unset hides everything after it; a listed span and a short calendar hide the splits
    expect([LIST, 'price_not_trusted', 'calendar_short', 'price_split_no_ratio'].map((b) => hidden('price_level_unset', b))).toEqual([true, true, true, true]);
    expect([hidden('price_not_trusted', 'price_split_no_ratio'), hidden('calendar_short', 'price_splits_unknown'), hidden('price_not_trusted', 'calendar_short')]).toEqual([true, true, true]);
    // a later step's stop has passed the earlier ones: their causes are known to be gone
    expect([hidden('price_split_no_ratio', 'price_not_trusted'), hidden('price_split_no_ratio', LIST), hidden('calendar_short', 'price_not_trusted'), hidden('price_not_trusted', LIST), hidden('price_not_trusted', 'price_level_unset')]).toEqual([false, false, false, false, false]);
    // the two split causes are the same step: one does not hide the other, and the same cause is the same
    expect([hidden('price_splits_unknown', 'price_split_no_ratio'), hidden('price_split_no_ratio', 'price_split_no_ratio')]).toEqual([false, false]);
  });
  it('an unusual move an earlier check gave up reading is not new again', () => {
    const sessions = [{ date: '2027-02-10', close: 500, move: 0.08, unusual: true }, { date: '2027-02-11', close: 460, move: -0.08, unusual: true }];
    expect(movesOf({ sessions, sinceDay: '2027-02-09', night: '2027-02-11' }).map((m) => m.id)).toEqual(['move:2027-02-11', 'move:2027-02-10']);
    expect(movesOf({ sessions, sinceDay: '2027-02-09', night: '2027-02-11', seen: ['move:2027-02-10'] }).map((m) => m.id)).toEqual(['move:2027-02-11']);
    expect(movesOf({ sessions, sinceDay: '2027-02-09', night: '2027-02-11', seen: [] }).map((m) => m.id)).toEqual(['move:2027-02-11', 'move:2027-02-10']);
  });
  it('a count that is not one reads as none', () => {
    for (const n of [undefined, null, -2, 1.5, '3']) expect(gapsRuledOf([{ code: 'news_not_read' }], { gapRuns: { 'news_not_read||': n } })).toMatchObject({ forward: true, gapRuns: { 'news_not_read||': 1 } });
    for (const gapRuns of [undefined, null, 3, 'x', []]) expect(gapsRuledOf([{ code: 'news_not_read' }], { gapRuns })).toMatchObject({ forward: true, gapRuns: { 'news_not_read||': 1 } });
  });
});
