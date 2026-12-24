// api/_utils/setupScan/constants.js
//
// Beta task 5.2, session 1 — THE SETUP SCAN'S NAMES AND CHOICES (the build prompt of 21 Dec 2026, its Phase 0 report and
// the founder's rulings R-1 to R-14 of the same evening). Pure: no imports.
//
// What Astra was asked on 21 Dec 2026 is settled (the answers of 10:05 PM Central) and written where it is used: when a
// setup counts as independent (case.js), the date fence (fence.js), and the prices (priceSources.js, ending.js).

/** The shape of every document this task will store (session 3). */
export const SCHEMA_VERSION = 1;
/** The scan's own version: the gate, the row, the case and the ending rules of this folder. A rule change is a new version. */
export const SCAN_VERSION = 'setup-scan/v1';
/** The setup family of these rows (tf-setup-v1), the suffix of every id: another family is another document beside them. */
export const FAMILY = 'tf1';
/** The Diversifier's family (dv1.js; the plan thread's prompt of 22 Dec 2026, card 5 of the card coverage count). */
export const DV1_FAMILY = 'dv1';
/** The Contrarian's family (ct1.js; the plan thread's prompt of 23 Dec 2026, card 17 of the card coverage count). */
export const CT1_FAMILY = 'ct1';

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
export const LEVELS_WHY = Object.freeze({ breakout: 'no_levels_rule_for_breakout', none: 'no_levels', nothingYet: 'not_a_setup', notJudged: 'not_judged' });
/** Why a setup of `dv1` has levels and no target among them: the high of the 20 sessions before is not above the close. */
export const NO_TARGET_WHY = 'prior_high_not_above_close';
/** Why a setup of `ct1` has levels and no target among them: the 20-session average of closes is not above the close. */
export const NO_AVERAGE_TARGET_WHY = 'average_not_above_close';

/** The slot a case is followed under: its length in sessions and its stop band are the idea book's own. */
export const SLOT = 'short';

/** The case field that ends the first case's cover: its scheduled settlement-sale session (ruling R-14; Astra, 21 Dec 2026). */
export const INDEPENDENCE_THROUGH = 'saleSessionIfDue';

/** Why the two earnings fields are null (ruling R-10). A live night's schedule cannot be filled in later: the loss is said. */
export const EARNINGS_WHY = Object.freeze({
  past: 'unknown_for_past_nights',
  live: 'not_read_and_lost_for_good',
  release: 'not_read',
});
