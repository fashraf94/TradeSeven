// api/_utils/factSheet/source.js
//
// Beta task 5.3 — THE ONE DOOR TO WHAT THE FACT SHEET'S PURE FILES USE from outside the folder (the way the setup scan's
// source.js is), so the import guards of the nightly prices, the wakes and the lists each name this one file for them.
// All of it is called as it is: nothing is copied and nothing there is changed.
//
// Only pure functions and constants pass through: no reader that takes a database, no store, no run. Those are
// reader.js's alone.

// the nightly prices (task 5.1): the calendar's sessions, a window with its split answers, and the list
export { FIRST_SESSION, FACT_NAMES } from '../dailyBars/constants.js';
export { FUND_FACTS, sessionsBack, splitAnswerAt, windowOf } from '../dailyBars/facts.js';
export { SECTOR_FUNDS, kindOf, listRecord, sectorFundOf } from '../dailyBars/list.js';
export { sessionOf } from '../dailyBars/splits.js';
export { classifyVolume } from '../setupEvaluator/volumePolicy.js';

// the dates code does not trust (task 5.2)
export { CORPORATE_ACTIONS_NOT_TRUSTED, NOT_TRUSTED_VERSION } from '../corporateActionsNotTrusted.js';

// names and sectors, as data
export { ALL_TICKERS, STOCK_UNIVERSE } from '../rankingConfig.js';
export { researchNameOf } from '../researchUniverse.js';
export { GAME_COMPANY_NAMES } from '../sharedResearch/gameCompanyNames.js';

// a plan's dates (tasks 1.2, 2.1 and 3.1)
export { etDateOf } from '../sharedResearch/session.js';
export { planMadeSessionOf } from '../planWakes/rules.js';
export { EARNINGS_AHEAD_SESSIONS, HEADS_UP_SESSIONS, earningsUnknownReasonOf } from '../planWakes/earnings.js';
export { CHECK_REQUEST_RECENT_MAX } from '../planWakes/requests.js';
export { WAKE_STATES, isIsoDay, sessionAheadOf, wakeIdOf } from '../planWakes/model.js';

/** What a fact read from code, not from a stored document, says it came from. */
export const FROM_CODE = Object.freeze({
  list: 'code:api/_utils/dailyBars/list.js',
  sectors: 'code:api/_utils/rankingConfig.js',
  gameNames: 'code:api/_utils/sharedResearch/gameCompanyNames.js',
  listNames: 'code:api/_utils/researchUniverse.js',
  notTrusted: 'code:api/_utils/corporateActionsNotTrusted.js',
});

/** The day the 228 game companies' names were fetched (gameCompanyNames.js, "Source"; stock.test.js holds the two equal). */
export const GAME_NAMES_ON = '2026-11-26';

/**
 * The day the 228 last changed (rankingConfig.js: eleven tickers left that day). Which stocks they were before it is not
 * kept, so the sheet does not say for an earlier night. stock.test.js holds the very list: a change of it moves this day too.
 */
export const GAME_LIST_ON = '2026-10-25';
