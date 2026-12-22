// api/_utils/corporateActionsNotTrusted.js
//
// Beta task 5.2, session 1 (the founder's rulings R-1 and R-2 of 21 Dec 2026) — THE CORPORATE ACTIONS A READER MUST NOT
// TAKE ON TRUST. Data and one lookup; ZERO IMPORTS, so any reader may use it: the setup scan does, and task 3.1's
// reserved unusual-move trigger can.
//
// Each entry is one stock and a SPAN of dates, inclusive: from the session the price changed (`from`) to the date the
// vendor states for the action (`to`), or the one day when the two agree or the vendor states none. A reading whose
// window touches the span says "could not be judged: not trusted". Nothing is corrected here: no price, no volume and no
// ratio is restated by this list (ruling A-3, for the three spin-offs too), and no effective date is worked out by rule.
//
// The six entries are the founder's, from the nightly prices' record (docs/audits/20261217_BUILD_NIGHTLY_BARS_SESSION2.md,
// "The list"). `ratio` is the vendor's own text, kept for a reader of this file; no code computes with it. An entry is
// added, changed or removed only with a new NOT_TRUSTED_VERSION, which every row of the scan carries.

export const NOT_TRUSTED_VERSION = 'not-trusted/1';

const entry = (e) => Object.freeze(e);

export const CORPORATE_ACTIONS_NOT_TRUSTED = Object.freeze([
  entry({
    symbol: 'CBSH', kind: 'stock_dividend_likely', from: '2026-12-01', to: '2026-12-01', vendorDate: null, ratio: null,
    note: 'The raw close fell 7.09% (53.73 to 49.92). The vendor states no split; a 5% stock dividend is likely and not confirmed.',
  }),
  entry({
    symbol: 'CMCSA', kind: 'spin_off', from: '2026-01-05', to: '2026-01-05', vendorDate: '2026-01-05', ratio: '1067/1000',
    note: 'A ratio like a spin-off\'s value adjustment (not confirmed), which the vendor states as a share split.',
  }),
  entry({
    symbol: 'HON', kind: 'spin_off', from: '2026-06-29', to: '2026-06-29', vendorDate: '2026-06-29', ratio: '1907/2000',
    note: 'A ratio like a spin-off\'s value adjustment (not confirmed), which the vendor states as a share split.',
  }),
  entry({
    symbol: 'SPGI', kind: 'spin_off', from: '2026-07-01', to: '2026-07-01', vendorDate: '2026-07-01', ratio: '1057/1000',
    note: 'A ratio like a spin-off\'s value adjustment (not confirmed), which the vendor states as a share split.',
  }),
  entry({
    symbol: 'ENHA', kind: 'reverse_split', from: '2026-10-26', to: '2026-10-29', vendorDate: '2026-10-29', ratio: '1/10',
    note: 'The price stepped on 26 Oct (1.10 to 10.90); the vendor dates the split 29 Oct.',
  }),
  entry({
    symbol: 'MSGK', kind: 'unknown', from: '2026-10-26', to: '2026-10-27', vendorDate: '2026-10-27', ratio: '1328/1000',
    note: 'The price stepped on 26 Oct (388.63 to 289.45); the vendor dates the action 27 Oct.',
  }),
]);

/**
 * The first entry for `symbol` whose span touches the dates `from` to `to` (YYYY-MM-DD, inclusive at both ends), or null.
 * Inclusive on purpose: a window that only begins on the span's last day still holds that date, and says so.
 */
export function notTrustedIn(symbol, from, to) {
  return CORPORATE_ACTIONS_NOT_TRUSTED.find((e) => e.symbol === symbol && e.from <= to && e.to >= from) ?? null;
}
