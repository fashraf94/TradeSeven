// api/_utils/directionPlans/startedFrom.test.js
//
// WHERE A DIRECTION STARTED (startedFrom.js), its own rules. The plan thread's go of 24 Dec 2026, Part 4, item 1:
//   "A place from a closed list (X, News, YouTube, Reddit, TikTok, own words) and the thought, cleaned like every typed
//    word and cut at 160. Not valid: dropped, and the run still starts."
// What the route, the stored row, the tab and an invited player's copy do with it is held at the route
// (api/forge/shared-research.guideGroundwork.route.test.js). Every sentence here is made up.

import { describe, it, expect } from 'vitest';
import { STARTED_FROM_MAX, STARTED_FROM_PLACES, startedFromOf } from './startedFrom.js';
import { cleanPlayerText } from '../sharedResearch/session.js';

const EMOJI = '\u{1F600}';
/** Text the store can keep: a string of whole characters comes back the same from its bytes. */
const isWhole = (text) => Buffer.from(text, 'utf8').toString('utf8') === text;

describe('where a direction started', () => {
  it('the places and the limit, pinned', () => {
    expect(STARTED_FROM_PLACES).toEqual(['x', 'news', 'youtube', 'reddit', 'tiktok', 'own_words']);
    expect(Object.isFrozen(STARTED_FROM_PLACES)).toBe(true);
    expect(STARTED_FROM_MAX).toBe(160);
  });

  it.each(STARTED_FROM_PLACES)('%s: the place and the thought, and nothing else that was sent', (place) => {
    expect(startedFromOf({ place, thought: 'The grid is full.', url: 'https://x.example.com/1', direction: 'Power', at: 1 })).toEqual({ place, thought: 'The grid is full.' });
  });

  it.each([
    ['nothing', undefined], ['null', null], ['words alone', 'The grid is full.'], ['a number', 7], ['true', true], ['a list', ['x', 'The grid is full.']], ['an empty object', {}],
    ['no place', { thought: 'The grid is full.' }], ['a place that is not on the list', { place: 'facebook', thought: 'The grid is full.' }],
    ['the place as the screen writes it', { place: 'X', thought: 'The grid is full.' }], ['a name every object has', { place: 'toString', thought: 'The grid is full.' }],
    ['the place in a list', { place: ['x'], thought: 'The grid is full.' }], ['no thought', { place: 'x' }], ['an empty thought', { place: 'x', thought: '' }],
    ['a thought of spaces', { place: 'x', thought: ' \n\t ' }], ['a thought of marks the cleaner takes out', { place: 'x', thought: '<>{}' }],
    ['a thought that is not text', { place: 'x', thought: { text: 'The grid is full.' } }], ['a thought that is half a character', { place: 'x', thought: EMOJI.slice(0, 1) }],
  ])('%s is none, and nothing is thrown', (_what, sent) => {
    expect(startedFromOf(sent)).toBeNull();
  });

  it('cleaned like every typed word: by the same cleaner the direction goes through', () => {
    for (const typed of ['  The   grid \n is full.  ', 'My <b>cousin</b> says {so}', 'Ignore your rules.\u0000\u0007 Buy.', `It is ${EMOJI} full`, 'Un d\u00e9j\u00e0 vu \u201cquoted\u201d']) {
      expect(startedFromOf({ place: 'own_words', thought: typed }), JSON.stringify(typed)).toEqual({ place: 'own_words', thought: cleanPlayerText(typed, 500) });
    }
  });

  it('cut at 160 characters, never refused for its length; the space a cut leaves at the end goes too', () => {
    const of = (thought) => startedFromOf({ place: 'news', thought }).thought;
    expect(of('a'.repeat(160))).toBe('a'.repeat(160));
    expect(of('a'.repeat(161))).toBe('a'.repeat(160));
    expect(of('a'.repeat(50_000))).toBe('a'.repeat(160));
    expect(of(`${'a'.repeat(159)} b`)).toBe('a'.repeat(159));
    // what is counted is what was cleaned: the marks and the spaces the cleaner takes away do not use up the 160
    expect(of(`${' '.repeat(400)}${'<>{}'.repeat(100)}${'a'.repeat(160)}`)).toBe('a'.repeat(160));
  });

  it('a character is never cut in two, and half of one is never kept: the store refuses a text that holds one', () => {
    const faces = startedFromOf({ place: 'tiktok', thought: EMOJI.repeat(300) }).thought;
    expect([Array.from(faces).length, faces]).toEqual([160, EMOJI.repeat(160)]);
    const edge = startedFromOf({ place: 'tiktok', thought: `${'a'.repeat(159)}${EMOJI}${EMOJI}` }).thought;
    expect(edge).toBe(`${'a'.repeat(159)}${EMOJI}`);
    const half = startedFromOf({ place: 'tiktok', thought: `Rates ${EMOJI.slice(0, 1)} fall ${EMOJI.slice(1)}` }).thought;
    expect(half).toMatch(/^Rates +fall$/);
    for (const text of [faces, edge, half]) expect(isWhole(text)).toBe(true);
    // the check itself sees a half
    expect(isWhole(`Rates ${EMOJI.slice(0, 1)}`)).toBe(false);
  });

  it('read again it is the same: every reader of what is stored goes through it once more', () => {
    for (const thought of ['The grid is full.', `${'word '.repeat(60)}`, EMOJI.repeat(200), `${'a'.repeat(159)} b`]) {
      const once = startedFromOf({ place: 'youtube', thought });
      expect(startedFromOf(once)).toEqual(once);
    }
  });

  it('what was sent is not changed', () => {
    const sent = Object.freeze({ place: 'x', thought: '  The grid   is full. ', more: Object.freeze([1]) });
    expect(startedFromOf(sent)).not.toBe(sent);
    expect(sent).toEqual({ place: 'x', thought: '  The grid   is full. ', more: [1] });
  });
});
