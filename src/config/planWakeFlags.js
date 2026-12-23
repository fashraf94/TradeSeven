// src/config/planWakeFlags.js
//
// Beta task 3.1 — the switch of "what wakes research" (build prompt of 21 Dec 2026, rule 4), and beside it the switch of
// the price-move wake (rule version plan-wake/2, the founder's ruling 7 of 22 Dec 2026). A flag-source module of its
// own, registered in flagPinGuard.test.js's FLAG_SOURCE_MODULES, and NOT a line in featureFlags.js, for the reason
// setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps that module's whole
// namespace in the entry chunk and any new export there changes the entry's bytes. Nothing on the client reads these
// flags; they are read by the server only (api/_utils/planWakes/gate.js). No imports.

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

/**
 * PLAN_WAKE_MOVES_ENABLED — the price-move wake (rule version plan-wake/2; the founder's rulings of 22 Dec 2026 and the go
 * of 23 Dec 2026): inside the same nightly job, a followed plan is also woken on a night its own stock made an unusual
 * move, up or down. The job reads the nightly prices' stored fact for each followed stock and for the market (one read by
 * id of dailyRiskFacts) and the rules decide from it (api/_utils/planWakes/moves.js): no model, no news, no vendor call.
 * It is read only inside the job, after PLAN_WAKE_ENABLED: on its own it runs nothing.
 *
 * OFF, by design. With it off the job makes no read of the stored facts and decides every night exactly as rule version 1
 * did (the dark test in api/_utils/planWakes/replay.test.js). As stored, the fact is true on about one night in forty for
 * a stock; whether that is the line to wake on, or the stricter one in sixty the same stored fact can give, goes to Astra
 * before this is ever turned on (docs/audits/20261223_PLAN_WAKE_MOVES_BUILD.md, "for later"). It turns on in its own pull
 * request, after PLAN_WAKE_ENABLED and task 3.2 are on. In ONE commit (BUILD_RULES §2) that pull request sets this literal
 * to true with this paragraph, moves planWakeFlags.test.js, and drops the DARK_BY_DESIGN entry in flagPinGuard.test.js.
 */
// Pinned by: planWakeFlags.test.js (flagPinGuard: this value and the pin move together — BUILD_RULES §2).
export const PLAN_WAKE_MOVES_ENABLED = false;
