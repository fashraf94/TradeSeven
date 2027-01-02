// src/components/Flagship/model/truths.test.js
//
// WHAT THE SCREENS SAY IS TRUE. Ten throws of the dice play the sample week,
// and at every stop what the game says about all forty stocks is held against
// the facts (../__fixtures__/truths.js). A line of that table has to meet its
// case often enough, or it guards nothing.
//
// Moments the dice never throw are in rareMoments.test.js, and what only a live
// week brings is in live.test.js and holiday.test.js.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TRUTHS, holdUp } from '../__fixtures__/truths.js';
import { money, percent } from '../words';

/** Ten weeks that meet every case between them: the best of 140. */
const WEEKS = [244, 263, 266, 267, 279, 282, 296, 306, 330, 337];
vi.setConfig({ testTimeout: 60_000 }); // everything said about forty stocks at hundreds of stops: some seconds, and more on a busy machine
let found;
beforeAll(() => { found = holdUp(WEEKS); }, 120_000);

describe('at every stop of a week, whoever plays it', () => {
  it.each(Object.keys(TRUTHS))('%s', (name) => {
    expect(found[name].lies).toEqual([]);
    expect(found[name].met).toBeGreaterThanOrEqual(TRUTHS[name][0]);
  });

  it('and a price nobody has is a dash', () => {
    expect([money(null), money(undefined), money(NaN), percent(NaN), money(0), money(1234.5)]).toEqual(['\u2013', '\u2013', '\u2013', '\u2013', '$0.00', '$1,234.50']);
  });
});
