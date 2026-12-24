// scripts/experiments/setup-lab/source.mjs
//
// The offline setup lab (the plan thread's prompt of 22 Dec 2026), ITS ONE DOOR TO THE REPOSITORY. Every function and constant
// the lab uses of the nightly prices (task 5.1), the setup scan (task 5.2), the Trend Follower's rule set and the shared
// indicator math is named here and nowhere else, so each import guard names this one file. All of it is called as it is:
// nothing is copied and nothing there is changed.
//
// WHAT COMES THROUGH, AND WHY.
//   the measurement's loader      the saved file as the database task 5.1's own readers take (setup-scan-2026/offline.mjs), so
//                                 the lab's histories and split answers are the ones the scan's 2026 measurement read
//   the nightly prices            the two readers of that file; the facts the scan's rows copy (the daily swing and its list
//                                 rank, the dollar volume and its tier, the sector fund's move), by their own functions
//   the scan                      its gate for a window (the "not trusted" dates and the splits), its judge and its levels for
//                                 a card that names a levels rule, its schedule for the independence mark
//   the rule set                  the Trend Follower's thresholds, the exact decimals, the volume policy
//   the indicator math            the app's own averages, ranges, bands, RSI, MACD and relative strength
//
// WHAT DOES NOT. Nothing that computes an outcome: not the scan's ending.js, stageB.js or priceSources.js, and not the
// measurement's own door (it re-exports them). No store, no network, no model. lab.guard.test.js holds each of these.

export { hashOf } from '../setup-scan-2026/files.mjs';
export { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';

export { FACT_WINDOWS } from '../../../api/_utils/dailyBars/constants.js';
export { SECTOR_FUNDS } from '../../../api/_utils/dailyBars/list.js';
export { dollarVolumeOf, liquidityTierOf, rankSwings, sectorFundFactOf, splitAnswerAt, swingOf, symbolFactsOf } from '../../../api/_utils/dailyBars/facts.js';
export { readHistories, readNightAnswers } from '../../../api/_utils/dailyBars/factsRun.js';

// the scan's own case and row are for the parity checks and the tests: the lab's answers are set beside them, never made by them
export { caseOf } from '../../../api/_utils/setupScan/case.js';
export { ANSWERS, INDEPENDENCE_THROUGH } from '../../../api/_utils/setupScan/constants.js';
export { DV1 } from '../../../api/_utils/setupScan/dv1.js';
export { windowRefusalOf } from '../../../api/_utils/setupScan/gate.js';
export { AVERAGE_LEVELS_RULE, averageLevelsFor, checkAt, levelsFor } from '../../../api/_utils/setupScan/levels.js';
export { rowOf } from '../../../api/_utils/setupScan/row.js';
export { evidenceFor } from '../../../api/_utils/setupScan/rows.js';
export { scheduleOf } from '../../../api/_utils/setupScan/schedule.js';
export { historyOf, kindOf, LIST_VERSION, sectorFundOf, sectorIdOf } from '../../../api/_utils/setupScan/source.js';

export { addDecimal, compareDecimal, divideByInteger, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
export { MIN_COMPLETED_BARS, TF_SETUP_V1_THRESHOLDS } from '../../../api/_utils/setupEvaluator/thresholds.js';
export { classifyVolume } from '../../../api/_utils/setupEvaluator/volumePolicy.js';

export { computeRS } from '../../../api/_utils/indexIntelligence.js';
export { calculateATR, calculateBollingerBands, calculateMACD, calculateNR7, calculateRSISeries, calculateSMA } from '../../../api/_utils/technicalCalculations.js';

export { LEVELS_RULE } from '../../../src/components/Research/ChartRead/setupLevels.js';
