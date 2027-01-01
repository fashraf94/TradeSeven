// src/config/planPatternStateFlags.js
//
// The pattern's state on a followed plan's short row (the plan thread's page of 31 Dec 2026, part 1, and its answer of
// that day) — the switch. A flag-source module of its own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES,
// and NOT a line in featureFlags.js, for the reason setupEvidenceSweepFlags.js gives: App.jsx dynamically imports
// featureFlags, so Rollup keeps that module's whole namespace in the entry chunk and any new export there changes the
// entry's bytes. BOTH SIDES READ IT: the server, where the route decides whether the tab's read is handed the pattern's
// rule (api/_utils/directionPlans/rowPatterns.js planPatternStateOn), and the screen's side, where the hub takes the
// tab's answer: a row keeps its piece only while it is on (src/hooks/useHubPlans.js patternGated), so the hub is handed
// nothing to draw while it is off. No file under the hub's own directory reads it, and the tab's client reads no
// switch at all. No imports.

/**
 * PLAN_PATTERN_STATE_ENABLED — each followed plan's short row says what the pattern of the player's archetype of today
 * is doing on the plan's stock, in the read's own word and for the read's own night: found, waiting, nothing yet, not
 * judged, or that there is no read for the stock. Nothing is bought, kept or counted: the tab's read asks the archetype's
 * stored read once for each followed plan, beside its own reads and under a deadline of its own, and the screen draws
 * one line a row.
 *
 * OFF, by design. The founder reads the lines on the screen before this turns on, and may change a line then. With it
 * off the route hands the tab's read no pattern rule: no pattern read begins, no timer is set, the tab's answer is byte
 * for byte what it was, and the screens draw nothing new. It turns on in its own pull request. In ONE commit (BUILD_RULES
 * §2) that pull request sets this literal to true with this paragraph, moves planPatternStateFlags.test.js and the dark
 * rows that name it, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js. Rollback: back to false with those rows.
 */
// Pinned by: planPatternStateFlags.test.js (flagPinGuard: this value and the pin move together — BUILD_RULES §2).
export const PLAN_PATTERN_STATE_ENABLED = false;
