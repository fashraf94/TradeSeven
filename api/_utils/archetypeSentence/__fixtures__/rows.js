// api/_utils/archetypeSentence/__fixtures__/rows.js
//
// Beta task 6.1, session 1 — MADE-UP ROWS for this folder's tests, and the one door of those tests to the read's fixtures.
//
// Each row is one of the read's own fixture rows (archetypeRead/__fixtures__/rows.js: made by the scan's own row builder
// from made-up bars, so a row this folder can read is a row the nightly job can write), given a MADE-UP SYMBOL. Every
// price is made up; no stored row is read. The night is the read's fixture night, a real session.
//
// THE EXAM STAYS BLIND: nothing here is a row of a real night, and this file names no stock, no company, no sector and
// no fund. The sector a row sits in is read off the row by the tests that need it, never written here.

import { ROWS, altered } from '../../archetypeRead/__fixtures__/rows.js';

/** A symbol no stock carries. */
export const SYMBOL = 'ZZZA';
export const familyOf = (name) => (name.startsWith('T') ? 'tf1' : 'dv1');
const madeUp = (name) => altered(ROWS[name], { symbol: SYMBOL, id: `${ROWS[name].session}_${SYMBOL}_${familyOf(name)}` });

/**
 * The rows the read answers found, waiting or nothing yet, by the read's own names for them:
 *   T1 a pullback with a stop and a target · T2 the same with no target · T2b T2 and a breakout on the same day
 *   T3 a breakout (no levels rule) · T3at a breakout on exactly the least volume · T4 waiting for a dip
 *   T5, T5a, T5b a breakout's close on too little volume · T6, T6p above the limit · T7 no trend · T8 a downtrend
 *   T9 a pullback whose numbers give no levels
 *   D1 the first close back above, with levels · D2 the same with no target · D4 under the average, ahead of its fund
 *   D5 under the average, behind · D6, D6l already above · D7 back above, behind its fund · D8 a setup with no levels
 * A Diversifier's setup row read with its own sector covered is D3: the row is the same, the join differs.
 */
export const NAMES = Object.freeze(['T1', 'T2', 'T2b', 'T3', 'T3at', 'T4', 'T5', 'T5a', 'T5b', 'T6', 'T6p', 'T7', 'T8', 'T9', 'D1', 'D2', 'D4', 'D5', 'D6', 'D6l', 'D7', 'D8']);
export const MADE_UP_ROWS = Object.freeze(Object.fromEntries(NAMES.map((name) => [name, madeUp(name)])));
/** Rows the read does not judge: too little history, and a split inside the window. No sentence stands beside those. */
export const NOT_JUDGED_ROWS = Object.freeze({ short: madeUp('short'), split: madeUp('split'), dvShort: madeUp('dvShort') });

/** The night every row is of. */
export const NIGHT = ROWS.T1.session;

/** The join with the player's other followed plans, three ways: nothing else followed; this row's own sector covered; one that could not be read. */
export const NOTHING_COVERED = Object.freeze({ funds: Object.freeze([]), unknown: Object.freeze([]) });
export const coveredFor = (row) => ({ funds: [row.sectorFund], unknown: [] });
export const COVER_NOT_READ = Object.freeze({ funds: Object.freeze([]), unknown: Object.freeze(['a-plan-with-no-row']) });

/** The plan's own two dates, made up: followed on a session before the night, next check on a session nine sessions after it. */
export const PLAN = Object.freeze({ followedDay: '2026-12-02', nextCheckDate: '2027-01-05' });
export const PLAN_NO_CHECK = Object.freeze({ followedDay: '2026-12-02', nextCheckDate: null });

/** What the builder takes for a named row: `covered` reads a Diversifier's row with its own sector covered. */
export function inputFor(name, { covered = false, plan = PLAN } = {}) {
  const row = MADE_UP_ROWS[name];
  const family = familyOf(name);
  return { family, row, cover: family === 'dv1' ? (covered ? coveredFor(row) : NOTHING_COVERED) : null, plan };
}
