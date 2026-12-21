// src/config/dailyBarsFlags.js
//
// Beta task 5.1 — the nightly prices' switch (build prompt of 16 Dec 2026, rule 4; Phase 0 report
// docs/audits/20261216_PHASE0_NIGHTLY_BARS.md, question 11). A flag-source module of its own, registered in
// flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole
// namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads this
// flag; it is read by the server only (api/_utils/dailyBars/gate.js). No imports.

/**
 * DAILY_BARS_ENABLED — the nightly prices: api/cron/daily-bars.js downloads, for the latest completed session, the
 * vendor's whole-market file by its date (one request), keeps the rows of the 2,469 stocks of the research list, the
 * 11 sector funds and the five market funds exactly as fetched, extends each symbol's run of bars, and writes the
 * night's count. From session 2 it also downloads the night's splits file (one request) and keeps our symbols' exact
 * splits, then computes and stores the night's risk facts. It looks back five sessions and repairs a night that is not
 * complete, at most four downloads a run. Two runs a night, Tuesday to Saturday at 4:15 and 5:15 AM Central standard
 * time. No model call, no search.
 *
 * ON — TRUE (task 5.1's flip pull request, after #1197 merged and run stop 2's backfill stored 2 Jan to 18 Dec 2026;
 * the founder's rulings of 21 Dec 2026). Built dark in sessions 1 and 2. In ONE commit (BUILD_RULES §2) this literal
 * went true with this paragraph, the first row of dailyBarsFlags.test.js moved to true, its registration row turned
 * around (`.not.toMatch`), the DARK_BY_DESIGN entry in flagPinGuard.test.js was dropped, and
 * api/cron/daily-bars.dark.test.js was turned around (the switch on, on the real graph). To turn it off: ONE commit
 * sets this literal back to false and turns those rows back; with it false the cron answers `{ skipped: true }`
 * before it takes a Firestore handle or makes a request, and the stored nights, bars, lists and facts stay.
 */
// Pinned by: dailyBarsFlags.test.js, daily-bars.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const DAILY_BARS_ENABLED = true;
