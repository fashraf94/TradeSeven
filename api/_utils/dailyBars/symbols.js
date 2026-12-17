// api/_utils/dailyBars/symbols.js
//
// Beta task 5.1 — THE SYMBOL MAP, in one place (build prompt rule 9). Our lists spell a share class with a dash
// (BRK-B, BF-B, MOG-A: 17 of the 2,469). The vendor is asked with the same dash and a `.US` suffix by the existing
// formatter, marketDataCache.js formatEODHDSymbol, which this module calls and never copies. A row of the vendor's
// whole-market file names its symbol in `code`; whether that code carries a dot or a dash for a share class, and
// whether it carries `.US`, is not recorded anywhere in the repo (ASSUMED; run stop 1 reports it), so the reverse map
// reads both: upper case, a trailing `.US` dropped, a dot read as a dash. Two rows that land on one of our symbols are
// never chosen between (file.js counts them `duplicate_rows`).

import { formatEODHDSymbol, getCleanSymbol } from '../marketDataCache.js';

const OUR_SPELLING = /^[A-Z0-9][A-Z0-9-]*$/;

/** Our spelling → the vendor's request code (BRK-B → BRK-B.US), by the existing formatter. */
export function vendorCodeOf(symbol) {
  return formatEODHDSymbol(getCleanSymbol(symbol), false);
}

/** A bulk row's `code` → our spelling, or null when it cannot be one of ours. */
export function ourSymbolOfCode(code) {
  if (typeof code !== 'string') return null;
  const s = code.trim().toUpperCase().replace(/\.US$/, '').replace(/\./g, '-');
  return OUR_SPELLING.test(s) ? s : null;
}
