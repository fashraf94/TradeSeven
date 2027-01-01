// src/flagship/cup.js
//
// THE GROUP AND THE CUP. Four teams meet each other once in three weeks; the
// top two of four groups play an eight-team cup, one week a round.

import { CUP, GROUP } from './rules.js';

/** Who meets whom, week by week, as places in the group. Everybody meets everybody once. */
export const GROUP_MATCHES = Object.freeze([
  [[0, 1], [2, 3]],
  [[0, 2], [1, 3]],
  [[0, 3], [1, 2]],
]);

/** A match: the team with more points over the week, or null for a tie. */
export const winnerOf = ({ a, b, aPoints, bPoints }) => (aPoints === bPoints ? null : aPoints > bPoints ? a : b);

/**
 * The group's table, best first: wins (a tie is half a win each), then all
 * points, then the best single week, then the order the teams joined in.
 * `through` marks the places that go to the cup, as things stand.
 *
 * @param {string[]} teams
 * @param {Array<{ a, b, aPoints, bPoints, live }>} matches  every match so far. One that is still
 *   being played (`live`) counts its points, and nobody has won it yet
 */
export function standings(teams, matches) {
  const rows = teams.map((team) => {
    const own = matches.filter((m) => m.a === team || m.b === team), weeks = own.map((m) => (m.a === team ? m.aPoints : m.bPoints));
    const ended = own.filter((m) => !m.live), wins = ended.filter((m) => winnerOf(m) === team).length, ties = ended.filter((m) => winnerOf(m) === null).length;
    return { team, wins, losses: ended.length - wins - ties, ties, points: weeks.reduce((s, p) => s + p, 0), best: weeks.length ? Math.max(...weeks) : 0 };
  });
  return rows.sort(byRecord).map((row, k) => ({ ...row, place: k + 1, through: k < GROUP.advance }));
}
const byRecord = (p, q) => (q.wins + q.ties / 2) - (p.wins + p.ties / 2) || q.points - p.points || q.best - p.best;

/** Which places of which groups meet in the first round: [group, place]. Two teams of one group can only meet again in the last week: in the final, or in the match for third. */
const FIRST_ROUND = [[[0, 0], [1, 1]], [[2, 0], [3, 1]], [[1, 0], [0, 1]], [[3, 0], [2, 1]]];

/**
 * The cup's first round, from the four groups' tables. Seeds 1 to 4 are the
 * group winners and 5 to 8 the runners-up, each by record.
 * @param {Array<Array>} tables  four tables as standings returns them
 */
export function firstRound(tables) {
  if (tables.length !== CUP.groups) return null;
  const seeds = [0, 1].flatMap((place) => tables.map((t) => t[place]).sort(byRecord)).map((row) => row.team);
  const at = ([group, place]) => { const { team } = tables[group][place]; return { team, seed: seeds.indexOf(team) + 1 }; };
  return round('quarterfinal', FIRST_ROUND.map(([p, q]) => [at(p), at(q)]));
}

/**
 * The next round. A tied match goes to the higher seed. Matches 1 and 2 feed
 * one semifinal, 3 and 4 the other. The two that lose the semifinals play for
 * third place in the final's week, so every week of the cup is a draft of four.
 * @param {Array} matches  a round as this module returns it, each with aPoints and bPoints
 * @returns {Array|null} null after the final
 */
export function nextRound(matches) {
  const next = CUP.rounds[CUP.rounds.indexOf(matches[0].round) + 1];
  if (!next) return null;
  const won = matches.map(cupWinner), lost = matches.map((m) => (cupWinner(m) === m.a ? m.b : m.a));
  return next === 'final' ? round('final', [won, lost]) : round(next, [won.slice(0, 2), won.slice(2)]);
}

/** Who goes on from a cup match: { team, seed }. */
export function cupWinner(match) {
  const { a, b, aPoints, bPoints } = match;
  if (aPoints === bPoints) return a.seed < b.seed ? a : b;
  return aPoints > bPoints ? a : b;
}

/** A round's matches. `draft` says which matches draft together, two at a time. */
const round = (name, pairs) => pairs.map(([a, b], k) => ({ round: name, match: k + 1, draft: Math.floor(k / 2) + 1, forThird: name === 'final' && k === 1, a, b }));
