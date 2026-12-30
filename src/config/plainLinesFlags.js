// src/config/plainLinesFlags.js
//
// Plain plan ideas, Part B: the switch of the plain warning sign and the plain question (the plan thread's build prompt
// of 27 Dec 2026, rule 6; its written go of the same day; three settings since the build page of 29 Dec 2026, section
// 5). A flag-source module of its own, and NOT a line in featureFlags.js, for the reason setupEvidenceSweepFlags.js
// gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole namespace in the entry chunk and
// any new export there changes the entry's bytes. Nothing on the client reads this switch; it is read by the server
// only (api/_utils/plainLines/gate.js). The screens show a plain line when the server sends one, and the server sends
// none while this is off. No imports, and no other export.
//
// A WORD OF THREE, NOT A TRUE OR FALSE, so flagPinGuard.test.js cannot see it (that guard reads true/false constants
// named *_ENABLED): its two pins below hold it, and the guard's list carries a note of it.

/**
 * PLAIN_LINES_MODE: 'off', 'question' or 'both'. Anything else reads as off.
 *
 * After the research form's fill step has stored a complete form, one second small model call (api/_utils/plainLines/)
 * writes the plan's test and the plan's question again in everyday words, from stored fields alone; code checks each
 * line and refuses one that breaks a rule; a line that passes is stored beside the form, never inside it. The fill
 * step, the stored test and the stored question are not touched, so the nightly check reads what it reads today.
 *
 *   'both'      the plain test and the plain question are written, and the Plans tab, a plan's page and the guide's sheet
 *               show them.
 *   'question'  THE QUESTION ALONE, for every kind of test. No plain test is written, by the model or by code (a price
 *               test's fixed line), and the stored record says so (`missing`, `question_alone`). No screen gets a plain
 *               test, also for a plan or a form that holds one from a time both were on: each shows today's exact test.
 *               A plan made this way keeps today's test after both lines are turned on, because its lines are written
 *               once. That is fine.
 *   'off'       no call is made, nothing is set aside or stored, no answer carries a plain line, and every screen shows
 *               today's words: also for a form or a plan that holds plain lines from a time it was on.
 *
 * OFF, by design. The call spends a player's money and a player reads what it writes; the exam's owner has not passed
 * its lines yet (words version 2's own exam comes first). It turns on in its own pull request, on the founder's word
 * (docs/audits/20261227_PLAIN_PLAN_LINES_BUILD.md, the go-live steps). In ONE commit (BUILD_RULES section 2) that pull
 * request sets this literal with this paragraph, and moves plainLinesFlags.test.js, plainLines.dark.test.js and the
 * note in flagPinGuard.test.js.
 */
// Pinned by: plainLinesFlags.test.js, plainLines.dark.test.js (this value and the pins move together, BUILD_RULES section 2).
export const PLAIN_LINES_MODE = 'off';
