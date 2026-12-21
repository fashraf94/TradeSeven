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
 * OFF — FALSE (built dark, session 1 of task 5.1). With it false the cron answers `{ skipped: true }` before it takes
 * a Firestore handle or makes a request. The founder turns it on in a flip pull request after the merge and the
 * backfill (Phase 0 report, question 11), which in ONE commit (BUILD_RULES §2) sets this literal to true with this
 * paragraph, moves the first row of dailyBarsFlags.test.js to true, turns the DARK_BY_DESIGN expect of its
 * registration row around (`.not.toMatch`), drops the DARK_BY_DESIGN entry in flagPinGuard.test.js, and turns
 * api/cron/daily-bars.dark.test.js (the switch-off rows on the real graph) around or drops it.
 */
// Pinned by: dailyBarsFlags.test.js, daily-bars.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const DAILY_BARS_ENABLED = false;
