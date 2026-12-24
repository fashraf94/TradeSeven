// api/_utils/offeredDirections/source.js
//
// Pilot build S2 — THE ONE DOOR TO WHAT THIS FOLDER'S PURE FILES USE from outside it, so each other task's import guard
// names this one file for them. All of it is called as it is: nothing is copied and nothing there is changed.
//
// Only constants and pure functions pass through. The two readers that take a database are reader.js's alone.

// the nightly prices (task 5.1): a window of sessions with every split answered; the sessions before a night; the latest
// night whose prices are final; the stores' names; the sizes the footnote's two numbers come from
export { sessionsBack, windowOf } from '../dailyBars/facts.js';
export { latestFetchableSession } from '../dailyBars/run.js';
export { COLLECTIONS, FACT_WINDOWS, UNUSUAL_LINE_RANK } from '../dailyBars/constants.js';

// the nightly list: its stocks, each one's sector, the sector funds and the market funds, and the list's version
export { LIST_STOCKS, LIST_VERSION, MARKET_FUNDS, SECTOR_FUNDS, kindOf, sectorIdOf } from '../dailyBars/list.js';

// the corporate actions no reader may take on trust (the founder's list)
export { NOT_TRUSTED_VERSION, notTrustedIn } from '../corporateActionsNotTrusted.js';
