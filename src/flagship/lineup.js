// src/flagship/lineup.js
//
// THE LINEUP AND THE WEEK'S ONE SIGNING.
//
// All seven stocks play every day; the lineup only says who is a Star, a Core
// or a Support. It can change until the opening bell. A Star has to be a stock
// the team has studied, unless the team has not studied enough of its own.

import { PLACES, SIGNINGS_PER_WEEK, STARS } from './rules.js';

/** A list of the roster's stocks in someone's order; any they left out come last. */
const ranked = (list, roster) => [...new Set([...(list || []).filter((s) => roster.includes(s)), ...roster])];

/**
 * The lineup the team sets each morning: Shadow's first choice and the coach's
 * first other choice are the Stars, both from the studied stocks while there
 * are any, and the rest stand in the coach's order.
 *
 * @param {Object} o
 * @param {string[]} o.roster   the seven stocks
 * @param {string[]} o.shadow   Shadow's order this morning, best first
 * @param {string[]} o.coach    the coach's order this morning, best first
 * @param {string[]} o.studied  the roster's stocks the team has studied
 * @param {string[]} [o.fell]   stocks that closed a normal day or more down yesterday, when the player's
 *                              standing order moves those to Support; leave it out when the order says to leave them
 */
export function teamLineup({ roster, shadow, coach, studied, fell = [] }) {
  const last = (list) => [...list.filter((s) => !fell.includes(s)), ...list.filter((s) => fell.includes(s))];
  const s = last(ranked(shadow, roster)), c = last(ranked(coach, roster)), known = (x) => studied.includes(x);
  const one = s.find(known) ?? s[0], others = c.filter((x) => x !== one), two = others.find(known) ?? others[0];
  return [one, two, ...others.filter((x) => x !== two)];
}

/** Did a stock fall hard on a day: did it close a normal day or more down? */
export const fellHard = (movePct, normalDayPct) => movePct <= -normalDayPct;

/** What is wrong with a lineup, or null when it can play. */
export function lineupProblem({ lineup, roster, studied }) {
  if (lineup.length !== PLACES.length || new Set(lineup).size !== PLACES.length || !lineup.every((s) => roster.includes(s))) return 'not_the_roster';
  const known = roster.filter((s) => studied.includes(s)).length, guests = lineup.slice(0, STARS).filter((s) => !studied.includes(s)).length;
  return guests > Math.max(0, STARS - known) ? 'star_not_studied' : null;
}

/**
 * Trade the places of two stocks. A stock nobody has studied cannot move up
 * into a Star's place, unless one stands in there anyway for want of homework.
 * @returns {{ ok: true, lineup: string[] }|{ ok: false, why: 'star_not_studied'|'not_in_lineup', symbol: string }}
 */
export function tradePlaces({ lineup, a, b, studied }) {
  const at = [lineup.indexOf(a), lineup.indexOf(b)], next = lineup.map((s) => (s === a ? b : s === b ? a : s));
  if (at.includes(-1)) return { ok: false, why: 'not_in_lineup', symbol: at[0] < 0 ? a : b };
  const up = [[a, at[0], at[1]], [b, at[1], at[0]]].find(([s, from, to]) => to < STARS && from >= STARS && !studied.includes(s));
  if (up && lineupProblem({ lineup: next, roster: lineup, studied })) return { ok: false, why: 'star_not_studied', symbol: up[0] };
  return { ok: true, lineup: next };
}

/**
 * The player's own lineup for the day after a hard fall, when it was set before anybody knew of the fall and the standing
 * order says to move those stocks to Support: they go to its end and the others move up, in the player's own order. A
 * Star still needs homework, so a fallen stock stays one when nobody else has been studied.
 */
export const lineupAfterFall = ({ lineup, fell, studied }) => teamLineup({ roster: lineup, shadow: lineup, coach: lineup, studied, fell });

/** A lineup in which no stock without homework keeps a Star's place from one that has been studied: the two trade places. */
export function withHomework({ lineup, studied }) {
  const next = [...lineup];
  for (let place = 0; place < STARS; place += 1) {
    const stand = studied.includes(next[place]) ? -1 : next.findIndex((s, k) => k >= STARS && studied.includes(s));
    if (stand >= 0) [next[place], next[stand]] = [next[stand], next[place]];
  }
  return next;
}

/** The player's own lineup after a signing: the new stock takes the place of the one that left, but never a Star's without homework. */
export const lineupAfterSigning = ({ lineup, add, drop, studied }) => withHomework({ lineup: lineup.map((s) => (s === drop ? add : s)), studied });

/**
 * Sign a free agent. One a week, first come first served, at any hour. It
 * plays from the next opening bell that has not rung, and the stock it
 * replaces plays until then.
 *
 * @param {Object} o
 * @param {number} o.at           the moment of the signing
 * @param {string} o.team
 * @param {string} o.add
 * @param {string} o.drop
 * @param {Object<string, string[]>} o.rosters  every team of the group: the stocks it has from the next bell on
 * @param {string[]} o.inPlay     the stocks of this week's game
 * @param {number} o.used         how many this team has signed this week
 * @param {Array} o.sessions      the week's trading days (weekSessions)
 * @returns {{ ok: true, from: string, roster: string[] }|{ ok: false, why: string }}
 */
export function signing({ at, team, add, drop, rosters, inPlay, used, sessions }) {
  const no = (why) => ({ ok: false, why });
  if (used >= SIGNINGS_PER_WEEK) return no('none_left');
  if (!rosters[team]?.includes(drop)) return no('not_yours');
  if (!inPlay.includes(add)) return no('not_in_play');
  if (Object.values(rosters).some((r) => r.includes(add))) return no('taken');
  const next = sessions.find((s) => s.openMs > at);
  if (!next) return no('week_is_over');
  return { ok: true, from: next.date, roster: rosters[team].map((s) => (s === drop ? add : s)) };
}
