// src/config/setupScanFlags.js
//
// Beta task 5.2, session 3 — the switch of the setup scan's nightly job (build prompt of 22 Dec 2026). A flag-source module
// of its own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole namespace
// in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads this flag; it is read by
// the server only (api/_utils/setupScan/switch.js). No imports.

/**
 * SETUP_SCAN_ENABLED — the nightly job that keeps the setup scan's rows and cases: api/cron/setup-scan.js reads the kept
 * nightly prices (task 5.1), makes one row for every stock of the list and one case for every setup, adds each case's fill
 * check and ending when they are due, and stores the night's counts. It writes only its own four collections
 * (setupScanRows, setupScanCases, setupScanNights, setupScanState), makes no model call, no search and no vendor request,
 * and changes no plan, agent or player document. Two runs a night, Tuesday to Saturday at 5:35 and 6:35 AM Central standard
 * time, from the night of 21 Dec 2026 on. Nothing reads what it stores yet.
 *
 * OFF until the founder turns it on, after the rules for the four collections are deployed (the build record's go-live
 * steps). In ONE commit (BUILD_RULES §2) that pull request sets this literal to true with this paragraph, moves
 * setupScanFlags.test.js and setup-scan.dark.test.js, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js. With it off
 * the job answers `{ skipped: true }` before it takes a Firestore handle.
 */
// Pinned by: setupScanFlags.test.js, setup-scan.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const SETUP_SCAN_ENABLED = false;
