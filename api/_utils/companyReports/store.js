// api/_utils/companyReports/store.js
//
// THE ONE WRITE OF THE REPORT DATES (monitoring in tabs, the server half, Part A): one stock's document, whole. Only the
// nightly run calls it (run.js), and only for a stock the vendor answered for. The collection is server-only:
// firestore.rules denies every client.

import { REPORT_DATES_COLLECTION } from './model.js';

/** Keep one stock's document (model.js recordAfterRead made it). */
export async function writeReportDates(db, { symbol, record }) {
  const ref = db.collection(REPORT_DATES_COLLECTION).doc(symbol);
  await ref.set(record);
}
