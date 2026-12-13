// api/_utils/sharedResearch/mapLinkWords.test.js
//
// The peer map's words (beta task 1.7): the sentence a player reads for a customer link — the founder's approved words
// of 13 Dec 2026 (Phase 0, question 5a), every case — and the one answer for what a figure is, which the sentence prints
// by and the form's cap orders by. A share is always the seller's (rule 2); a floor is never an exact figure (rule 3);
// a product-revenue base never says "its revenue"; anything the map does not know prints no number. And each kind of
// source file keeps its own quote word.

import { describe, it, expect } from 'vitest';
import { QUOTE_WORDS, CONNECTIONS, MARKET_LINKS, CODE_SENTENCE_KINDS, shareKindOf, customerSentenceOf } from './mapLinkWords.js';

const fig = (over = {}) => ({ value: 22, unit: 'percent_of_revenue', qualifier: 'exact', base: 'total_revenue', period: '2025', ...over });
const NAMES = { seller: 'Seller Inc', customer: 'Customer Corp' };

describe('the sentence, every case of the approved words', () => {
  it.each([
    ['an exact share', fig(), 'Seller Inc got 22% of its total revenue from Customer Corp in 2025.'],
    ['an approximate share', fig({ value: 16, qualifier: 'approximately', period: 'fiscal year 2026' }), 'Seller Inc got about 16% of its total revenue from Customer Corp in fiscal year 2026.'],
    ['a floor, at_least', fig({ value: 10, qualifier: 'at_least' }), 'Seller Inc got 10% or more of its total revenue from Customer Corp in 2025.'],
    ['a floor, more_than', fig({ value: 10, qualifier: 'more_than' }), 'Seller Inc got more than 10% of its total revenue from Customer Corp in 2025.'],
    ['a product-revenue base', fig({ base: 'product_revenue' }), 'Seller Inc got 22% of its product revenue from Customer Corp in 2025.'],
    ['a decimal share, as the number is', fig({ value: 10.6, qualifier: 'approximately' }), 'Seller Inc got about 10.6% of its total revenue from Customer Corp in 2025.'],
    ['a period with spaces around it', fig({ period: '  fiscal 2026 ' }), 'Seller Inc got 22% of its total revenue from Customer Corp in fiscal 2026.'],
    ['no period', fig({ period: null }), 'Seller Inc got 22% of its total revenue from Customer Corp.'],
    ['a blank period', fig({ period: '   ' }), 'Seller Inc got 22% of its total revenue from Customer Corp.'],
  ])('%s', (_, figure, words) => {
    expect(customerSentenceOf({ figure }, NAMES)).toBe(words);
  });
  it('a customer the filing names by an approved alias: "(named in the filing as ...)" after its listed name', () => {
    expect(customerSentenceOf({ figure: fig({ value: 12, base: 'product_revenue' }), namedAs: 'Accredo Health Group, Inc.' }, NAMES))
      .toBe('Seller Inc got 12% of its product revenue from Customer Corp (named in the filing as Accredo Health Group, Inc.) in 2025.');
    expect(customerSentenceOf({ figure: null, namedAs: 'Google' }, NAMES)).toBe('Seller Inc named Customer Corp (named in the filing as Google) as a major customer.');
    // an empty alias is none
    expect(customerSentenceOf({ figure: fig(), namedAs: '' }, NAMES)).toBe('Seller Inc got 22% of its total revenue from Customer Corp in 2025.');
  });
  it.each([
    ['no figure', null, 'Seller Inc named Customer Corp as a major customer.'],
    ['another unit', fig({ unit: 'percent_of_receivables' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['another base', fig({ base: 'segment_revenue' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['no base', fig({ base: null }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['another qualifier', fig({ qualifier: 'less_than' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a qualifier that is a property of every object', fig({ qualifier: 'constructor' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['no value', fig({ value: null }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a value written as text', fig({ value: '22' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a value of 0', fig({ value: 0 }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a value over 100', fig({ value: 140 }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    // NaN, which no comparison refuses: only the finite test does (review KE-6); infinity is refused by the upper bound too
    ['a value that is not a number', fig({ value: Number.NaN }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a value that is not finite', fig({ value: Number.POSITIVE_INFINITY }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    // the build keeps any finite number, so this is the only guard against "got -5% of" (review KE-4)
    ['a negative value', fig({ value: -3 }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
    ['a negative floor', fig({ value: -3, qualifier: 'at_least' }), 'Seller Inc named Customer Corp as a major customer in 2025.'],
  ])('anything the map does not know prints no number: %s', (_, figure, words) => {
    expect(customerSentenceOf({ figure }, NAMES)).toBe(words);
    expect(customerSentenceOf({ figure }, NAMES)).not.toMatch(/\d+%/);
  });
  it('the share is always the seller\'s: "of its ... revenue from {customer}", never "{n}% of {customer}"', () => {
    for (const qualifier of ['exact', 'approximately', 'at_least', 'more_than']) {
      for (const base of ['total_revenue', 'product_revenue']) {
        const s = customerSentenceOf({ figure: fig({ qualifier, base }) }, { seller: 'Procter & Gamble Company', customer: 'Walmart Inc.' });
        expect(s.startsWith('Procter & Gamble Company got ')).toBe(true);
        expect(s).toMatch(/ of its (total|product) revenue from Walmart Inc\. in 2025\.$/);
        expect(s).not.toMatch(/% of Walmart/);
        expect(s).not.toMatch(/of its revenue/);
      }
    }
  });
  it('a floor never reads as an exact figure', () => {
    for (const qualifier of ['at_least', 'more_than']) {
      const s = customerSentenceOf({ figure: fig({ value: 10, qualifier }) }, NAMES);
      expect(s).not.toMatch(/got (about )?10% of/);
      expect(s).toMatch(/10% or more of|more than 10% of/);
    }
  });
});

describe('the number as written and the period as written (task 1.7 review, KA-4 and RA-1)', () => {
  it.each([
    [10.6, 'exact', 'Seller Inc got 10.6% of its total revenue from Customer Corp in 2025.'],
    [33.33, 'exact', 'Seller Inc got 33.33% of its total revenue from Customer Corp in 2025.'],
    [0.01, 'exact', 'Seller Inc got 0.01% of its total revenue from Customer Corp in 2025.'],
    [100, 'exact', 'Seller Inc got 100% of its total revenue from Customer Corp in 2025.'],
    [99.99, 'more_than', 'Seller Inc got more than 99.99% of its total revenue from Customer Corp in 2025.'],
    [9.99, 'at_least', 'Seller Inc got 9.99% or more of its total revenue from Customer Corp in 2025.'],
  ])('%s (%s), written with at most two decimals, prints as written', (value, qualifier, sentence) => {
    expect(customerSentenceOf({ figure: fig({ value, qualifier }) }, NAMES)).toBe(sentence);
    expect(shareKindOf(fig({ value, qualifier }))).not.toBe(null);
  });
  it.each([
    // more than two decimals: never rounded, so never 0.30000000000000004% and never a floor that reads higher (RA-1)
    [0.1 + 0.2, 'exact'], [27.0000000001, 'exact'], [33.333, 'exact'], [0.005, 'exact'], [1e-7, 'exact'], [99.996, 'exact'],
    [9.996, 'more_than'], [99.999, 'more_than'], [9.996, 'at_least'],
    // a floor at 100 or above cannot be
    [100, 'more_than'], [100, 'at_least'],
    // above 100
    [100.004, 'exact'], [101, 'approximately'],
  ])('%s (%s) cannot be printed as written: no number at all, and the cap reads it the same', (value, qualifier) => {
    expect(customerSentenceOf({ figure: fig({ value, qualifier }) }, NAMES)).toBe('Seller Inc named Customer Corp as a major customer in 2025.');
    expect(shareKindOf(fig({ value, qualifier }))).toBe(null);
  });
  it.each([
    ['fiscal 2025.', ' in fiscal 2025'],
    ['FY2025. ', ' in FY2025'],
    ['  2025  ', ' in 2025'],
    ['2025...', ' in 2025'],
    ['2025. .', ' in 2025'],
    ['Jan. 2026', ' in Jan. 2026'],
    ['...', ''],
    [' ', ''],
    ['', ''],
  ])('the period %j: no full stop of its own, no spaces around it', (period, words) => {
    expect(customerSentenceOf({ figure: fig({ period }) }, NAMES)).toBe(`Seller Inc got 22% of its total revenue from Customer Corp${words}.`);
    expect(customerSentenceOf({ figure: fig({ period, value: 0 }) }, NAMES)).toBe(`Seller Inc named Customer Corp as a major customer${words}.`);
  });
});

describe('what a figure is: the sentence and the form\'s cap read the same answer', () => {
  it.each([
    [fig(), 'share'],
    [fig({ qualifier: 'approximately' }), 'share'],
    [fig({ qualifier: 'at_least' }), 'floor'],
    [fig({ qualifier: 'more_than' }), 'floor'],
    [fig({ base: 'product_revenue' }), 'share'],
    // exact, but a base the map cannot print: no number, so no share either
    [fig({ base: 'segment_revenue' }), null],
    [fig({ unit: 'dollars' }), null],
    [fig({ value: 0 }), null],
    [fig({ qualifier: 'toString' }), null],
    [null, null],
    [undefined, null],
    ['22%', null],
  ])('%j → %j', (figure, kind) => {
    expect(shareKindOf(figure)).toBe(kind);
  });
  // each answer written out, never read back from shareKindOf, so the row can fail when both are wrong alike (review KE-9)
  // each case named in words: %j would print NaN as null (review RE-2)
  it.each([
    ['an exact share', fig(), true], ['a floor', fig({ qualifier: 'at_least' }), true], ['another base', fig({ base: 'x' }), false],
    ['another unit', fig({ unit: 'x' }), false], ['a negative value', fig({ value: -3 }), false], ['another qualifier', fig({ qualifier: 'about' }), false],
    ['a value that is not a number (NaN)', fig({ value: Number.NaN }), false], ['no figure', null, false],
  ])('a number in the sentence exactly when the figure is a share or a floor: %s → %s', (_name, figure, number) => {
    expect(/\d+%/.test(customerSentenceOf({ figure }, NAMES))).toBe(number);
    expect(shareKindOf(figure) !== null).toBe(number);
  });
});

describe('each kind of source keeps its own quote word (rule 6)', () => {
  it('the connections file\'s word and a market-links file\'s word, never the same', () => {
    expect(QUOTE_WORDS).toEqual({ [CONNECTIONS]: 'exact_quote_verified', [MARKET_LINKS]: 'exact' });
    expect(MARKET_LINKS).toBe('fantasytrades.market-links/0.1');
    expect(Object.isFrozen(QUOTE_WORDS)).toBe(true);
  });
  it('only a market-links link has a sentence written by code', () => {
    expect(CODE_SENTENCE_KINDS).toEqual([MARKET_LINKS]);
  });
});
