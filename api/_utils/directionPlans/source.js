// api/_utils/directionPlans/source.js
//
// THE ROW'S ONE DOOR TO THE NIGHTLY PRICES (plans from a direction, session 2; the rulings of 22 Dec 2026, answer 9: the
// nightly prices' import guard names this one file). A row's risk word and its usual daily move come from the last
// stored night's facts (api/_utils/dailyBars/, `dailyRiskFacts/{night}_{symbol}`), read here through the library's own
// reader, called and never copied. Nothing here writes, and nothing of the library is changed.
//
// WHICH NIGHT. The nightly job stores a session's facts early the next morning. So at any moment of an Eastern day the
// last stored night is the session before that day, or, before the job has run, the session before that one. Those two
// are tried in that order: two reads at most, made once, when a form finishes. A stock the job keeps no prices for has
// neither, and its row says so (`not_stored`); the screen then reads "Not known yet".

import { readFacts } from '../dailyBars/factsReader.js';
import { getPreviousSessionDate } from '../marketSchedule.js';

/** The nights that can be the last stored one on the Eastern day `todayEt`, the newer first. */
export function riskNightsOf(todayEt) {
  const last = getPreviousSessionDate(todayEt);
  const before = last ? getPreviousSessionDate(last) : null;
  return [last, before].filter((d) => typeof d === 'string');
}

/**
 * The last stored night's facts for `symbol`: `{ night, facts }`, or `{ night: null, reason }` when neither night holds
 * a document for it (`not_stored`) or the read failed (`read_failed`). Never throws: a row without its risk word is
 * still a row. A failure is logged with the store's own message and nothing of a player's.
 */
export async function readRiskNight(db, { symbol, todayEt }) {
  try {
    for (const night of riskNightsOf(todayEt)) {
      const doc = await readFacts(db, night, symbol);
      if (doc && doc.symbol === symbol && doc.session === night && doc.facts && typeof doc.facts === 'object') return { night, facts: doc.facts };
    }
    return { night: null, reason: 'not_stored' };
  } catch (err) {
    console.warn('[direction-plans] the nightly facts could not be read, so a row has no risk word:', err?.message || err);
    return { night: null, reason: 'read_failed' };
  }
}
