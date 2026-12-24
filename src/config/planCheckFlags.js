// src/config/planCheckFlags.js
//
// Beta task 3.2 — the switch of the check on a followed plan (build prompt of 22 Dec 2026, rule 4; the go for session 2 of
// 23 Dec 2026). A flag-source module of its own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line
// in featureFlags.js, for the reason setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup
// keeps that module's whole namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on
// the client reads this flag; it is read by the server only (api/_utils/planChecks/gate.js). No imports.

/**
 * PLAN_CHECK_ENABLED — the nightly job that checks each woken plan: api/cron/plan-check.js reads tonight's woken plans
 * (the wake job's own reader), and for each one runs the check (api/_utils/planChecks/): the free step from stored
 * prices, the earnings calendar and the news; then, only when something new could bear on the plan, at most two paid
 * model steps, each set aside on the player's `monitoring` line before it is made; then one transaction that closes the
 * wakes, updates the plan, writes the `check_ran` entry, stores the check's record (ideaChecks) and the player's update
 * (ideaUpdates) and settles the ledger. Twelve runs a morning, Tuesday to Saturday from 7:00 to 7:55 AM Central
 * standard time, after the wake job's last run.
 *
 * OFF, by design. A check spends a player's money and changes a plan, and Gate B (the paid sitting, session 3) has not
 * been read. It turns on in its own pull request, after the wake job (PLAN_WAKE_ENABLED) is on, the rules are deployed
 * and the founder says so (the build record's go-live steps, docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md). In ONE
 * commit (BUILD_RULES §2) that pull request sets this literal to true with this paragraph, moves planCheckFlags.test.js
 * and plan-check.dark.test.js, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js. With it off the job answers
 * `{ skipped: true }` before it takes a Firestore handle or makes a request.
 */
// Pinned by: planCheckFlags.test.js, plan-check.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const PLAN_CHECK_ENABLED = false;
