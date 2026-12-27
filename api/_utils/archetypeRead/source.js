// api/_utils/archetypeRead/source.js
//
// Beta task 6.5 — THE ONE DOOR TO WHAT THE READ'S PURE FILES USE from outside the folder (the way the setup scan's and the
// fact sheet's source.js are), so another task's import guard names this one file for them. All of it is called as it is:
// nothing is copied and nothing there is changed.
//
// Only constants and pure functions pass through, from modules that import nothing of the project themselves: no reader
// that takes a database, no store, no run. The scan's read door and the reads of a player's agent and plans are
// reader.js's alone.

// the setup scan (task 5.2): a row's three answers, the three families' names, the scan's own version, and its words for
// why a setup has no levels or no target
export { ANSWERS as ROW_ANSWERS, CT1_FAMILY, FAMILY as TF1_FAMILY, DV1_FAMILY, LEVELS_WHY, NO_AVERAGE_TARGET_WHY, NO_TARGET_WHY, SCAN_VERSION } from '../setupScan/constants.js';

// the Trend Follower's rule set: its identity, and the volume multiple a breakout needs (never restated here)
export { TF_SETUP_V1_THRESHOLDS, describeRuleSet } from '../setupEvaluator/thresholds.js';

// exact decimals, for writing a number to the cent without a floating-point slip
export { multiplyDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';

// the sectors' display names, by the sector id a row carries
export { STOCK_UNIVERSE } from '../rankingConfig.js';
