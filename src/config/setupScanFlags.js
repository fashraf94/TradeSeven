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
 * ON — TRUE (its own pull request, on the plan thread's prompt of 22 Dec 2026: after the job, its indexes and the fix for its
 * memory were merged (#1212, #1214, #1215), the founder had deployed the indexes, and the nightly prices held 21 Dec 2026 as
 * complete, with its facts). A deploy of the rules is NOT a condition: firestore.rules ends in a rule that denies everything it
 * does not name, so the four collections are closed to every client already, and their own blocks say the same thing again.
 *
 * Built dark in session 3. In ONE commit (BUILD_RULES §2) this literal went true with this paragraph, the pin row and the
 * registration row of setupScanFlags.test.js turned round, the DARK_BY_DESIGN entry in flagPinGuard.test.js was dropped, and
 * api/cron/setup-scan.dark.test.js was turned round (the switch on, on the real graph). To turn it off: ONE commit sets this
 * literal back to false and turns those back; with it false the job answers `{ skipped: true }` before it takes a Firestore
 * handle, and the rows, cases and counts already stored stay.
 */
// Pinned by: setupScanFlags.test.js, setup-scan.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const SETUP_SCAN_ENABLED = true;
