// api/_utils/offeredDirections/model.js
//
// Pilot build S2 — THE NAMES AND SIZES of offered directions (the plan thread's rulings of 22 and 23 Dec 2026). No
// import, and no line a player reads: those are all in lines.js.

/** The rule's version: every stored night and every answer carries it. */
export const OFFERED_DIRECTIONS_VERSION = 'offered-directions/1';
/** The shape of a stored night this folder knows how to read. */
export const NIGHT_SCHEMA_VERSION = 1;
/** One small document a market night, named by the night: offeredDirectionNights/{night}. Server only, no player in it. */
export const OFFERED_NIGHTS_COLLECTION = 'offeredDirectionNights';

/** How many directions are offered. */
export const OFFERED_COUNT = 3;

/**
 * THE HELD ENTRIES, by the catalogue's id. A held entry stays in the catalogue, with its words and its sector: an id is
 * kept, and the rotation is sized for 36. It is offered on no night, and a start by its id is refused as unknown. The
 * list stands outside what the catalogue's version is made from, so holding an entry or releasing one changes no version.
 * One line holds an entry, with the reason above it. catalogue.js heldProblemsOf says when the list leaves a sector with
 * fewer than two entries on offer.
 */
export const HELD_IDS = Object.freeze([
  // The exam's owner read the three paid runs against the sealed key: 35 texts are clear and this one is not. It kept
  // proposing one company and leaving the same one out. Held by the founder's ruling of 28 Dec 2026.
  'streaming-video',
]);
/** The most characters an offered direction's text may hold. */
export const TEXT_MAX = 60;

/** Slot one: a sector fund's move over this many market days, against the market fund's. */
export const SECTOR_MOVE_DAYS = 20;
/** The market, by its fund (as the price-move wake names it). */
export const MARKET_SYMBOL = 'SPY';

/** Slot two: a sector takes it only when at least this many of its stocks are marked that night (ruling 2 of 23 Dec). */
export const UNUSUAL_FLOOR = 5;
/** The stored nightly fact slot two counts, by its name on the document, and the document shapes this folder knows. */
export const MARK_FACT = 'unusualMove';
export const MARK_FACT_VERSIONS = Object.freeze([1]);
/** What the count reads of a marked stock's document, and no more. */
export const MARK_FIELDS = Object.freeze(['schemaVersion', 'session', 'symbol', `facts.${MARK_FACT}.ok`, `facts.${MARK_FACT}.beyond`, `facts.${MARK_FACT}.window`]);

/**
 * Slot three, and any slot whose facts are not in: the calendar rotation. The night's place in it is the count of
 * weekdays up to the night. The order steps through the catalogue ROTATION_STEP entries at a time, and a night with no
 * facts takes the entries at its place, ROTATION_SPREAD on and twice that on: so two nights running share no entry.
 *
 * THE LANES. The order is cut into ROTATION_LANES lanes: a place's lane is what is left of it over ROTATION_LANES. A
 * night's three places are all in the night's own lane (the spread is a whole number of lanes), a slot that has to step
 * past an entry steps along that lane, and two market nights running are never in the same lane (the market would have
 * to be shut three weekdays running, or seven: a test walks the whole calendar for it). So what a night shows before
 * its facts are in is never an entry the night before showed before ITS facts were in, however far either stepped.
 * That is what lets a later night tell what was shown early from two stored nights, and from nothing older.
 */
export const ROTATION_STEP = 5;
export const ROTATION_SPREAD = 12;
export const ROTATION_LANES = 4;

/** What an answer says of itself. */
export const STATES = Object.freeze({
  off: 'off', // the switch is off: nothing was read
  chosen: 'chosen', // the night's facts were in; the three are stored
  factsNotIn: 'facts_not_in', // the night's facts are not in yet: rotation only, nothing stored
  noNight: 'no_night', // no market night could be named
  storedNotUnderstood: 'stored_not_understood', // a stored night this code cannot read: rotation only
  notChosen: 'not_chosen', // a night named after it passed, with nothing stored: what it showed, rotation only; it is never chosen now
});

/** Why a slot carries a reason line, by code. Slot three has none. */
export const WHY_CODES = Object.freeze({ sectorMove: 'sector_move', unusualMoves: 'unusual_moves' });

/** What was not in, by code: an answer names each one, and "not computed" is never shown as "nothing found". */
export const MISSING = Object.freeze({
  areas: 'areas', // setups by sector: not built yet (ruling 7 of 23 Dec)
  calendar: 'calendar', // no market night for the time asked
  nightNotComplete: 'night_not_complete', // the night's prices are not all kept
  factsNotComputed: 'facts_not_computed', // the night's facts are not computed
  marketMove: 'market_move', // the market fund's 20 days could not be read whole
  sectorMoves: 'sector_moves', // no sector fund's 20 days could be read whole
  sectorMovesSomeNotKnown: 'sector_moves_some_not_known', // one sector fund's or more could not: slot one chose among the rest
  noSectorApart: 'no_sector_apart', // every sector fund moved exactly as the market fund did, as shown
  sectorMoveNoEntry: 'sector_move_no_entry', // no entry left for any sector that moved apart
  unusualMovesUnreadable: 'unusual_moves_unreadable', // a marked stock's document is not in a shape this code knows
  unusualMovesBelowFloor: 'unusual_moves_below_floor', // no sector has the floor's count of marked stocks
  unusualMovesOnlySlotOne: 'unusual_moves_only_slot_one', // only slot one's sector reaches the floor
  unusualMovesNoEntry: 'unusual_moves_no_entry', // no entry left for any sector at the floor
  storedNight: 'stored_night', // the stored night could not be read
  nightPassed: 'night_passed', // a later night's prices are final: this night's three were never chosen, and are not chosen now
  nightNotReached: 'night_not_reached', // the night named has no final prices yet at the time asked
});
