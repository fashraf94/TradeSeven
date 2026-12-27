// api/_utils/companyReports/reader.js
//
// THE STORED REPORT DATES, READ BY SYMBOL (monitoring in tabs, the server half, Part A). For the update panel's calendar, the
// pattern's replay and the nightly run itself. It writes nothing, asks no vendor and names no player.

import { REPORT_DATES_COLLECTION, isReportSymbol, reportDatesOf } from './model.js';

/** Documents read by id in one request. */
const READ_MAX = 300;

/**
 * What is stored for each of these stocks: a Map from the symbol to its dates (model.js reportDatesOf), or null where no
 * document is kept, or none that can be read. One document a stock, each stock once; a symbol no document can be kept
 * under has no entry. No symbol, no read.
 */
export async function readReportDates(db, symbols) {
  const list = [...new Set((Array.isArray(symbols) ? symbols : []).filter(isReportSymbol))];
  const stored = new Map(list.map((s) => [s, null]));
  for (let i = 0; i < list.length; i += READ_MAX) {
    const snaps = await db.getAll(...list.slice(i, i + READ_MAX).map((s) => db.collection(REPORT_DATES_COLLECTION).doc(s)));
    for (const snap of snaps) if (snap.exists) stored.set(snap.id, reportDatesOf(snap.data(), snap.id));
  }
  return stored;
}
