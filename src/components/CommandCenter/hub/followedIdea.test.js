// src/components/CommandCenter/hub/followedIdea.test.js
//
// Monitoring in tabs — a followed plan's idea (followedIdea.js): what heads its first slide, what stands above that, the player's own words for a
// part without a source, and what the company sells. The sentences are the approved ones (hubCopy.js `opening`), read through the board's own
// function; every kind of plan has a row here. How words are quoted and cut is the board's rule, tested there (planOpenings.test.js).

import { describe, expect, it } from 'vitest';
import { ideaOf } from './followedIdea';
import { OPENING_WORDS_MOST, openingOf } from './planBoardModel';

const SELLS = 'Data centers need new power lines, and Quanta is hired to build them.';
const QUESTION = 'Will the backlog keep growing?';
const rowOf = (kind, more) => ({ symbol: 'PWR', name: 'Quanta Services Inc', idea: SELLS, direction: 'The grid is full.', cameFrom: { kind, offerId: null }, sells: SELLS, ...more });
const [RIGHT, DEMAND] = ['If you are right, Quanta Services does more business.', 'If demand goes up, Quanta Services does more business.'];

describe('a followed plan\'s idea', () => {
  it('words the player typed: the half from "If" on heads the slide, the quoted half stands above it, and a part without a source gets the words alone', () => {
    expect(ideaOf(rowOf('thought'))).toEqual({ heading: RIGHT, above: 'You said "The grid is full."', quote: '"The grid is full."', sells: SELLS });
    expect(ideaOf(rowOf('area', { direction: 'companies that build power lines' }))).toEqual({
      heading: DEMAND, above: 'Your direction: "companies that build power lines."', quote: '"companies that build power lines."', sells: SELLS,
    });
  });
  it('the two quotes are one: the same words with the same end, however they were typed', () => {
    for (const direction of ['Do they? ', 'It grows!', 'Lines are short…', 'Lines are short', 'Lines are short, ', 'He said "stop."', '"Lines are short"', '"Cheap" is the new "premium"', 'Lines\nare  short', `${'Lines are short, and '.repeat(9)}more`]) {
      const { above, quote } = ideaOf(rowOf('thought', { direction }));
      expect([above, quote.startsWith('"'), quote.endsWith('"')], direction).toEqual([`You said ${quote}`, true, true]);
      expect(above, direction).toBe(openingOf(rowOf('thought', { direction }), { most: OPENING_WORDS_MOST }).said);
    }
  });
  // Plain plan ideas, Part B (the plan thread's page of Dec 28, 2026, 6:03 PM CT, point 2): the sentence's rule is the second quote's too. The rule is
  // the board's (planBoardModel.js unpairedOf), with rows of its own in planOpenings.test.js; here it is held that this quote takes it, and no other.
  it.each([
    ['one straight pair', '"Lines are short"', 'Lines are short.'],
    ['one single pair', "'Lines are short'", 'Lines are short.'],
    ['one curly pair', '\u201CLines are short\u201D', 'Lines are short.'],
    ['one curly single pair', '\u2018Lines are short\u2019', 'Lines are short.'],
    ['one pair, with spaces and a line break about it', ' "Lines\n are short"  ', 'Lines are short.'],
    ['one pair, with the words\' own end mark in it', '"Are lines short?"', 'Are lines short?'],
    ['two pairs, each around a word: as typed', '"Cheap" is the new "premium"', '"Cheap" is the new "premium".'],
    ['a pair around the last word alone: as typed', 'He said "stop."', 'He said "stop."'],
    ['a mark at the start alone: as typed', '"Lines are short', '"Lines are short.'],
    ['a mark at the end alone: as typed', 'Lines are short"', 'Lines are short".'],
  ])('a pair of quote marks typed around all of the words comes off before they are quoted, and every other mark stays: %s', (_what, direction, words) => {
    for (const [kind, said] of [['thought', `You said "${words}"`], ['area', `Your direction: "${words}"`]]) {
      expect(ideaOf(rowOf(kind, { direction })), kind).toMatchObject({ above: said, quote: `"${words}"` });
    }
    // A plan with no sentence has the second quote alone.
    expect(ideaOf(rowOf('company', { direction, idea: QUESTION, sells: null }))).toMatchObject({ above: null, quote: `"${words}"` });
  });
  it('a pair around nothing is no words', () => {
    for (const kind of ['thought', 'area', 'company']) for (const direction of ['""', '" "', '\u201C\u201D']) expect(ideaOf(rowOf(kind, { direction, idea: QUESTION, sells: null })), `${kind} ${direction}`).toEqual({ heading: QUESTION, above: null, quote: null, sells: null });
  });
  it('long words are cut past 140 characters, in both quotes; 140 stand whole', () => {
    const [long, cut] = ['abcde '.repeat(80), `"${'abcde '.repeat(23).trimEnd()}…"`];
    expect(ideaOf(rowOf('thought', { direction: long }))).toMatchObject({ heading: RIGHT, above: `You said ${cut}`, quote: cut });
    expect(ideaOf(rowOf('company', { direction: long })).quote).toBe(cut);
    const whole = `${'abcde '.repeat(23)}a.`;
    expect([whole.length, ideaOf(rowOf('thought', { direction: whole })).quote]).toEqual([140, `"${whole}"`]);
  });
  it('an offered direction: its one sentence heads the slide, with nothing above it and nothing quoted, because the player typed nothing', () => {
    const offered = (offerId) => ideaOf(rowOf('offered', { direction: 'Equipment for the electric grid', cameFrom: { kind: 'offered', offerId } }));
    expect(offered('electric-grid-equipment')).toEqual({ heading: 'If more power lines get built and repaired, Quanta Services sells more.', above: null, quote: null, sells: SELLS });
    // One whose id has no sentence reads as an area, in the direction's own words. They are still not the player's.
    expect(offered('a-direction-added-later')).toEqual({ heading: DEMAND, above: 'Your direction: "Equipment for the electric grid."', quote: null, sells: SELLS });
  });
  it('a company or a ticker alone keeps its stored line; words the player typed before they picked a company of their own are still quoted', () => {
    expect(ideaOf(rowOf('company', { direction: null, idea: QUESTION, sells: null }))).toEqual({ heading: QUESTION, above: null, quote: null, sells: null });
    expect(ideaOf(rowOf('company', { direction: ' Lines are\nshort ', idea: QUESTION, sells: null }))).toEqual({ heading: QUESTION, above: null, quote: '"Lines are short."', sells: null });
  });
  it('a line that heads the slide is not what the company says as well', () => {
    expect(ideaOf(rowOf('company', { direction: null }))).toEqual({ heading: SELLS, above: null, quote: null, sells: null });
  });
  it('an older plan has no line on what the company sells, and its stored line does not stand in for it', () => {
    expect(ideaOf(rowOf('area', { sells: null }))).toEqual({ heading: DEMAND, above: 'Your direction: "The grid is full."', quote: '"The grid is full."', sells: null });
  });
  it('no words, words that draw nothing, and a row that does not say where it came from: the stored line, and nothing quoted', () => {
    const unseen = String.fromCodePoint(0x200b);
    for (const kind of ['thought', 'area']) for (const direction of [null, '', '  ', unseen]) expect(ideaOf(rowOf(kind, { direction, idea: QUESTION })), `${kind} ${JSON.stringify(direction)}`).toEqual({ heading: QUESTION, above: null, quote: null, sells: SELLS });
    for (const cameFrom of [null, undefined]) expect(ideaOf(rowOf('company', { cameFrom, idea: QUESTION, sells: null }))).toEqual({ heading: QUESTION, above: null, quote: null, sells: null });
    expect(ideaOf(rowOf('company', { idea: '', direction: '', sells: null }))).toEqual({ heading: null, above: null, quote: null, sells: null });
  });
});
