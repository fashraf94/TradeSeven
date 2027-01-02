// src/config/planTrackedNumbersFlags.js
//
// "Feel alive", part B, page 1: the tracked numbers of a followed plan (the plan thread's page of 1 Jan 2027) — the
// switch. A flag-source module of its own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in
// featureFlags.js, for the reason setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup
// keeps that module's whole namespace in the entry chunk and any new export there changes the entry's bytes. ONLY THE
// SERVER READS IT: the route decides whether the tab's read is handed the tracked numbers' rule
// (api/_utils/directionPlans/rowTracking.js planTrackedNumbersOn). No screen reads it and no screen draws the piece:
// the screens are page 2. No imports.

/**
 * PLAN_TRACKED_NUMBERS_ENABLED — each followed plan's row of the Plans tab's answer carries one piece of numbers, ids and
 * days: what a pretend 100 did as a starter, as additions and as sales, beside all 100 in the same stock and all 100 in
 * the sector fund the plan kept at its follow. Tracked, never traded: no money, no book, no paper position, and nothing
 * is stored. The tab's read works it out from the stored nightly prices and the pattern scan's stored cases, beside its
 * own reads and under a deadline of its own. No model, no vendor and no paid read is called.
 *
 * OFF, by design. No screen draws the piece yet (page 2), and the plan thread reads the numbers of real plans before it
 * turns on. With it off the route hands the tab's read no rule for it: no read of it begins, no timer is set, and the
 * tab's answer is byte for byte what it was. It turns on in its own pull request. In ONE commit (BUILD_RULES §2) that
 * pull request sets this literal to true with this paragraph, moves planTrackedNumbersFlags.test.js and the dark rows
 * that name it, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js. Rollback: back to false with those rows.
 */
// Pinned by: planTrackedNumbersFlags.test.js (flagPinGuard: this value and the pin move together — BUILD_RULES §2).
export const PLAN_TRACKED_NUMBERS_ENABLED = false;
