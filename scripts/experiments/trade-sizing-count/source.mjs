// scripts/experiments/trade-sizing-count/source.mjs
//
// Beta task 6.2, session 2, THE OFFLINE COUNT: ITS ONE DOOR TO THE REPOSITORY. Every function and constant the count uses
// of the nightly prices (task 5.1), the setup scan (task 5.2), the practice book and the sizing rule is named here and
// nowhere else, so each import guard names this one file. All of it is called as it is: nothing is copied and nothing
// there is changed.
//
// WHAT COMES THROUGH, AND WHY.
//   the measurement's loader   the saved file as the database task 5.1's own readers take (setup-scan-2026/offline.mjs),
//                              so the count's histories and split answers are the ones the scan's 2026 measurement read
//   the nightly prices         the two readers of that file; the 61-session window and the 20-session dollar volume, by
//                              their own functions; a stock's own facts, for the one test that needs them
//   the scan                   its families and each one's own plan of a night, so every setup counted is the case the scan
//                              would keep; its gate for a window, asked whether a "not trusted" date is inside the 61 bars
//   the practice book          its starting capital and its cost tiers
//   the sizing rule            the rule at the choice
//
// WHAT DOES NOT. Nothing that holds an outcome: not the measurement's cases, rows or summary, and no file of an earlier
// run. The scan's plan is called with `outcomes: false` and follows no case (count.test.js holds that, and that bars
// dated after a setup's signal night change nothing). No store, no network, no model.

export { hashOf } from '../setup-scan-2026/files.mjs';
export { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';

export { dollarVolumeOf, rankSwings, symbolFactsOf, windowOf } from '../../../api/_utils/dailyBars/facts.js';
export { readHistories, readNightAnswers } from '../../../api/_utils/dailyBars/factsRun.js';

export { FAMILIES } from '../../../api/_utils/setupScan/families.js';
export { windowRefusalOf } from '../../../api/_utils/setupScan/gate.js';
export { ROW_FACTS } from '../../../api/_utils/setupScan/row.js';
export { historyOf, kindOf, LIST_VERSION, sectorFundOf, sessionsBack, splitAnswerAt } from '../../../api/_utils/setupScan/source.js';

export { MANDATE_FRICTION_TIERS } from '../../../api/_utils/mandateConfig.js';
export { IDEA_BOOK_STARTING_CAPITAL_USD } from '../../../api/_utils/practiceField/constants.js';
export { FOLLOW_ONLY_REASONS, LIMIT_ORDER, MONEY_ANSWERS, RISK_OPTIONS, TRADE_SIZING_VERSION, sizeTradeOf } from '../../../api/_utils/practiceField/tradeSizing.js';
