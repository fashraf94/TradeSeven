// api/_utils/setupScan/night.js
//
// Beta task 5.2, session 1 — WHAT ONE NIGHT WOULD WRITE, pure: no database, no clock. From the stocks' histories and what
// is already held for them, the rows and cases to create and the fill checks and endings to add. Session 3's store writes
// them; the measurement of session 2 uses the rows and cases only.
//
// What is written is never written again, so nothing is planned from a night that could still change:
//   A NIGHT WAITS until it and every night of its family's window (`tf1`: 55 sessions) are complete, with their split answers (Phase 0,
//   question 8), and until task 5.1's facts for it are stored when the rows copy those. A bar, a split answer or a fact that
//   is only late would otherwise be frozen as "could not be judged", as a broken case or as missing. Waiting says for
//   what, and plans nothing.
//   THE CALENDAR MUST REACH the end of a setup found that night, or the night is refused: its case could never be followed,
//   and would stand without its independence mark.
//   THE NIGHTS ARE TAKEN IN ORDER, none skipped: the independence mark rests on the cases before it. The caller says the
//   last night it finished, rows and cases both, and a night beyond the next one is refused.
//
// A NIGHT COMPUTED TWICE CHANGES NOTHING (rule 7): a row or case already held is never made again, a fill check or an
// ending already there is never offered again. A row held whose case was not (a run that died between the two) gets its
// case from the HELD row, never from a new computation.
//
// ONE CASE NEVER STOPS A NIGHT. A case that cannot be made or followed rightly is refused, named with why, and tried again the
// next time; the other stocks go on: a later case of the stock is held already (its mark would be wrong), the case's kept
// dates are no longer its schedule's (a calendar corrected since), its levels are an earlier rule's, or the prices handed
// in are not of the fund it was kept with (none, or another one since the list moved the stock to another sector).
//
// A STOCK THE LIST MOVED TO ANOTHER SECTOR (session 3, ruling 7): its row uses today's fund (`fundHistory`), and a case
// kept with another fund is followed with its own, handed in by its symbol in `funds`. Without it that case is refused.
//
// A STOCK THAT LEFT THE LIST gets no row, and its cases already open are followed all the same, for as long as its bars are
// kept: a night without one ends a case as broken. An unlisted name with nothing held is refused.
//
// `outcomes: true` is for live nights (setups found after 18 Dec 2026): the date fence (fence.js) throws for a held case of
// any earlier night. The measurement's outcomes are stageB.js's.

import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { sessionAfter } from '../practiceField/windows.js';
import { caseOf, stateOf, withEnding, withFillCheck } from './case.js';
import { endingOf, fillCheckOf } from './ending.js';
import { assertOutcomeAllowed } from './fence.js';
import { idOf, rowOf, TF1 } from './row.js';
import { dailyPricesOf } from './priceSources.js';
import { ofThisRule } from './levels.js';
import { onItsSchedule, scheduleOf } from './schedule.js';
import { kindOf, sessionsBack } from './source.js';
import { ANSWERS } from './constants.js';

/**
 * The nights `session` still waits for, oldest first: those of its window not complete, and those kept with no splits file
 * whose ratio scan is not stored yet (not the window's oldest, whose split answer nothing rests on). Task 5.1's own rule for
 * its facts, over this window (rows.test.js holds the two together); a night with no split answer of any kind waits too.
 * `sessions`: how many the window holds.
 */
export function nightsWaitedFor(session, nights, sessions = MIN_COMPLETED_BARS) {
  const window = sessionsBack(session, sessions);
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
 * @param {Array<{ symbol: string, history: object, fundHistory: object|null, facts: object|null }>} a.stocks
 * @param {'stored'|'computed'} a.factsSource where their facts come from (R-8): stored ones are waited for
 * @param {Map<string, object>} a.nights session → the night's document, with its `status`, `splits` and `facts`
 * @param {{ rows: Map<string, object>, cases: Map<string, object> }} a.held by id: the night's rows, and the stocks' cases
 * @param {boolean} a.outcomes false: rows and cases only (the measurement's counts); true: the held cases are followed too
 * @param {string} a.computedAt
 * @param {boolean} a.reconstruction
 * @param {Map<string, object>|null} [a.funds] fund symbol → its history, for a case kept with another fund than today's
 * @param {Function} [a.priceSource]
 * @param {object} [a.rules] the family's own (row.js): one plan is one family's
 * @returns {{ waitingFor: string[], waitingForFacts: boolean, rows: object[], cases: object[], refused: object[], fillChecks: object[], endings: object[], notHanded: string[] }}
 *   `waitingFor` not empty, or `waitingForFacts`: nothing is planned. `refused`: `{ id, why }`, a case not made or not
 *   followed this time. `fillChecks`: `{ id, followed, notFollowedWhy, fillCheck }`; `endings`: `{ id, ending }`.
 *   `notHanded`: what is held and unfinished for a stock that was not among `stocks`: a case still to be followed, or the
 *   night's row of a setup whose case was never made
 */
export function planNight({ session, lastFinished, stocks, factsSource, nights, held, outcomes, computedAt, reconstruction, funds = null, priceSource = dailyPricesOf, rules = TF1 }) {
  if (typeof outcomes !== 'boolean') throw new TypeError('setupScan night: `outcomes` is the caller\'s to say');
  if (factsSource !== 'stored' && factsSource !== 'computed') throw new TypeError('setupScan night: `factsSource` is the caller\'s to say, stored or computed');
  if (lastFinished === undefined) throw new TypeError('setupScan night: `lastFinished` is the caller\'s to say (null for the first night)');
  if (scheduleOf(session) === null) throw new Error(`setupScan night: the market calendar does not reach the end of a setup found on ${session}; extend it first`);
  if (lastFinished !== null && !(session <= sessionAfter(lastFinished, 1))) throw new Error(`setupScan night: the night after ${lastFinished} is not finished, so ${session} is out of turn`);
  if (lastFinished === null && [...held.cases.values()].some((c) => c.signalSession < session)) throw new Error(`setupScan night: ${session} is not the first night, a case of an earlier one is held`);
  const symbols = new Set(stocks.map((s) => s.symbol));
  if (symbols.size !== stocks.length) throw new TypeError('setupScan night: a stock was handed in twice');

  const waitingForFacts = factsSource === 'stored' && nights.get(session)?.facts?.status !== 'complete';
  const out = { waitingFor: nightsWaitedFor(session, nights, rules.sessions), waitingForFacts, rows: [], cases: [], refused: [], fillChecks: [], endings: [], notHanded: [] };
  if (out.waitingFor.length > 0 || waitingForFacts) return out;

  const toFollow = (c) => (stateOf(c) === 'awaiting_fill_check' || stateOf(c) === 'open') && c.entrySession <= session;
  const casesOf = new Map();
  for (const c of held.cases.values()) {
    casesOf.set(c.symbol, [...(casesOf.get(c.symbol) ?? []), c]);
    if (outcomes && toFollow(c) && !symbols.has(c.symbol)) out.notHanded.push(c.id);
  }

  for (const r of held.rows.values()) {
    if (r.session === session && r.answer === ANSWERS.setup && !held.cases.has(r.id) && !symbols.has(r.symbol)) out.notHanded.push(r.id);
  }

  for (const { symbol, history, fundHistory, facts } of stocks) {
    const mine = (casesOf.get(symbol) ?? []).sort((a, b) => (a.signalSession < b.signalSession ? -1 : 1));
    const id = idOf(session, symbol, rules.family);
    const left = kindOf(symbol) !== 'stock' && mine.length > 0;
    let row = held.rows.get(id) ?? null;
    if (row === null && !left) {
      row = rowOf({ session, symbol, history, fundHistory, nights, facts, factsSource, computedAt, reconstruction, rules });
      out.rows.push(row);
    }
    if (row?.answer === ANSWERS.setup && !held.cases.has(id)) {
      if (mine.some((c) => c.signalSession > session)) out.refused.push({ id, why: 'a_later_case_is_held' });
      else out.cases.push(caseOf({ row, prior: mine.filter((c) => c.independence.counts).at(-1) ?? null }));
    }
    if (!outcomes) continue;

    for (const kase of mine.filter(toFollow)) {
      assertOutcomeAllowed(kase.signalSession, [session]);
      const ownFund = fundHistory?.symbol === kase.sectorFund ? fundHistory : funds?.get(kase.sectorFund);
      const refusal = !onItsSchedule(kase) ? 'dates_not_its_schedule' : !ofThisRule(kase.levels, rules.levelsRule) ? 'levels_of_another_rule' : ownFund?.symbol !== kase.sectorFund ? 'fund_not_handed' : null;
      if (refusal) { out.refused.push({ id: kase.id, why: refusal }); continue; }
      const sessions = [...scheduleOf(kase.signalSession).holding, kase.saleSessionIfDue].filter((d) => d <= session);
      const args = { history, fundHistory: ownFund, nights, prices: priceSource({ history, fundHistory: ownFund, sessions }), readThrough: session, computedAt };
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
