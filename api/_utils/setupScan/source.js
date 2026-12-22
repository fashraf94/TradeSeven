// api/_utils/setupScan/source.js
//
// Beta task 5.2, session 1 — THE ONE DOOR TO THE NIGHTLY PRICES (task 5.1). Everything this folder uses of that library
// is named here and nowhere else, so its import guard and the research list's boundary test each name this one file. All
// of it is called as it is: nothing is copied and nothing there is changed.
//
// Only pure functions and constants pass through: no reader that takes a database, no store, no run. The rows are built by
// the same three calls 5.1's own row reader makes for one stock (historyOf, splitAnswerAt, asAdapterRows), over bars read
// once for the whole list; rows.test.js proves them equal to that reader's on one database.

export { COLLECTIONS, FIRST_SESSION } from '../dailyBars/constants.js';
export { historyOf, splitAnswerAt } from '../dailyBars/facts.js';
export { asAdapterRows } from '../dailyBars/reader.js';
export { basisOf, sessionOf } from '../dailyBars/splits.js';
export { kindOf, sectorIdOf, sectorFundOf, LIST_VERSION } from '../dailyBars/list.js';
