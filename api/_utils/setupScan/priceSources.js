// api/_utils/setupScan/priceSources.js
//
// Beta task 5.2, session 1 — WHERE THE PRICES OF A FOLLOWED SETUP COME FROM (ruling R-4), pure. The walk (ending.js)
// chooses no price of its own: the caller hands in dated tables, one per moment, for the stock and for its sector fund, and
// every price carries a label that names its source.
//
//   { entry, stopSale, settlementSale, dueClose }, each { stock: { [session]: { price, source } }, fund: { the same } }
//
// A session a table does not hold has no price, and that is said. The four moments are apart, so one can change alone.
//
// ONE source is shipped for the entry and the two sales: the session's raw official open, from the kept nightly bar. The
// nightly prices hold no 10:00 AM price, so its label says what it is, a DAILY-OPEN PROXY, and it is never shown as equal
// to a first-window fill (Astra, 21 Dec 2026). A stop's sale takes that open as it is: no lower of two readings of the day,
// which would be hindsight. Another source is another function here. The due session's value is no sale: it is that
// session's official close, December's valuation, under its own label.

export const DAILY_OPEN_PROXY = 'daily_open_proxy';
export const OFFICIAL_CLOSE = 'official_close';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

function pricesOf(history, sessions, field, source) {
  const out = {};
  for (const d of sessions) {
    const price = history?.byDate.get(d)?.[field];
    if (isPrice(price)) out[d] = { price, source };
  }
  return out;
}

/** The entry and both sales at the session's official open, the due value at its official close, for `sessions` only. */
export function dailyPricesOf({ history, fundHistory, sessions }) {
  const opens = { stock: pricesOf(history, sessions, 'open', DAILY_OPEN_PROXY), fund: pricesOf(fundHistory, sessions, 'open', DAILY_OPEN_PROXY) };
  const closes = { stock: pricesOf(history, sessions, 'close', OFFICIAL_CLOSE), fund: pricesOf(fundHistory, sessions, 'close', OFFICIAL_CLOSE) };
  return { entry: opens, stopSale: opens, settlementSale: opens, dueClose: closes };
}
