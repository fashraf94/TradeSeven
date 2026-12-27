// api/_utils/planPicture/model.js
//
// Pilot build S3 — THE PICTURE'S NAMES: its version, its states, its sizes, and every reason it can give by name. Data
// only: it imports nothing. None of these names is a sentence: the player's words are archetypeRead/lines.js's.

/** The picture's own rules and shape. A change of either is a new version. */
export const PICTURE_VERSION = 'plan-picture/1';
/** The pattern's replay's (replay.js). */
export const REPLAY_VERSION = 'pattern-replay/1';

/** The days drawn, and the fund's. */
export const CANDLE_DAYS = 60;
export const FUND_DAYS = 20;

/**
 * The one state that is the picture's own. The other five are the archetype read's answers, passed on as they are
 * (archetypeRead/model.js ANSWERS): found, waiting, nothing_yet, not_judged, not_computed_yet.
 */
export const NOT_AVAILABLE = 'not_available';

/** Why there is no picture at all: nothing but the state, this reason, the night and the labels is answered. */
export const NO_PICTURE = Object.freeze({
  // the player's archetype has no pattern of its own on main: the archetype read's own two reasons, passed on
  noArchetype: 'no_archetype',
  noFamily: 'archetype_has_no_family',
  // one picture, one night (the addition's ruling 7)
  twoNights: 'two_nights',
  // the stock's prices
  noBarTonight: 'no_bar_tonight',
  tooLittleHistory: 'too_little_history', // fewer sessions than the drawn days' averages need
  splitCheckTooShort: 'split_check_too_short', // enough to draw, and the stored split check, which looks further back, stopped there
  missingBar: 'missing_bar',
  badPrice: 'price_unusable',
  // its splits (rule 5)
  notTrusted: 'not_trusted',
  splitNoRatio: 'split_no_exact_ratio',
  splitsUnknown: 'splits_unknown',
  splitCheckNotHeld: 'split_check_not_held', // no stored split check for the stock and night
  // defects: the practice run counts them, and each count must be zero
  differsFromTheRow: 'differs_from_the_row', // a drawn line's last value is not the stored row's number
  rowNotUnderstood: 'row_not_understood', // the row lacks a check or a number a step needs
});

/** Why there is no picture for what was asked, or the switch is off: the reader's reasons, and the one the route's answer adds. */
export const REFUSALS = Object.freeze({
  off: 'off',
  planUnreadable: 'plan_unreadable',
  planNotThePlayers: 'plan_not_the_players',
  planNotFollowed: 'plan_not_followed',
  formUnreadable: 'form_unreadable',
  formNotThePlayers: 'form_not_the_players',
  formNotFinished: 'form_not_finished',
  formFollowed: 'form_already_followed', // a plan was made from it: that plan is what may be asked about
  notFound: 'not_found', // answer.js's: no plan and no form of this player's by that id, whoever else's it is
  noReplay: 'no_replay_for_this_family', // held.js's, of a replay alone: the pattern has steps and a picture, and no replay is built for it
});

/** Why one part, one step or one number is not there, while the picture is. */
export const WHY = Object.freeze({
  // a step
  afterAStep: 'after_a_step_that_does_not_hold',
  coverNotKnown: 'cover_not_known', // the archetype read's own reason: another followed plan's sector could not be read
  splitInWindow: 'split_in_window',
  // a level
  nothingPlays: 'nothing_plays',
  stepBefore: 'a_step_before_does_not_hold',
  levelsRuleNotKnown: 'levels_rule_not_known', // the row's levels rule is not the one the step lines were written for
  notThisFamilys: 'not_this_patterns_rule',
  notJudged: 'not_judged',
  // the fund
  noSectorFund: 'no_sector_fund',
  // the plan's marks
  notAPrice: 'wrong_if_is_not_a_price',
  notADate: 'wrong_if_is_not_a_date',
  splitSince: 'split_since_it_was_set',
  noReportStored: 'no_report_stored',
  notStored: 'not_stored',
  // the usual range
  ruleNotSet: 'rule_not_set_yet',
  // the bands
  noBand: 'no_band_found',
});

/**
 * Why the replay has no picture of the night the plan came in, no days since it, or no number of tonight: its own reasons. Where a
 * night's own picture or window cannot be drawn, that one's reason (NO_PICTURE) is passed on as it is.
 */
export const REPLAY_WHY = Object.freeze({
  startNotKnown: 'start_not_known', // the plan has no time of its own that can be read
  nightNotFinished: 'night_not_finished', // followed after the scan's latest finished night: that night is still to come
  rowNotKept: 'row_not_kept', // no row of the stock is stored for the night
  rowOfOtherRules: 'row_of_other_rules', // one is, and other rules made it
  splitSince: 'split_since', // the stock split between that night and tonight's
  splitNotKnown: 'split_not_known', // whether it did cannot be said of every day in between
  tooLongAgo: 'too_long_ago', // that night is older than the stored split check looks back
});

/** Where a step's number came from: "said to be so" when it is counted here (the lines file, section 12, ruling 3). */
export const FROM = Object.freeze({ row: 'row', bars: 'counted_from_the_bars' });
