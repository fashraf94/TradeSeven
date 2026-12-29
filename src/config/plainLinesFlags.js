// src/config/plainLinesFlags.js
//
// Plain plan ideas, Part B: the switch of the plain warning sign and the plain question (the plan thread's build prompt
// of 27 Dec 2026, rule 6; its written go of the same day). A flag-source module of its own, registered in
// flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole
// namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads this
// flag; it is read by the server only (api/_utils/plainLines/gate.js). The screens show a plain line when the server
// sends one, and the server sends none while this is off. No imports.

/**
 * PLAIN_LINES_ENABLED: after the research form's fill step has stored a complete form, one second small model call
 * (api/_utils/plainLines/) writes the plan's test and the plan's question again in everyday words, from stored fields
 * alone; code checks each line and refuses one that breaks a rule; a line that passes is stored beside the form, never
 * inside it, and the Plans tab, a plan's page and the guide's sheet show it. The fill step, the stored test and the
 * stored question are not touched, so the nightly check reads what it reads today.
 *
 * OFF, by design. The call spends a player's money and a player reads what it writes; the exam's owner has not read
 * its lines (the held-out pass and the directions exam come first). It turns on in its own pull request, on the
 * founder's word (the build record's go-live steps, docs/audits/20261227_PLAIN_PLAN_LINES_BUILD.md). In ONE commit
 * (BUILD_RULES section 2) that pull request sets this literal to true with this paragraph, moves
 * plainLinesFlags.test.js and api/_utils/plainLines/plainLines.dark.test.js, and drops the DARK_BY_DESIGN entry in
 * flagPinGuard.test.js. With it off no call is made, nothing is set aside or stored, no answer carries a plain line,
 * and every screen shows today's words: also for a form or a plan that holds plain lines from a time it was on.
 */
// Pinned by: plainLinesFlags.test.js, plainLines.dark.test.js (flagPinGuard: this value and the pins move together, BUILD_RULES section 2).
export const PLAIN_LINES_ENABLED = false;
