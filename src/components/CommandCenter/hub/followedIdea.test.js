// src/components/CommandCenter/hub/followedIdea.test.js
//
// Monitoring in tabs — a followed plan's idea (followedIdea.js): the sentence it opens with, and the player's own words for a part without a source.
// The sentences are the approved ones (hubCopy.js `opening`), read through the board's own function; every kind of plan has a row here.

import { describe, expect, it } from 'vitest';
import { ideaOf } from './followedIdea';
import { openingOf } from './planBoardModel';

const SELLS = 'Data centers need new power lines, and Quanta is hired to build them.';
const rowOf = (kind, more) => ({ symbol: 'PWR', name: 'Quanta Services Inc', idea: SELLS, direction: 'Data centers run short of power.', cameFrom: { kind, offerId: null }, ...more });

describe('a followed plan\'s idea', () => {
  it('words the player typed: the opening sentence whole, and their words alone in quotes, without "You said"', () => {
    expect(ideaOf(rowOf('thought'))).toEqual({
      heading: 'You said "Data centers run short of power." If you are right, Quanta Services does more business.', quote: '"Data centers run short of power."',
    });
    expect(ideaOf(rowOf('area', { direction: 'companies that build power lines' }))).toEqual({
      heading: 'You asked about "companies that build power lines." If demand goes up, Quanta Services does more business.', quote: '"companies that build power lines."',
    });
  });
  it('the words are the ones the sentence quotes, with the same end mark, however they were typed', () => {
    for (const direction of ['Do they? ', 'It grows!', 'Lines are short…', 'Lines are short', 'Lines are short, ', 'He said "stop."', '"Lines are short"', 'Lines\nare  short']) {
      const { heading, quote } = ideaOf(rowOf('thought', { direction }));
      expect([heading.startsWith(`You said ${quote} If you are right`), quote.startsWith('"'), quote.endsWith('"')], direction).toEqual([true, true, true]);
    }
  });
  it('long words are never cut: a player can type 500 characters', () => {
    const direction = `${'Data centers need more power than the lines can carry. '.repeat(9)}Some wait.`;
    const { heading, quote } = ideaOf(rowOf('thought', { direction }));
    expect([direction.length > 500, quote, heading]).toEqual([true, `"${direction}"`, `You said "${direction}" If you are right, Quanta Services does more business.`]);
  });
  it('an offered direction: its own sentence, and no quote, because the player typed nothing', () => {
    expect(ideaOf(rowOf('offered', { direction: 'Equipment for the electric grid', cameFrom: { kind: 'offered', offerId: 'electric-grid-equipment' } }))).toEqual({
      heading: 'If more power lines get built and repaired, Quanta Services sells more.', quote: null,
    });
  });
  it('a company or a ticker alone, and a row that says nothing of where it came from: the stored line; words the player typed are still quoted', () => {
    expect(ideaOf(rowOf('company', { direction: null }))).toEqual({ heading: SELLS, quote: null });
    expect(ideaOf(rowOf('company'))).toEqual({ heading: SELLS, quote: '"Data centers run short of power."' });
    expect(['Do they? ', 'Lines are short…', ' Lines are short'].map((direction) => ideaOf(rowOf('company', { direction, cameFrom: null })).quote)).toEqual(['"Do they?"', '"Lines are short…"', '"Lines are short".']);
    expect(ideaOf(rowOf('company', { idea: '', direction: '' }))).toEqual({ heading: null, quote: null });
  });
  it('the sentence is the board\'s own function\'s, for every kind', () => {
    for (const kind of ['offered', 'thought', 'area']) expect(ideaOf(rowOf(kind)).heading, kind).toBe(openingOf(rowOf(kind)).whole);
  });
});
