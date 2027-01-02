// api/_utils/planTracking/inputs.js
//
// "Feel alive", part B, page 1 — FROM WHAT IS STORED TO WHAT THE MODEL READS, pure: the few fields of a plan, the days
// whose nightly prices are in, each day's raw open and close, and the days a raw price cannot be used on. No database, no
// clock, no rounding. Nothing here decides a result: model.js does.
//
// WHEN A DAY'S PRICES ARE IN. A night's document says `complete` once the nightly job has every bar of it. The prices are
// in through the last market day whose night is complete with every day before it, from the first open's day on. A day
// after that is late, never a gap: the model says "waiting" and gives no result for it.
//
// WHEN A DAY'S RAW PRICE CANNOT BE USED is the pattern scan's own rule for following a case (its ending's check of the
// basis), asked of the same stored answers: a date on the founder's list of corporate actions not taken on trust; a stored
// exact split dated after the day before and through the day; or any split answer for the day other than "none". On the
// first open's day only the list is asked: nothing is compared with the day before it.

import { LINE_WHY } from './constants.js';
import { exactSplitsIn, notTrustedIn, splitAnswerAt } from './source.js';

/** What the model reads of a stored plan, and nothing else of it. The follow moment is the plan's own (`choice.at`). */
export const planPartOf = (plan) => ({
  symbol: plan?.choice?.symbol ?? null,
  followedAt: plan?.choice?.at ?? null,
  atFollow: plan?.atFollow,
  archetype: plan?.archetype ?? null,
  setup: plan?.setup ?? null,
  ended: plan?.ended ?? null,
});

/**
 * The last day of `span` whose nightly prices are in, every day before it in too; null when the first day's are not.
 * @param {{ span: string[], nights: Map<string, object|null> }} a  `nights`: each market day → its night's stored answer
 */
export function throughOf({ span, nights }) {
  let through = null;
  for (const day of span) {
    if (nights.get(day)?.status !== 'complete') break;
    through = day;
  }
  return through;
}

/** Each day's raw official open and close, for the days a bar is held of. */
export function pricesOf({ history, span }) {
  const out = {};
  for (const day of span) {
    const bar = history.byDate.get(day);
    if (bar) out[day] = { open: bar.open, close: bar.close };
  }
  return out;
}

const SPLIT_WHY = Object.freeze({ exact: LINE_WHY.split, indicated: LINE_WHY.splitUnverified, unknown: LINE_WHY.splitsUnknown });

/**
 * The days of `span` a symbol's raw price cannot be used on, each with why (see the header).
 * @param {{ symbol: string, history: object, nights: Map<string, object|null>, span: string[] }} a  `span`: the market
 *   days from the first open's day, oldest first, none missing
 * @returns {Object<string, string>}
 */
export function breaksOf({ symbol, history, nights, span }) {
  const out = {};
  span.forEach((day, i) => {
    if (notTrustedIn(symbol, day, day)) {
      out[day] = LINE_WHY.notTrusted;
      return;
    }
    if (i === 0) return;
    if (exactSplitsIn(history, span[i - 1], day).length > 0) {
      out[day] = LINE_WHY.split;
      return;
    }
    const why = SPLIT_WHY[splitAnswerAt(history, day, nights).kind];
    if (why) out[day] = why;
  });
  return out;
}
