// api/_utils/planPicture/source.js
//
// Pilot build S3 — THE ONE DOOR TO WHAT THE PICTURE'S PURE FILES USE from outside the folder, so each other task's import
// guard names this one file for them. All of it is called as it is: nothing is copied and nothing there is changed.
//
// Only constants and pure functions pass through. The readers that take a database are reader.js's alone.

// the nightly prices (task 5.1): a window of sessions with every split answered, and the restating of bars
export { historyOf, sessionsBack, windowOf } from '../dailyBars/facts.js';
export { restateBars } from '../dailyBars/splits.js';

// the corporate actions no reader may take on trust (the founder's list)
export { NOT_TRUSTED_VERSION, notTrustedIn } from '../corporateActionsNotTrusted.js';

// the scan's own functions (task 5.2): the averages, the prior high and low with their days and the last three lows; the
// extension limit; the moves over 20 sessions; the stored splits by their date; a setup's sessions
export { computeTfFacts, entryChecks } from '../setupEvaluator/tfSetupV1.js';
export { TF_SETUP_V1_THRESHOLDS } from '../setupEvaluator/thresholds.js';
export { compareDecimal, toDecimal } from '../setupEvaluator/evidenceValues.js';
export { strengthOf } from '../setupScan/dv1.js';
export { exactSplitsIn } from '../setupScan/rows.js';
export { scheduleOf } from '../setupScan/schedule.js';
export { CT1_FAMILY, DV1_FAMILY, FAMILY as TF1_FAMILY, LEVELS_WHY } from '../setupScan/constants.js';

// the archetype's read (task 6.5): its answers, its cut for a player, its rules for a placeholder's value and its words
export { ANSWERS, COVER_NOT_KNOWN_REASON, ROW_NOT_UNDERSTOOD, STATES } from '../archetypeRead/model.js';
export { CT_CHECKS, CT_VOLUME_FLOOR, DV_CHECKS, NIGHT, PATTERNS, SECTOR, VOLUME_FLOOR, ctVolumeMultiple, level, reading, volumeMultiple } from '../archetypeRead/families.js';
export { LABELS, LINES_VERSION, PLAY_THE_PATTERN, TILE_LINES } from '../archetypeRead/lines.js';
export { dayText, priceText, tenthsText, unitsOf } from '../archetypeRead/format.js';
export { coverOf, coverStocksOf, filled, planReadOf, valueOf } from '../archetypeRead/read.js';
export { playerViewOf } from '../archetypeRead/view.js';

// the older level detector of the research window (question 2 of the build prompt). It imports nothing and reads no page,
// so it runs here unchanged; src/services/levelDetection.js must stay loadable by the server (format.test.js loads it).
export { detectLevels } from '../../../src/services/levelDetection.js';
