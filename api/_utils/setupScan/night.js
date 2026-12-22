// api/_utils/setupScan/night.js
//
// Beta task 5.2, session 1 — WHAT ONE NIGHT WOULD WRITE, pure: no database, no clock. From the stocks' histories and what
// is already held for them, the rows and cases to create and the fill checks and endings to add. Session 3's store writes
// them; the measurement of session 2 uses the rows and cases only.
//
// What is written is never written again, so nothing is planned from a night that could still change:
//   A NIGHT WAITS until it and every night of its 55-session window are complete, with their split answers (Phase 0,
//   question 8). A bar or a split answer that is only late would otherwise be frozen as "could not be judged" or as a
//   broken case. Waiting says which nights, and plans nothing.
//   THE NIGHTS ARE TAKEN IN ORDER, none skipped: the independence mark rests on the cases before it. The caller says the
//   last night it finished, rows and cases both, and a night beyond the next one is refused.
//
// A NIGHT COMPUTED TWICE CHANGES NOTHING (rule 7): a row or case already held is never made again, a fill check or an
// ending already there is never offered again. A row held whose case was not (a run that died between the two) gets its
// case from the HELD row, never from a new computation. Should a later case of the stock be held already, its mark would be
// wrong: that one case is refused and named, and the other stocks go on.
//
// `outcomes: true` is for live nights (setups found after 18 Dec 2026): the date fence (fence.js) throws for a held case of
// any earlier night. The measurement's outcomes are stageB.js's.

import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { sessionAfter } from '../practiceField/windows.js';
import { caseOf, stateOf, withEnding, withFillCheck } from './case.js';
import { endingOf, fillCheckOf } from './ending.js';
import { idOf, rowOf } from './row.js';
import { dailyPricesOf } from './priceSources.js';
import { scheduleOf } from './schedule.js';
import { sessionsBack } from './source.js';
import { ANSWERS } from './constants.js';

/**
 * The nights `session` still waits for, oldest first: those of its window not complete, and those kept with no splits file
 * whose ratio scan is not stored yet (not the window's oldest, whose split answer nothing rests on). Task 5.1's own rule for
 * its facts, over this window (rows.test.js holds the two together); a night with no split answer of any kind waits too.
 */
export function nightsWaitedFor(session, nights) {
  const window = sessionsBack(session, MIN_COMPLETED_BARS);
  return window.filter((d, i) => {
    const n = nights.get(d);
    if (n?.status !== 'complete') return true;
    return i < window.length - 1 && n.splits?.held !== true && !n.splits?.scan;
  }).reverse();
}

/**
 * @param {object} a
 * @param {string} a.session the completed session; nothing dated after it is read
 * @param {string|null} a.lastFinished the last session whose rows and cases are all held; null for a series' first night
 * @param {Array<{ symbol: string, history: object, fundHistory: object|null, facts: object|null, factsSource: string|null }>} a.stocks
 * @param {Map<string, object>} a.nights session → the night's document, with its `status` and `splits`
 * @param {{ rows: Map<string, object>, cases: Map<string, object> }} a.held by id: the night's rows, and the stocks' cases
 * @param {boolean} a.outcomes false: rows and cases only (the measurement's counts); true: the held cases are followed too
 * @param {string} a.computedAt
 * @param {boolean} a.reconstruction
 * @param {Function} [a.priceSource]
 * @returns {{ waitingFor: string[], rows: object[], cases: object[], refused: object[], fillChecks: object[], endings: object[], notHanded: string[] }}
 *   `waitingFor` not empty: nothing is planned. `refused`: `{ id, why }`, a case not made. `fillChecks`:
 *   `{ id, followed, notFollowedWhy, fillCheck }`; `endings`: `{ id, ending }`. `notHanded`: held cases still to be followed
 *   whose stock was not among `stocks`
 */
export function planNight({ session, lastFinished, stocks, nights, held, outcomes, computedAt, reconstruction, priceSource = dailyPricesOf }) {
  if (typeof outcomes !== 'boolean') throw new TypeError('setupScan night: `outcomes` is the caller\'s to say');
  if (lastFinished === undefined) throw new TypeError('setupScan night: `lastFinished` is the caller\'s to say (null for the first night)');
  if (lastFinished !== null && !(session <= sessionAfter(lastFinished, 1))) throw new Error(`setupScan night: the night after ${lastFinished} is not finished, so ${session} is out of turn`);
  const symbols = new Set(stocks.map((s) => s.symbol));
  if (symbols.size !== stocks.length) throw new TypeError('setupScan night: a stock was handed in twice');

  const out = { waitingFor: nightsWaitedFor(session, nights), rows: [], cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] };
  if (out.waitingFor.length > 0) return out;

  const toFollow = (c) => (stateOf(c) === 'awaiting_fill_check' || stateOf(c) === 'open') && c.entrySession <= session;
  const casesOf = new Map();
  for (const c of held.cases.values()) {
    casesOf.set(c.symbol, [...(casesOf.get(c.symbol) ?? []), c]);
    if (outcomes && toFollow(c) && !symbols.has(c.symbol)) out.notHanded.push(c.id);
  }

  for (const { symbol, history, fundHistory, facts, factsSource } of stocks) {
    const mine = (casesOf.get(symbol) ?? []).sort((a, b) => (a.signalSession < b.signalSession ? -1 : 1));
    const id = idOf(session, symbol);
    let row = held.rows.get(id);
    if (!row) {
      row = rowOf({ session, symbol, history, nights, facts, factsSource, computedAt, reconstruction });
      out.rows.push(row);
    }
    if (row.answer === ANSWERS.setup && !held.cases.has(id)) {
      if (mine.some((c) => c.signalSession > session)) out.refused.push({ id, why: 'a_later_case_is_held' });
      else out.cases.push(caseOf({ row, prior: mine.filter((c) => c.independence.counts).at(-1) ?? null }));
    }
    if (!outcomes) continue;

    for (const kase of mine.filter(toFollow)) {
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
