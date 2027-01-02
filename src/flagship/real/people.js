// src/flagship/real/people.js
//
// WHO PLAYS A REAL WEEK: the player and three teams of the computer. Each of
// those has a loadout of its own, and its coach drafts, sets the lineup and
// writes the plans by it with the same lines as the player's own
// (../solo/opinions.js, ../solo/facts.js). They know no more than the player.
//
// It is the group's first week, so nothing is made up about earlier ones, and
// nobody has played yet. What the player brings along, their directions and
// what Shadow has studied, is the sample's (../sample/people.js).

import { coachOf } from '../coaches.js';
import { CUP_NAME, DIRECTIONS, LOADOUT, NEXT_DIRECTION, OTHER_GROUPS as GROUPS, directionOf } from '../sample/people.js';

/** A team of the computer. It has no manager, so its own name stands for one. */
const computer = (name, coach, push) => Object.freeze({ name, manager: name, computer: true, coach, loadout: Object.freeze({ coach, push, habits: coachOf(coach).starts, direction: null }) });

/** The four seats of the group, in draft order. */
export const TEAMS = Object.freeze([
  computer('Dip Society', 'contrarian', 'standard'),
  computer('Late Tape', 'diversifier', 'standard'),
  Object.freeze({ name: 'Gap & Go', manager: 'You', coach: null }),
  computer('Steady Hands', 'guardian', 'standard'),
]);
/** The player meets Steady Hands in the group's first week (../cup.js). There is no house team: all three are the computer's. */
export const YOU = 2, RIVAL = 3, HOUSE = null;
export const GROUP = Object.freeze({ name: 'Harbor Group', short: 'Harbor', week: 1, draft: Object.freeze({ time: 'Any time', day: 'when you like' }), played: Object.freeze([]) });
export const OTHER_GROUPS = Object.freeze(GROUPS.map(({ short, teams }) => Object.freeze({ short, teams, played: Object.freeze([]) })));
/** What is on file from weeks before, and which stocks the player follows in Ideas: nothing. */
export const LAST_WEEK = Object.freeze({}), IN_IDEAS = Object.freeze([]);
export { CUP_NAME, DIRECTIONS, LOADOUT, NEXT_DIRECTION, directionOf };
