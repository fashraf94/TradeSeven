// src/config/directionPlansFlags.js
//
// Plans from a direction, session 3 — the switch of the job that finishes a run after the app closes (the plan thread's
// go of 23 Dec 2026, section 4, item 2: "One switch, off"). A flag-source module of its own, registered in
// flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole
// namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads this
// flag; it is read by the server only (api/_utils/directionPlans/jobGate.js). No imports.

/**
 * DIRECTION_PLANS_JOB_ENABLED — the job that finishes a run by itself: api/cron/direction-plans-job.js runs every minute,
 * finds the runs still open that nothing moved for two minutes, and moves each by the same advance a screen's request
 * runs (api/_utils/directionPlans/job.js). It is also what a run's `finishesAlone` reads (run.js runViewOf): the Plans
 * tab tells the player they can leave only with this on.
 *
 * OFF, by design. The job's steps are paid research, taken with nobody watching: the founder turns it on, in a change of
 * its own (the go's item 2). In ONE commit (BUILD_RULES §2) that pull request sets this literal to true with this
 * paragraph, moves directionPlansFlags.test.js and direction-plans-job.dark.test.js, and drops the DARK_BY_DESIGN entry
 * in flagPinGuard.test.js. Those are all it moves: every other suite that reads a run's `finishesAlone` pins this
 * switch itself, with a mock (api/_utils/directionPlans/rules.test.js and
 * api/forge/shared-research.invitedPlayers.route.test.js pin it off; api/forge/shared-research.run.route.test.js runs
 * both arms). With it off the job answers `{ skipped: true }` before it takes a Firestore handle, and every run answers
 * `finishesAlone: false`, as before the job existed.
 */
// Pinned by: directionPlansFlags.test.js, direction-plans-job.dark.test.js (flagPinGuard: this value and the pins move together — BUILD_RULES §2).
export const DIRECTION_PLANS_JOB_ENABLED = false;
