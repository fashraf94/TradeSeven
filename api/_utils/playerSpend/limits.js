// api/_utils/playerSpend/limits.js
//
// THE PLAYER'S MONTHLY LIMIT, AS ONE NAMED SET (beta task 2.3, session 1; the founder's rulings of 17 Dec 2026).
//
// The $10 total and its five lines live in ONE frozen set with a name and a version. The ledger (ledger.js) reads the
// set in force, PLAYER_SPEND_LIMITS, at every reservation, and records the set's name and version on the month and on
// every operation it reserves. A later release changes the limit by naming a new set here, in this one place: the new
// set applies from the next reservation; a month already above it is refused until the month rolls over; nothing
// already settled is rewritten.
//
// The lines (the mathematics owner's split, accepted by the founder):
//   research_forms   the research form's paid steps (the only line with callers once session 2 wires the form)
//   monitoring       stage 3's nightly check, ready but unused
//   film_room        stage 8's idea review, ready but unused. Not the existing game's Film Room debrief (ruling 3b)
//   archetype        no amount of its own: it draws on the reserve only (ruling 4)
//   reserve          no call is made on it. A line whose own room is spent borrows from it, never from another line
//
// No test but limits.pin.test.js repeats these figures: every other test derives its amounts from this module.
// Server only. This module holds data and nothing else: no clock, no store, no network.

/** The pilot's set (version 1): $10 a player a month. */
export const PILOT_LIMITS = Object.freeze({
  name: 'pilot',
  version: 1,
  totalUsd: 10,
  lines: Object.freeze({
    research_forms: 2.4,
    monitoring: 4.5,
    film_room: 1.2,
    archetype: 0,
    reserve: 1.9,
  }),
});

/** The set in force. A later release points this at another frozen set, here and nowhere else. */
export const PLAYER_SPEND_LIMITS = PILOT_LIMITS;

/** The line no call is made on: the others borrow from it when their own room is spent. */
export const RESERVE_LINE = 'reserve';

/** What each search a step may make is set aside at, before the step (ruling 5). A search reported above it is flagged. */
export const SEARCH_SET_ASIDE_USD = 0.012;

/** An open reservation this old is settled at its maximum by the player's next reservation (a settlement that never came). */
export const STALE_AFTER_MS = 10 * 60 * 1000;

/** The most reservations one player may hold open at once. A reservation past it is refused, never admitted. */
export const OPEN_MAX = 20;
