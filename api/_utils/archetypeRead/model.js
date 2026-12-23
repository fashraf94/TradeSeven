// api/_utils/archetypeRead/model.js
//
// Beta task 6.5 — THE READ'S NAMES: its version, the five answers and the reason codes that are the read's own. Data only:
// it imports nothing.
//
// THE FIVE ANSWERS, never merged (rule 3):
//   found              the family's setup is on tonight
//   waiting            its precondition holds and exactly one named price event is missing. The scan's row says
//                      `nothing_yet` for it: "waiting" is a mapping made in this folder, and the row is not changed
//   nothing_yet        the precondition does not hold, or the night to act on has passed
//   not_judged         the row could not be judged. Never shown as nothing yet
//   not_computed_yet   there is no row this read can use for the latest night. It has no line
//
// A player whose archetype has no family on main gets no answers at all: the read's state is `no_family`.

/** The read's own version: the mapping, the answer's shape and the join. A change of any of them is a new version. */
export const READ_VERSION = 'archetype-read/1';

export const ANSWERS = Object.freeze({
  found: 'found',
  waiting: 'waiting',
  nothingYet: 'nothing_yet',
  notJudged: 'not_judged',
  notComputedYet: 'not_computed_yet',
});

/** The read's two states for a player. */
export const STATES = Object.freeze({ read: 'read', noFamily: 'no_family' });
/** Why a player has no read. */
export const NO_FAMILY_WHY = Object.freeze({ noArchetype: 'no_archetype', noFamily: 'archetype_has_no_family' });

/** Why there is no row this read can use: the reason codes of `not_computed_yet`. */
export const NOT_COMPUTED_WHY = Object.freeze({
  noNight: 'no_finished_night', // the family has no finished night yet
  noRow: 'no_row_that_night', // the night is finished and holds no row for the symbol: it was not a stock of the list
  otherRules: 'rule_version_unknown', // the row was made by another version of the scan or of the family's rules
});

/**
 * The one reason code that is a defect: a stored row this folder's mapping does not understand. It is answered as not
 * judged with no code and no line, so nothing wrong is ever said, and the practice run counts it: the count must be zero.
 */
export const ROW_NOT_UNDERSTOOD = 'row_not_understood';

/**
 * The join could not read the sector of another followed plan: its stock has no row on the latest night, or its symbol is
 * not one a row can be read for. That plan covers nothing the join knows of, so whether the sector is covered is not
 * known. "Not known, never held" (the lines file, section 12, ruling 1): a Diversifier's setup row whose sector no known
 * plan covers is then not judged, with this reason, and never read as found (the review's finding A-3).
 */
export const COVER_NOT_KNOWN = 'a_followed_plan_has_no_row';
/** The reason code of that answer. */
export const COVER_NOT_KNOWN_REASON = 'cover_not_known';

/** A plan's stocks, by what each is to the plan. */
export const ROLES = Object.freeze({ stock: 'stock', candidate: 'candidate', peer: 'peer' });

/** Why there is no read at all for what the caller handed in. */
export const REFUSALS = Object.freeze({
  plan_unreadable: 'The plan handed in has no id, owner or stock that can be read.',
  plan_not_the_players: 'The plan handed in is another player\'s.',
});
