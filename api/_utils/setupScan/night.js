// api/_utils/setupScan/night.js
//
// Beta task 5.2, session 1 — WHAT ONE NIGHT WOULD WRITE, pure: no database, no clock. From the stocks' histories and what
// is already held for them, the rows and cases to create and the fill checks and endings to add. Session 3's store writes
// them; the measurement of session 2 uses the rows and cases only.
//
// A NIGHT COMPUTED TWICE CHANGES NOTHING (rule 7): a row or case already held is never made again, a fill check or an
// ending already there is never offered again. A row held whose case was not (a run that died between the two) gets its
// case from the HELD row, never from a new computation.
//
// THE NIGHTS OF A STOCK ARE READ IN ORDER: the independence mark rests on the cases before it, so a night asked for after a
// later one has a case is refused, never marked wrongly.
//
// `outcomes: true` is for live nights (setups found after 18 Dec 2026): the date fence (fence.js) throws for a held case of
// any earlier night. The measurement's outcomes are stageB.js's.

import { caseOf, stateOf, withEnding, withFillCheck } from './case.js';
import { endingOf, fillCheckOf } from './ending.js';
import { idOf, rowOf } from './row.js';
import { officialPricesOf } from './priceSources.js';
import { scheduleOf } from './schedule.js';
import { ANSWERS } from './constants.js';

/**
 * @param {object} a
 * @param {string} a.session the completed session; nothing dated after it is read
 * @param {Array<{ symbol: string, history: object, fundHistory: object|null, facts: object|null, factsSource: string|null }>} a.stocks
 * @param {Map<string, object>} a.nights session → the night's document with its `splits`
 * @param {{ rows: Map<string, object>, cases: Map<string, object> }} a.held by id: the night's rows, and the stocks' cases
 * @param {boolean} a.outcomes false: rows and cases only (the measurement's counts); true: the held cases are followed too
 * @param {string} a.computedAt
 * @param {boolean} a.reconstruction
 * @param {Function} [a.priceSource]
 * @returns {{ rows: object[], cases: object[], fillChecks: object[], endings: object[] }} the last two as
 *   `{ id, followed, notFollowedWhy, fillCheck }` and `{ id, ending }`
 */
export function planNight({ session, stocks, nights, held, outcomes, computedAt, reconstruction, priceSource = officialPricesOf }) {
  if (typeof outcomes !== 'boolean') throw new TypeError('setupScan night: `outcomes` is the caller\'s to say');
  const out = { rows: [], cases: [], fillChecks: [], endings: [] };
  const casesOf = new Map();
  for (const c of held.cases.values()) casesOf.set(c.symbol, [...(casesOf.get(c.symbol) ?? []), c]);

  for (const { symbol, history, fundHistory, facts, factsSource } of stocks) {
    const mine = (casesOf.get(symbol) ?? []).sort((a, b) => (a.signalSession < b.signalSession ? -1 : 1));
    const id = idOf(session, symbol);
    let row = held.rows.get(id);
    if (!row) {
      row = rowOf({ session, symbol, history, nights, facts, factsSource, computedAt, reconstruction });
      out.rows.push(row);
    }
    if (row.answer === ANSWERS.setup && !held.cases.has(id)) {
      if (mine.some((c) => c.signalSession > session)) throw new Error(`setupScan night: ${symbol} has a case after ${session} already, so this night's mark would be wrong`);
      out.cases.push(caseOf({ row, prior: mine.filter((c) => c.independence.counts).at(-1) ?? null }));
    }
    if (!outcomes) continue;

    for (const kase of mine) {
      if (stateOf(kase) === 'not_followed' || stateOf(kase) === 'ended' || kase.entrySession > session) continue;
      const sessions = [...scheduleOf(kase.signalSession).holding, kase.saleSessionIfDue].filter((d) => d <= session);
      const args = { history, fundHistory, nights, prices: priceSource({ history, fundHistory, sessions }), readThrough: session, computedAt };
      let current = kase;
      if (stateOf(current) === 'awaiting_fill_check') {
        current = withFillCheck(current, fillCheckOf({ kase: current, ...args }));
        out.fillChecks.push({ id: current.id, followed: current.followed, notFollowedWhy: current.notFollowedWhy, fillCheck: current.fillCheck });
      }
      if (stateOf(current) !== 'open') continue;
      const { ending } = endingOf({ kase: current, ...args });
      if (ending !== null) out.endings.push({ id: current.id, ending: withEnding(current, ending).ending });
    }
  }
  return out;
}
