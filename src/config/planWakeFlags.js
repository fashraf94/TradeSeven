// src/config/planWakeFlags.js
//
// Beta task 3.1 — the switch of "what wakes research" (build prompt of 21 Dec 2026, rule 4). A flag-source module of its
// own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole
// namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads this
// flag; it is read by the server only (api/_utils/planWakes/gate.js). No imports.

/**
 * PLAN_WAKE_ENABLED — the nightly job that decides which followed plans are checked tonight: api/cron/plan-wake.js reads
 * the followed plans, who is admitted, the earnings calendar and the open requests, decides the latest completed
 * session's night (api/_utils/planWakes/rules.js), and stores the wakes and the night's counts. It changes no plan,
 * writes no event entry, and makes no model call and no search. Two runs a night, Tuesday to Saturday at 5:45 and 6:45 AM
 * Central standard time. It is also the switch of "check now" (requestStore.js), whose button is task 3.3's.
 *
 * OFF, by design. A wake asks for a paid check, and the check is task 3.2's: with this on and 3.2 not there, wakes would
 * pile up unanswered. It turns on in its own pull request, after 3.2 is ready (the build record's go-live steps). In ONE
 * commit (BUILD_RULES §2) that pull request sets this literal to true with this paragraph, moves planWakeFlags.test.js and
 * plan-wake.dark.test.js, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js. With it off the job answers
 * `{ skipped: true }` before it takes a Firestore handle or makes a request.
 */
// Pinned by: planWakeFlags.test.js, plan-wake.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const PLAN_WAKE_ENABLED = false;
