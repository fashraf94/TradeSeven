// scripts/experiments/setup-lab/constants.mjs
//
// The offline setup lab: its names and its few choices. Pure: no imports. The lab counts where a card fires and nothing else
// (rule 1): there is no name here for a return, an ending, a win or a loss, because the lab has none.

/** The lab's own version: the readings, the card form, the runner and the tables. Any change to what a number means is a new one. */
export const LAB_VERSION = 'setup-lab/1';

/** The last night the input may hold. The loader refuses a file read through another night, or holding anything dated after it. */
export const LAST_NIGHT = '2026-12-18';

/** Every card and variant in the lab says this of itself, and every table says it of them (rule 6). */
export const UNTESTED = 'untested';

/** The three answers of a card on a stock and a night. "Could not be judged" is never "no" (rule 4). */
export const RESULT = Object.freeze({ fire: 'fire', no: 'no', notJudged: 'not_judged' });

/**
 * Why a reading is not known, in the order a window is tested: the first that holds is the one given. The first three are the
 * nightly prices' own names for a window that is not held; the next four are the scan's gate's; the rest belong to one
 * reading's own numbers.
 */
export const WHY = Object.freeze({
  noBar: 'no_bar_tonight',
  tooFew: 'too_few_sessions',
  gap: 'gap_in_window',
  notTrusted: 'not_trusted',
  split: 'split_in_window',
  splitUnverified: 'split_unverified',
  splitsUnknown: 'splits_unknown',
  volume: 'unusable_volume',
  zeroRange: 'zero_range',
  zeroLevel: 'level_not_above_zero',
  noFund: 'no_sector_fund',
  fundsMissing: 'sector_funds_not_all_in_input',
  noSpy: 'spy_not_in_input',
  oldestSplitAnswer: 'oldest_split_answer_missing',
});

/** Whose prices a reading is taken on. A reason from another symbol's prices says whose. */
export const ON = Object.freeze({ stock: 'stock', sectorFund: 'sector_fund', spy: 'spy' });
export const ON_PREFIX = Object.freeze({ stock: '', sector_fund: 'fund_', spy: 'spy_' });
export const SPY = 'SPY';

/** The comparisons a condition may make. */
export const OPS = Object.freeze(['>', '>=', '<', '<=']);

/** The most sessions a window, a shift or a wrapper may ask for: the file holds 243 nights. */
export const MAX_SESSIONS = 250;

/** The most comparisons a card's conditions may unfold into: a wrapper inside a wrapper multiplies. */
export const MAX_COMPARISONS = 5000;

/**
 * How many sector funds there are: "the 11". A place among the sector funds is a place among all of them, so the reading is
 * not known unless the input holds exactly this many. Written here, not read from the nightly prices' list module, so the lab
 * adds no reader to that module; a test holds that the stocks' sectors name exactly this many funds between them.
 */
export const SECTOR_FUND_COUNT = 11;

/** The reasons a suggestion may give (session 2): a short fixed list, none of them a result. */
export const SUGGESTION_REASONS = Object.freeze(['fired_too_early', 'fired_too_late', 'fired_too_often', 'fired_too_rarely', 'missed_a_condition', 'one_condition_too_many', 'worth_a_look']);

/** A refusal a person can act on: a malformed card, reading, variant or suggestion. */
export class LabError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LabError';
  }
}
