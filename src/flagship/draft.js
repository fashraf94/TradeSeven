// src/flagship/draft.js
//
// THE DRAFT: a snake of four teams and seven rounds. In rounds 1, 3, 5 and 7
// the player picks; in rounds 2, 4 and 6 the player's two agents do. When the
// clock runs out on a player, the team picks for them the way it picks in its
// own rounds.
//
// The agents' opinions come in as lists of stocks, best first. Nothing here
// makes them.

import { DRAFT } from './rules.js';

export const PICKS = DRAFT.teams * DRAFT.rounds;

/** The round of a pick, both counted from 0. */
export const roundOf = (pick) => Math.floor(pick / DRAFT.teams);

/** Whose pick it is: the order turns around every round. */
export function seatOf(pick) {
  const place = pick % DRAFT.teams;
  return roundOf(pick) % 2 ? DRAFT.teams - 1 - place : place;
}

/** True when the player picks, false when the team does. The same for every seat. */
export const byPlayer = (pick) => roundOf(pick) % 2 === 0;

/** The stocks a seat has drafted, in the order it took them. */
export const rosterOf = (picks, seat) => picks.filter((_, pick) => seatOf(pick) === seat);

/** What each agent wants most of what is left. An agent that said nothing takes the board's order. */
export function favorites({ shadow = [], coach = [], board = [], taken = [] }) {
  const left = (list) => list.find((symbol) => !taken.includes(symbol));
  const next = left(board) ?? null;
  return { shadow: left(shadow) ?? next, coach: left(coach) ?? next };
}

/** Whose idea a pick was, given the two favorites at that moment. */
export function ideaOf(symbol, { shadow, coach }) {
  if (symbol === shadow) return symbol === coach ? 'both' : 'shadow';
  return symbol === coach ? 'coach' : 'player';
}

/**
 * The team's own pick. When the two agree they take it. When they split they
 * take turns, Shadow first: whoever got the last one waits. A player's own pick
 * that was one agent's favorite counts as that agent's turn.
 *
 * @param {Object} o
 * @param {string[]} o.shadow   Shadow's list, best first
 * @param {string[]} o.coach    the coach's list, best first
 * @param {string[]} o.board    every stock in play, in the order the board shows them
 * @param {string[]} o.taken    the stocks that are gone
 * @param {string[]} [o.ideas]  whose idea this team's earlier picks were (ideaOf)
 * @returns {{ symbol: string|null, by: 'both'|'shadow'|'coach' }}
 */
export function teamPick({ ideas = [], ...lists }) {
  const want = favorites(lists);
  if (want.shadow === want.coach) return { symbol: want.shadow, by: 'both' };
  const last = ideas.filter((i) => i === 'shadow' || i === 'coach').pop();
  const by = last === 'shadow' ? 'coach' : 'shadow';
  return { symbol: want[by], by };
}
