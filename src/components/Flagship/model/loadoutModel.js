// src/components/Flagship/model/loadoutModel.js
//
// WHAT THE PLAYER BRINGS TO A WEEK: Shadow, a coach with its push and two
// habits, and one of their own directions. The first page shows it; the two
// sheets change it, for this week or for the next one.

import { COACHES, HABITS_AT_ONCE, PUSHES, coachOf } from '../../../flagship/coaches.js';
import { GROUP } from '../../../flagship/rules.js';
import { inAbout, listOf, nameOf } from '../words';
import { managerOf } from './groupModel';
import { nameOfPattern } from './patternModel';

/** The three stocks the draft would open with, and their names. */
const boardOf = (facts, loadout) => facts.opensWith(loadout).map((symbol) => ({ symbol, name: nameOf(facts.stock(symbol)) }));

const sameHabits = (a, b) => a.length === b.length && a.every((id) => b.includes(id));
const sameLoadout = (a, b) => a.coach === b.coach && a.push === b.push && a.direction === b.direction && sameHabits(a.habits, b.habits);

/** A player who has not studied any idea of their own yet. */
export const NO_DIRECTION = Object.freeze({ id: null, name: 'None yet', words: 'Pick one, and Shadow looks there first.' });

export function firstPage(facts) {
  const { group, coach, direction, me, rival, seats, loadout, coming } = facts, waits = facts.canDraft === false, board = facts.opensWith(loadout), record = (seat) => { const { wins, losses } = facts.recordOf(seat); return `${wins}\u2013${losses}`; };
  return {
    week: `Week ${group.week} of ${GROUP.weeks}`, group: group.name, time: group.draft.time, when: `Draft ${group.draft.day}`,
    me: { name: me.name, who: `You and the ${coach.name}`, record: record(seats.you) }, rival: { name: rival.name, who: managerOf(rival), record: record(seats.rival) },
    opens: waits ? 'Change what you like while the real prices come in.' : board.length ? `It opens your board with ${listOf(board)}.` : '', studied: `${facts.studiedIn().length} studied`, coach: coach.name, direction: (direction ?? NO_DIRECTION).name,
    /** The way into the draft. In a real week it opens once every stock has its prices. */
    enter: waits ? { text: `The draft opens ${inAbout(coming.left)}`, off: true } : { text: 'Enter the draft', off: false },
  };
}

/** What a sheet starts from: what is on now, or what the player already chose for next week. */
export const loadoutFor = ({ loadout, state }, when) => (when === 'next' && state.nextLoadout) || loadout;

/** @param {{ what: 'coach'|'direction', when: 'now'|'next', loadout: Object }} edit what the player has on the sheet so far (uiState.js) */
function sheet(facts, { when, loadout }) {
  return { when: when === 'next' ? 'For next week' : 'For this week', changed: !sameLoadout(loadout, loadoutFor(facts, when)) };
}

/** What each push does with the patterns on a chart (src/flagship/patterns.js writePlan). */
const TAKES = Object.freeze({ measured: 'It takes the safest pattern on each chart.', standard: 'It takes the pattern it likes best.', aggressive: 'It takes the boldest pattern on each chart.' });

export function coachSheet(facts, edit) {
  const { loadout } = edit, { id, name, line, drafts, atTwo, push, habits, patterns } = coachOf(loadout.coach), { when, changed } = sheet(facts, edit), missing = HABITS_AT_ONCE - loadout.habits.length;
  return {
    when, id, name, line, drafts, atTwo, looksFor: listOf(patterns.map(nameOfPattern)),
    /** Another coach brings its own two habits; the one that is picked keeps those the player gave it. */
    coaches: COACHES.map((c) => ({ id: c.id, name: c.name, on: c.id === id, habits: c.id === id ? loadout.habits : c.starts })),
    pushes: PUSHES.map((p) => ({ id: p.id, label: p.name })), push: loadout.push, pushLine: push[loadout.push], plans: TAKES[loadout.push],
    habits: habits.map((h) => ({ ...h, on: loadout.habits.includes(h.id) })), opens: listOf(facts.opensWith(loadout)), board: boardOf(facts, loadout),
    done: missing > 0 ? { text: missing === 1 ? 'Pick one more habit' : 'Pick two habits', off: true } : { text: changed ? 'Use this coach' : 'Keep this coach', off: false },
  };
}

export function directionSheet(facts, edit) {
  const { loadout } = edit, { when, changed } = sheet(facts, edit), { directions, nextDirection } = facts, on = directions.find((d) => d.id === loadout.direction) ?? NO_DIRECTION;
  return {
    when, id: on.id, name: on.name, words: on.words, coach: loadout.coach, board: boardOf(facts, loadout),
    next: nextDirection && { name: nextDirection.name, line: `Shadow is still studying it. Ready ${nextDirection.ready}.` },
    directions: directions.map(({ id, name, words, plans }) => ({ id, name, words, on: id === on.id, guides: `Guides ${plans} of your plans`, studied: facts.studiedIn(id) })),
    done: on.id ? { text: `${changed ? 'Equip' : 'Keep'} ${on.name}`, off: false } : { text: 'Pick a direction', off: true },
  };
}
