// api/_utils/setupScan/case.js
//
// Beta task 5.2, session 1 — THE KEPT SETUP ROW, one case for every setup found (the casebook's first pages; Phase 0,
// question 6; rulings R-4, R-6, R-10 and R-14), pure.
//
// CREATED ON THE SIGNAL NIGHT, WITH WHAT THAT NIGHT KNEW: the levels, the schedule, the close check, the stop band, the
// independence mark. Nothing the next session brings is in it. Two things are added later, once each:
//   fillCheck   the morning after the entry session (withFillCheck); a case is followed only when both checks pass
//   ending      when it ends (withEnding)
// Each refuses to write over one already there, so neither can be written twice or changed.
//
// WHERE A CASE STANDS (stateOf) is never read off a null alone: a case that was never followed is not an open one.
//
// INDEPENDENT CASES (Astra, 21 Dec 2026; R-14): the first eligible setup of a stock counts, and a later one does not when
// its ENTRY session is on or before the first one's scheduled last session, even if a stop ended the first early. The mark
// reads the schedule and the signal-night facts, never an outcome. Every case is kept; only the mark differs.
//
// EARNINGS (Astra, 21 Dec 2026): `scheduled_as_of` is what was known before the night and is never filled in afterwards;
// `actual_release` is for looking back only. Both are null in this task, each with why. When one is filled: a report before
// the open touches that session, one after the close touches the next.

import {
  EARNINGS_WHY, ELIGIBILITY, INDEPENDENCE_THROUGH, SCHEMA_VERSION, STOP_BAND_NIGHTS, ANSWERS,
} from './constants.js';
import { checkAt, stopBandOf } from './levels.js';
import { outcomeWindowOf } from './fence.js';
import { scheduleOf } from './schedule.js';

/** Can this setup be the first independent case? Known on its own night. `rule`: constants.js ELIGIBILITY. */
export function isEligible({ schedule, levels, closeCheck }, rule = ELIGIBILITY) {
  if (schedule === null) return false;
  if (rule === 'any_setup') return true;
  if (rule === 'levels_and_close_check') return levels !== null && closeCheck.passed === true;
  throw new TypeError(`setupScan case: no such eligibility rule: ${rule}`);
}

/**
 * The independence mark (see the header). `prior`: the stock's latest case that counts, found before this one, or null.
 * `first` names the case that covers this one; `through` is the date the cover lasts to.
 */
export function independenceOf({ eligible, signalSession, schedule, prior, through = INDEPENDENCE_THROUGH }) {
  if (prior && !(prior.signalSession < signalSession)) throw new Error('setupScan case: the nights of a stock are read in order, so an earlier case can only cover a later one');
  const covered = Boolean(prior && schedule && schedule.entrySession <= prior.independence.through);
  const counts = eligible && !covered;
  return { counts, eligible, first: covered ? prior.id : null, through: counts ? schedule[through] : covered ? prior.independence.through : null };
}

/** The stop band, where the fence's named choice allows it on this night. */
function bandFor(levels, signalSession, nights = STOP_BAND_NIGHTS) {
  if (levels === null) return null;
  if (nights === 'every_night') return stopBandOf(levels);
  if (nights === 'outcome_nights') return outcomeWindowOf(signalSession) ? stopBandOf(levels) : null;
  throw new TypeError(`setupScan case: no such choice of stop-band nights: ${nights}`);
}

/**
 * The case of a row that is a setup.
 * @param {{ row: object, prior: object|null, choices?: { eligibility?: string, through?: string, stopBandNights?: string } }} a
 *   `choices` lets a test read the other answers Astra may give; the scan passes none
 */
export function caseOf({ row, prior, choices = {} }) {
  if (row.answer !== ANSWERS.setup) throw new TypeError(`setupScan case: ${row.id} is not a setup`);
  const { levels } = row;
  const schedule = scheduleOf(row.session);
  const closeCheck = levels === null ? { passed: null, failed: ['no_levels'], tie: null } : checkAt(levels.close, levels);
  const eligible = isEligible({ schedule, levels, closeCheck }, choices.eligibility);
  const notFollowedWhy = levels === null ? 'no_levels' : !closeCheck.passed ? 'close_check' : schedule === null ? 'calendar_unsupported' : null;
  return {
    schemaVersion: SCHEMA_VERSION,
    id: row.id,
    symbol: row.symbol,
    signalSession: row.session,
    group: row.session,
    sectorId: row.sectorId,
    sectorFund: row.sectorFund,
    scan: structuredClone(row.scan),
    pattern: row.pattern,
    patternsSatisfied: [...row.patternsSatisfied],
    checks: structuredClone(row.entry.checks),
    levels: levels === null ? null : { ...levels },
    levelsWhy: row.levelsWhy,
    entrySession: schedule?.entrySession ?? null,
    dueSession: schedule?.dueSession ?? null,
    saleSessionIfDue: schedule?.saleSessionIfDue ?? null,
    closeCheck,
    stopBand: bandFor(levels, row.session, choices.stopBandNights),
    independence: independenceOf({ eligible, signalSession: row.session, schedule, prior, through: choices.through }),
    earnings: {
      scheduled_as_of: null,
      scheduled_why: row.reconstruction ? EARNINGS_WHY.past : EARNINGS_WHY.live,
      actual_release: null,
      actual_why: EARNINGS_WHY.release,
    },
    createdAt: row.computedAt,
    reconstruction: row.reconstruction,
    // added once each, on a later night
    followed: notFollowedWhy === null ? null : false,
    notFollowedWhy,
    fillCheck: null,
    ending: null,
  };
}

/** 'awaiting_fill_check' | 'not_followed' | 'open' | 'ended' */
export function stateOf(kase) {
  if (kase.followed === null) return 'awaiting_fill_check';
  if (kase.followed === false) return 'not_followed';
  return kase.ending === null ? 'open' : 'ended';
}

/** The case with its fill check, once. Followed only when it passed. */
export function withFillCheck(kase, fillCheck) {
  if (stateOf(kase) !== 'awaiting_fill_check' || kase.fillCheck !== null) throw new Error(`setupScan case: ${kase.id} already has its fill check, or is not waiting for one`);
  const followed = fillCheck.result === 'passed';
  return { ...kase, fillCheck, followed, notFollowedWhy: followed ? null : fillCheck.result === 'failed' ? 'fill_check' : 'fill_check_not_judged' };
}

/** The case with its ending, once. */
export function withEnding(kase, ending) {
  if (stateOf(kase) !== 'open') throw new Error(`setupScan case: ${kase.id} is not open, so it takes no ending`);
  return { ...kase, ending };
}
