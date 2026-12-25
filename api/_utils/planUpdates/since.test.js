// api/_utils/planUpdates/since.test.js
//
// Part E, the price since following: the day it counts from (held equal to the check's own rule through the real job),
// the percent (exact, rounded once), and when the line is withheld.

import { describe, it, expect } from 'vitest';
import { followedPlan } from '../factSheet/__fixtures__/stored.js';
import { NIGHT, checkDbOf, runAt, seedOf } from '../planChecks/__fixtures__/checkNight.js';
import { FUND_LEFT_OUT, PRICE_WITHHELD } from './model.js';
import { baseDayOf, sinceOf, startDayOf, tenthsOf, tenthsText } from './since.js';
import { historyOf, nightCloseIsoOf, sessionsBack } from './source.js';

describe('the percent: exact on the closes\' own digits, rounded once, half away from zero', () => {
  it.each([
    [20, 20.05, 3], // 0.25 percent: a half, away from zero
    [20, 19.95, -3], // and the same below
    [20, 20.09, 5], // 0.45 percent: a half that floats land under
    [20, 12.01, -400], // 39.95 percent down: a half that Math.round sends toward zero
    [100, 101.84, 18],
    [100, 90.6, -94],
    [472.75, 490.02, 37], // 3.653 percent
    [161.54, 165.98, 27], // 2.748 percent
    [4.77, 2.2, -539], // 53.878 percent down
    [2.2, 4.77, 1168], // 116.818 percent up
    [50, 50, 0],
    [0.3, 0.30000000000000004, 0],
    [1000, 1000.49, 0], // 0.049 percent
    [1000, 1000.5, 1], // 0.05 percent: a half
    [1000, 999.5, -1],
  ])('%s to %s is %s tenths', (from, to, tenths) => {
    expect(tenthsOf(from, to)).toBe(tenths);
  });
  it('the trap is real: worked out in floats, 20 to 20.09 lands under the half, and 20 to 12.01 is rounded toward zero', () => {
    expect(Math.round(((20.09 - 20) / 20) * 1000)).toBe(4);
    expect(tenthsOf(20, 20.09)).toBe(5);
    expect(Math.round(((12.01 - 20) / 20) * 1000)).toBe(-399);
    expect(tenthsOf(20, 12.01)).toBe(-400);
  });
  it.each([[0, 5], [5, 0], [-1, 5], [5, -1], [NaN, 5], [5, Infinity], ['5', 6], [null, 6], [1e21, 5], [5, 1e-7]])('%s to %s is no figure', (from, to) => {
    expect(tenthsOf(from, to)).toBeNull();
  });
  it.each([[18, '+1.8'], [-94, '-9.4'], [0, '0.0'], [3, '+0.3'], [-5, '-0.5'], [1234, '+123.4'], [100, '+10.0'], [-1000, '-100.0']])('%s tenths reads %s', (tenths, text) => {
    expect(tenthsText(tenths)).toBe(text);
  });
});

describe('the day it counts from: the last market day whose close the follow had seen', () => {
  const sessions = sessionsBack(NIGHT, Infinity); // the newest first
  it('a follow at the close\'s own instant has seen it; one millisecond before has not', { timeout: 30_000 }, () => {
    let rows = 0;
    for (const [i, d] of sessions.slice(0, 120).entries()) {
      const close = Date.parse(nightCloseIsoOf(d));
      expect(baseDayOf({ createdAt: new Date(close).toISOString(), sessions }), d).toBe(d);
      expect(baseDayOf({ createdAt: new Date(close + 1).toISOString(), sessions }), d).toBe(d);
      expect(baseDayOf({ createdAt: new Date(close - 1).toISOString(), sessions }), d).toBe(sessions[i + 1]);
      rows += 1;
    }
    expect(rows).toBe(120);
  });
  it('a weekend follow counts from Friday; a follow before the first kept day, and a time that is none, from nothing', () => {
    expect(baseDayOf({ createdAt: '2026-12-12T15:00:00.000Z', sessions })).toBe('2026-12-11');
    expect(baseDayOf({ createdAt: '2026-12-13T23:59:59.999Z', sessions })).toBe('2026-12-11');
    expect(baseDayOf({ createdAt: '2026-12-14T14:29:00.000Z', sessions })).toBe('2026-12-11');
    expect(baseDayOf({ createdAt: '2020-01-01T00:00:00.000Z', sessions })).toBeNull();
    for (const bad of [null, undefined, '', 'yesterday', 17]) expect(baseDayOf({ createdAt: bad, sessions })).toBeNull();
    expect(baseDayOf({ createdAt: '2026-12-12T15:00:00.000Z', sessions: null })).toBeNull();
  });
  // The rule is the check's own (planChecks/run.js), written again here because no player's route may load the nightly
  // job. The real job runs a first check for a plan followed at each of these times, and the day its record keeps as the
  // start of the moves is the day this file answers (the plan thread's ruling of 24 Dec 2026, answer 17).
  it('held equal to the check\'s own, through the real job, over a grid of follow times', { timeout: 60_000 }, async () => {
    const GRID = [
      '2026-12-07T15:00:00.000Z', // a Monday, midday
      '2026-12-09T20:59:59.999Z', // one millisecond before Wednesday's close
      '2026-12-09T21:00:00.000Z', // at it
      '2026-12-09T21:00:00.001Z', // one after
      '2026-12-10T03:00:00.000Z', // overnight
      '2026-12-10T14:30:00.000Z', // Thursday's open
      '2026-12-11T20:00:00.000Z', // the fixture's own: Friday, an hour before the close
      '2026-12-11T21:00:00.000Z', // Friday's close
      '2026-12-12T15:00:00.000Z', // Saturday
      '2026-12-13T23:00:00.000Z', // Sunday night
      '2026-12-14T14:29:00.000Z', // Monday, before the open
      '2026-12-15T20:59:59.999Z',
      '2026-12-16T21:00:00.000Z',
    ];
    const seen = [];
    for (const createdAt of GRID) {
      const plan = followedPlan({ createdAt });
      const db = checkDbOf(seedOf({ plan }));
      await runAt(db);
      const checks = Object.values(db.all('ideaChecks'));
      const start = checks[0]?.record?.inputs?.prices?.start ?? null;
      if (start === null) continue;
      seen.push(createdAt);
      expect(baseDayOf({ createdAt, sessions }), createdAt).toBe(start.date);
    }
    // every follow time of the grid was checked by the job and compared: none slipped by with no check
    expect(seen).toEqual(GRID);
    // and the days differ across the grid, so the comparison is of more than one answer
    expect(new Set(GRID.map((createdAt) => baseDayOf({ createdAt, sessions }))).size).toBeGreaterThanOrEqual(6);
  });
});

// The pattern's replay takes "the night the plan came in" from here (monitoring in tabs, the server half, Part E): the
// price line's own first day, worked out from the plan alone.
describe('the same day from the plan alone, with no list of market days handed in', () => {
  it('equal to the rule above at each close of half a year, one millisecond either side of it, and between closes', { timeout: 30_000 }, () => {
    const sessions = sessionsBack(NIGHT, Infinity);
    const seen = new Set();
    for (const d of sessions.slice(0, 120)) {
      const close = Date.parse(nightCloseIsoOf(d));
      for (const at of [close - 1, close, close + 1, close + 9 * 3_600_000, close + 40 * 3_600_000]) {
        const createdAt = new Date(at).toISOString();
        if (createdAt.slice(0, 10) > NIGHT) continue; // the list handed in ends there
        const day = startDayOf({ createdAt });
        expect(day, createdAt).toBe(baseDayOf({ createdAt, sessions }));
        seen.add(day);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(120);
  });
  it.each([
    ['this evening, before any job has decided the night', '2026-12-24T22:00:00.000Z', '2026-12-24'],
    ['on Christmas Day', '2026-12-25T18:00:00.000Z', '2026-12-24'],
    ['on a half day, after its early close', '2026-12-24T18:00:00.000Z', '2026-12-24'],
    ['on a half day, before it', '2026-12-24T17:59:59.999Z', '2026-12-23'],
    ['on the first Monday of a year, before the close', '2027-01-04T20:00:00.000Z', '2026-12-31'],
    ['after the last close the market calendar holds', '2027-12-31T21:00:00.000Z', '2027-12-31'],
    ['a few days after its end', '2028-01-05T15:00:00.000Z', '2027-12-31'],
  ])('a plan followed %s', (_what, createdAt, day) => {
    expect(startDayOf({ createdAt })).toBe(day);
  });
  it('none for a plan whose time cannot be read, and for one followed long after the calendar\'s end', () => {
    for (const plan of [null, undefined, {}, { createdAt: null }, { createdAt: 'last week' }, { createdAt: '2028-03-01T15:00:00.000Z' }]) expect(startDayOf(plan)).toBeNull();
  });
});

describe('the line: shown, or withheld and why', () => {
  const BASE = '2026-12-10';
  const SPAN = ['2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16'];
  const bar = (date, close) => ({ date, open: close, high: close, low: close, close, volume: 1_000_000, adjustedClose: close, fetchedAt: `${date}T22:00:00.000Z` });
  const closesOf = (symbol, closes, splits = []) => historyOf({ symbol, bars: Object.entries(closes).map(([d, c]) => bar(d, c)), splits });
  const quietNight = () => ({ splits: { held: true, splits: [], rejected: [] } });
  const nightsOf = (over = {}) => new Map([BASE, ...SPAN].map((d) => [d, Object.hasOwn(over, d) ? over[d] : quietNight()]));
  // 20 to 20.09: the half that floats land under (the rows above), carried through the whole line
  const STOCK = { [BASE]: 20, '2026-12-11': 20.4, '2026-12-14': 20.2, '2026-12-15': 20.6, '2026-12-16': 20.09 };
  const FUND = { [BASE]: 100, '2026-12-11': 100.5, '2026-12-14': 101, '2026-12-15': 101.2, '2026-12-16': 101.84 };
  const ask = (over = {}) => sinceOf({ baseDay: BASE, span: SPAN, history: closesOf('DE', STOCK), fundSymbol: 'XLI', fundHistory: closesOf('XLI', FUND), nights: nightsOf(), ...over });

  it('shown: both percents, from the base day through the newest night with the stock\'s bar', () => {
    expect(ask()).toEqual({ state: 'shown', from: BASE, through: '2026-12-16', stock: { tenths: 5 }, fund: { symbol: 'XLI', tenths: 18 }, fundLeftOut: null, series: expect.any(Array) });
  });
  it('the newest night the stock has a bar on is where it runs to, though later nights are decided', () => {
    const { '2026-12-16': _last, ...shorter } = STOCK;
    expect(ask({ history: closesOf('DE', shorter) })).toEqual({ state: 'shown', from: BASE, through: '2026-12-15', stock: { tenths: 30 }, fund: { symbol: 'XLI', tenths: 12 }, fundLeftOut: null, series: expect.any(Array) });
    // and a split on a night after that one is not across the line
    expect(ask({ history: closesOf('DE', shorter), nights: nightsOf({ '2026-12-16': { splits: { held: true, splits: [], rejected: ['DE'] } } }) }).state).toBe('shown');
  });
  it('the fund is left out, and the stock\'s percent stands alone, when it has no fund or the fund has no bar on either day', () => {
    expect(ask({ fundSymbol: null, fundHistory: null })).toEqual({ state: 'shown', from: BASE, through: '2026-12-16', stock: { tenths: 5 }, fund: null, fundLeftOut: 'no_fund', series: expect.any(Array) });
    const { [BASE]: _first, ...noBase } = FUND;
    expect(ask({ fundHistory: closesOf('XLI', noBase) })).toMatchObject({ state: 'shown', fund: null, fundLeftOut: 'no_price' });
    const { '2026-12-16': _last, ...noLast } = FUND;
    expect(ask({ fundHistory: closesOf('XLI', noLast) })).toMatchObject({ state: 'shown', stock: { tenths: 5 }, fund: null, fundLeftOut: 'no_price' });
    expect(ask({ fundHistory: null })).toMatchObject({ state: 'shown', fund: null, fundLeftOut: 'no_price' });
    for (const out of FUND_LEFT_OUT) expect(['no_fund', 'no_price']).toContain(out);
  });
  it.each([
    ['no day to count from', { baseDay: null }, 'no_price'],
    ['a day that is none', { baseDay: 'Dec 10' }, 'no_price'],
    ['no night decided after it', { span: [] }, 'starts_later'],
    ['only nights on or before it', { span: ['2026-12-09', BASE] }, 'starts_later'],
    ['no bar of the stock on the base day', { history: closesOf('DE', { '2026-12-11': 20.4, '2026-12-16': 20.09 }) }, 'no_price'],
    ['no bar of the stock after it', { history: closesOf('DE', { [BASE]: 20 }) }, 'starts_later'],
    ['no history at all', { history: null }, 'no_price'],
    ['a close that is no figure', { history: closesOf('DE', { ...STOCK, '2026-12-16': 1e21 }) }, 'no_price'],
  ])('withheld: %s', (_what, over, why) => {
    expect(ask(over)).toEqual({ state: 'withheld', why });
    expect(PRICE_WITHHELD).toContain(why);
  });
  it('withheld across a split of the stock: a stored one, one the night\'s file names with no ratio kept, one the file could not read', () => {
    expect(ask({ history: closesOf('DE', STOCK, [{ date: '2026-12-14', ratio: 2 }]) })).toEqual({ state: 'withheld', why: 'split_since' });
    expect(ask({ nights: nightsOf({ '2026-12-15': { splits: { held: true, splits: [{ symbol: 'DE', date: '2026-12-15' }], rejected: [] } } }) })).toEqual({ state: 'withheld', why: 'split_since' });
    expect(ask({ nights: nightsOf({ '2026-12-16': { splits: { held: true, splits: [], rejected: ['DE'] } } }) })).toEqual({ state: 'withheld', why: 'split_since' });
  });
  it('withheld across a split of the fund too: one percent beside a restated other would mislead', () => {
    expect(ask({ fundHistory: closesOf('XLI', FUND, [{ date: '2026-12-11', ratio: 2 }]) })).toEqual({ state: 'withheld', why: 'split_since' });
    expect(ask({ nights: nightsOf({ '2026-12-14': { splits: { held: true, splits: [], rejected: ['XLI'] } } }) })).toEqual({ state: 'withheld', why: 'split_since' });
    // a fund that is left out has no say: its split does not withhold the stock's own percent
    const { '2026-12-16': _last, ...noLast } = FUND;
    expect(ask({ fundHistory: closesOf('XLI', noLast, [{ date: '2026-12-11', ratio: 2 }]) })).toMatchObject({ state: 'shown', fund: null, fundLeftOut: 'no_price' });
  });
  it('withheld when a night of the span has no answer on splits: "no split" cannot be said of it', () => {
    expect(ask({ nights: nightsOf({ '2026-12-14': null }) })).toEqual({ state: 'withheld', why: 'split_not_known' });
    expect(ask({ nights: null })).toEqual({ state: 'withheld', why: 'split_not_known' });
    expect(ask({ nights: nightsOf({ '2026-12-15': { splits: null } }) })).toEqual({ state: 'withheld', why: 'split_not_known' });
    // a known split outranks an unknown night
    expect(ask({ nights: nightsOf({ '2026-12-11': null, '2026-12-16': { splits: { held: true, splits: [], rejected: ['DE'] } } }) })).toEqual({ state: 'withheld', why: 'split_since' });
  });
  it('withheld when only ONE of the two has no answer on a night: the stock alone, and the fund alone (review UP8-1)', () => {
    // a night answered by the ratio check: each stock it could not check is named, and only those have no answer
    const ratioNight = (unknown) => ({ splits: { by: 'ratio_check', scan: { indicated: [], unknown } } });
    const on = (unknown, over = {}) => ask({ nights: nightsOf({ '2026-12-14': ratioNight(unknown) }), ...over });
    // the control: a night that answers for both shows the line, whatever it could not check elsewhere
    expect(on([]).state).toBe('shown');
    expect(on(['CAT']).state).toBe('shown');
    expect(on(['DE'])).toEqual({ state: 'withheld', why: 'split_not_known' });
    expect(on(['XLI'])).toEqual({ state: 'withheld', why: 'split_not_known' });
    // a fund that is left out has no say here either: its night with no answer does not withhold the stock's own percent
    expect(on(['XLI'], { fundSymbol: null, fundHistory: null })).toMatchObject({ state: 'shown', fund: null });
  });
  // Monitoring in tabs, the server half, Part C.
  describe('the same line day by day', () => {
    const lineOf = (over) => ask(over).series.map((d) => [d.day, d.stock, d.fund]);
    it('one entry a market day from the day it counts from, in tenths, each against the first close', () => {
      // 20.4 is 2 percent up, 20.2 is 1, 20.6 is 3, and 20.09 the half that floats land under
      expect(lineOf()).toEqual([[BASE, 0, 0], ['2026-12-11', 20, 5], ['2026-12-14', 10, 10], ['2026-12-15', 30, 12], ['2026-12-16', 5, 18]]);
    });
    it('its last entry is the two figures, whatever the line runs over', () => {
      const { '2026-12-16': _last, ...shorter } = STOCK;
      const { '2026-12-14': _middle, ...holed } = STOCK;
      const { [BASE]: _first, ...noBase } = FUND;
      const worlds = [{}, { history: closesOf('DE', shorter) }, { history: closesOf('DE', holed) }, { fundHistory: closesOf('XLI', noBase) }, { fundSymbol: null, fundHistory: null }, { span: SPAN.slice(0, 1) }];
      for (const over of worlds) {
        const line = ask(over);
        expect(line.series.at(-1), JSON.stringify(Object.keys(over))).toEqual({ day: line.through, stock: line.stock.tenths, fund: line.fund?.tenths ?? null });
        expect(line.series[0]).toEqual({ day: line.from, stock: 0, fund: line.fund === null ? null : 0 });
      }
    });
    it('a day with no bar is there with no figure: the stock\'s, the fund\'s, each alone', () => {
      const { '2026-12-14': _s, ...stock } = STOCK;
      const { '2026-12-11': _f, ...fund } = FUND;
      expect(lineOf({ history: closesOf('DE', stock), fundHistory: closesOf('XLI', fund) })).toEqual([[BASE, 0, 0], ['2026-12-11', 20, null], ['2026-12-14', null, 10], ['2026-12-15', 30, 12], ['2026-12-16', 5, 18]]);
    });
    it('a fund left out of the line is in no entry, though it has bars on most of its days', () => {
      const { [BASE]: _first, ...noBase } = FUND;
      const { '2026-12-16': _last, ...noLast } = FUND;
      for (const left of [noBase, noLast]) expect(lineOf({ fundHistory: closesOf('XLI', left) }).map(([, , f]) => f)).toEqual([null, null, null, null, null]);
    });
    it('withheld with them: no line, no entries', () => {
      expect(ask({ history: closesOf('DE', STOCK, [{ date: '2026-12-14', ratio: 2 }]) })).toEqual({ state: 'withheld', why: 'split_since' });
    });
  });
  it('a split on the base day itself is not across the line: that day\'s close is already after it', () => {
    expect(ask({ history: closesOf('DE', STOCK, [{ date: BASE, ratio: 2 }]) }).state).toBe('shown');
    expect(ask({ nights: nightsOf({ [BASE]: null }) }).state).toBe('shown');
  });
});
