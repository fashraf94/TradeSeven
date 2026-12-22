// api/_utils/setupScan/constants.js
//
// Beta task 5.2, session 1 — THE SETUP SCAN'S NAMES AND CHOICES (the build prompt of 21 Dec 2026, its Phase 0 report and
// the founder's rulings R-1 to R-14 of the same evening). Pure: no imports.
//
// WHAT ASTRA IS STILL BEING ASKED is one named choice each, so an answer is a change here and not a rewrite:
//   ELIGIBILITY           what makes a setup able to be the first independent case (question 1)
//   INDEPENDENCE_THROUGH  the first case's date through which later ones do not count (question 1, ruling R-14)
//   STOP_BAND_NIGHTS      which nights carry the stop band (question 2)
//   TIME_LIMIT_RESULT     which of a time limit's two values is its result (question 3); the prices themselves are handed
//                         in with their labels (priceSources.js), so another stand-in is another source
// The dates of the outcome fence are in fence.js.

/** The shape of every document this task will store (session 3). */
export const SCHEMA_VERSION = 1;
/** The scan's own version: the gate, the row, the case and the ending rules of this folder. A rule change is a new version. */
export const SCAN_VERSION = 'setup-scan/v1';
/** The setup family of these rows (tf-setup-v1), the suffix of every id: another family is another document beside them. */
export const FAMILY = 'tf1';

/**
 * How many calendar days of bars the adapter is handed, the session included: the 228's own request (130 days), so a gap
 * reads as a gap on both paths and never as a short history. Pinned to that path by parity.test.js.
 */
export const LOOKBACK_CALENDAR_DAYS = 130;

/** The three answers of a row. "Could not be judged" and "judged, nothing yet" are never the same value (rule 8). */
export const ANSWERS = Object.freeze({ setup: 'setup', nothingYet: 'nothing_yet', notJudged: 'not_judged' });
/** Why a judged stock shows nothing yet: the evaluator's own `invalid` reasons. */
export const NOTHING_YET_REASONS = Object.freeze(['regime', 'no_setup', 'extended']);
/** The gate's own reasons (ruling R-1), after the adapter's refusals and before the evaluator's verdict. */
export const GATE_REASONS = Object.freeze(['not_trusted', 'split_in_window', 'split_unverified', 'splits_unknown']);
/** The two checks an uptrend needs. Their downtrend mirrors are false in every uptrend, so they are never "what failed". */
export const UPTREND_CHECKS = Object.freeze(['regime_stack', 'slow_rising']);

/** Why a setup has no levels. */
export const LEVELS_WHY = Object.freeze({ breakout: 'no_levels_rule_for_breakout', none: 'no_levels', notASetup: 'not_a_setup' });

/** The slot a case is followed under: its length in sessions and its stop band are the idea book's own. */
export const SLOT = 'short';

/** 'levels_and_close_check': the setup has levels and passes the close check. 'any_setup': every setup found. */
export const ELIGIBILITY = 'levels_and_close_check';
/** The case field that ends the first case's cover: 'saleSessionIfDue' (ruling R-14) or 'dueSession'. */
export const INDEPENDENCE_THROUGH = 'saleSessionIfDue';
/** 'every_night': the band is a signal-night reading. 'outcome_nights': only where the fence lets an outcome be read. */
export const STOP_BAND_NIGHTS = 'every_night';
/** 'due_close': the due session's close, the settlement sale beside it (December's rule). 'settlement_sale': the reverse. */
export const TIME_LIMIT_RESULT = 'due_close';

/** Why the two earnings fields are null (ruling R-10). A live night's schedule cannot be filled in later: the loss is said. */
export const EARNINGS_WHY = Object.freeze({
  past: 'unknown_for_past_nights',
  live: 'not_read_and_lost_for_good',
  release: 'not_read',
});
