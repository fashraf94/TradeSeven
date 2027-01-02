// api/_utils/planTracking/inputs.test.js
//
// FROM WHAT IS STORED TO WHAT THE MODEL READS: the few fields of a plan, the days whose nightly prices are in, each day's
// raw open and close, and the days a raw price cannot be used on (the pattern scan's own rule for following a case).

import { describe, it, expect } from 'vitest';
import { LINE_WHY } from './constants.js';
import { breaksOf, planPartOf, pricesOf, throughOf } from './inputs.js';
import { historyOf } from './source.js';

const SPAN = ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-11'];
const HELD = { held: true, rejected: [], splits: [] };
const nightsOf = (over = {}) => new Map(SPAN.map((d) => [d, Object.hasOwn(over, d) ? over[d] : { status: 'complete', splits: HELD }]));
const barsOf = (days, price = 41.37) => days.map((date) => ({ date, open: price, high: price + 0.4, low: price - 0.4, close: price + 0.11, volume: 1_234_567 }));
const history = (symbol, { days = SPAN, splits = {} } = {}) => historyOf({ symbol, bars: barsOf(days), splits });

describe('what the model reads of a stored plan', () => {
  it('its stock, the moment it was followed, what it kept at the follow, its archetype, its setup and how it ended; nothing else', () => {
    const atFollow = { family: 'tf1', sectorFund: { fund: 'XLK', listVersion: 'sector-funds/1' }, until: null };
    const ended = { at: '2027-01-07T16:00:00.000Z', by: 'player', reason: 'stopped' };
    const stored = { planId: 'p1', userId: 'u1', status: 'ended', ended, choice: { symbol: 'NVDA', name: 'NVIDIA', at: '2027-01-04T15:00:00.000Z' }, atFollow, archetype: 'momentum_chaser', setup: null, health: { state: 'strained' }, research: { heavy: true } };
    expect(planPartOf(stored)).toEqual({ symbol: 'NVDA', followedAt: '2027-01-04T15:00:00.000Z', atFollow, archetype: 'momentum_chaser', setup: null, ended });
  });
  it('a field that is not stored is not filled in: the facts from the follow stay missing', () => {
    const part = planPartOf({ choice: { symbol: 'NVDA', at: '2027-01-04T15:00:00.000Z' } });
    expect(part).toEqual({ symbol: 'NVDA', followedAt: '2027-01-04T15:00:00.000Z', atFollow: undefined, archetype: null, setup: null, ended: null });
    expect(planPartOf(null)).toEqual({ symbol: null, followedAt: null, atFollow: undefined, archetype: null, setup: null, ended: null });
    // today's health is not read: the model takes the plan's health by night, as a history of its own
    expect(Object.keys(part)).not.toContain('health');
  });
});

describe('the last day whose nightly prices are in', () => {
  it('every night complete: the last day', () => {
    expect(throughOf({ span: SPAN, nights: nightsOf() })).toBe('2027-01-11');
  });
  it('a night that is not complete, or has no document, stops it there: the days after it wait too', () => {
    expect(throughOf({ span: SPAN, nights: nightsOf({ '2027-01-08': { status: 'partial', splits: HELD } }) })).toBe('2027-01-07');
    expect(throughOf({ span: SPAN, nights: nightsOf({ '2027-01-07': null }) })).toBe('2027-01-06');
    expect(throughOf({ span: SPAN, nights: nightsOf({ '2027-01-07': { splits: HELD } }) })).toBe('2027-01-06');
  });
  it('the first day\'s night is not in, or there is no day: none', () => {
    expect(throughOf({ span: SPAN, nights: nightsOf({ '2027-01-05': null }) })).toBe(null);
    expect(throughOf({ span: SPAN, nights: new Map() })).toBe(null);
    expect(throughOf({ span: [], nights: nightsOf() })).toBe(null);
  });
});

describe('each day\'s raw open and close', () => {
  it('as stored, with no rounding, for the days a bar is held of; a day with no bar is left out', () => {
    const h = history('NVDA', { days: SPAN.filter((d) => d !== '2027-01-07') });
    expect(pricesOf({ history: h, span: SPAN })).toEqual({
      '2027-01-05': { open: 41.37, close: 41.37 + 0.11 }, '2027-01-06': { open: 41.37, close: 41.37 + 0.11 },
      '2027-01-08': { open: 41.37, close: 41.37 + 0.11 }, '2027-01-11': { open: 41.37, close: 41.37 + 0.11 },
    });
    expect(pricesOf({ history: h, span: [] })).toEqual({});
  });
});

describe('the days a raw price cannot be used on', () => {
  const split = { ratio: 2, split: '2.000000/1.000000' };
  it('a symbol with nothing against it: none', () => {
    expect(breaksOf({ symbol: 'NVDA', history: history('NVDA'), nights: nightsOf(), span: SPAN })).toEqual({});
  });
  it('a stored split dated on a day: that day; dated on a closed day between two market days: the market day after it', () => {
    expect(breaksOf({ symbol: 'NVDA', history: history('NVDA', { splits: { '2027-01-07': split } }), nights: nightsOf(), span: SPAN })).toEqual({ '2027-01-07': LINE_WHY.split });
    // Saturday 9 Jan: after Friday the 8th and through Monday the 11th
    expect(breaksOf({ symbol: 'NVDA', history: history('NVDA', { splits: { '2027-01-09': split } }), nights: nightsOf(), span: SPAN })).toEqual({ '2027-01-11': LINE_WHY.split });
  });
  it('a split on the first day, or before it, is no break: nothing is compared with the day before the first open', () => {
    for (const day of ['2027-01-05', '2027-01-04', '2026-11-12']) {
      expect(breaksOf({ symbol: 'NVDA', history: history('NVDA', { splits: { [day]: split } }), nights: nightsOf(), span: SPAN }), day).toEqual({});
    }
  });
  it('a night whose splits file could not read the symbol\'s row: the split is not verified; another symbol\'s row is nothing to this one', () => {
    const nights = nightsOf({ '2027-01-08': { status: 'complete', splits: { held: true, rejected: ['NVDA'], splits: [] } } });
    expect(breaksOf({ symbol: 'NVDA', history: history('NVDA'), nights, span: SPAN })).toEqual({ '2027-01-08': LINE_WHY.splitUnverified });
    expect(breaksOf({ symbol: 'AMD', history: history('AMD'), nights, span: SPAN })).toEqual({});
  });
  it('a night with no splits answer at all: not known, for every symbol', () => {
    const nights = nightsOf({ '2027-01-08': { status: 'complete', splits: null } });
    expect(breaksOf({ symbol: 'NVDA', history: history('NVDA'), nights, span: SPAN })).toEqual({ '2027-01-08': LINE_WHY.splitsUnknown });
    expect(breaksOf({ symbol: 'XLK', history: history('XLK'), nights, span: SPAN })).toEqual({ '2027-01-08': LINE_WHY.splitsUnknown });
  });
  it('a date on the list of corporate actions not taken on trust: not trusted, on the first day too, and before any split answer is asked', () => {
    // ENHA, 26 to 29 Oct 2026 (api/_utils/corporateActionsNotTrusted.js)
    const span = ['2026-10-23', '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30'];
    const h = historyOf({ symbol: 'ENHA', bars: barsOf(span), splits: { '2026-10-29': { ratio: 0.1, split: '1.000000/10.000000' } } });
    const nights = new Map(span.map((d) => [d, { status: 'complete', splits: HELD }]));
    expect(breaksOf({ symbol: 'ENHA', history: h, nights, span })).toEqual({ '2026-10-26': LINE_WHY.notTrusted, '2026-10-27': LINE_WHY.notTrusted, '2026-10-28': LINE_WHY.notTrusted, '2026-10-29': LINE_WHY.notTrusted });
    expect(breaksOf({ symbol: 'ENHA', history: h, nights, span: span.slice(1) })['2026-10-26']).toBe(LINE_WHY.notTrusted);
    // the same days for a symbol that is not on the list
    expect(breaksOf({ symbol: 'NVDA', history: historyOf({ symbol: 'NVDA', bars: barsOf(span), splits: {} }), nights, span })).toEqual({});
  });
});
