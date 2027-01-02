// src/components/Flagship/model/groupModel.js
//
// THE GROUP AND THE CUP: the table as it stands, this week's two matches, the
// player's way through the weeks, and who would meet whom if the group ended
// today. Places and pairings are the rules' (src/flagship/cup.js).

import { coachOf } from '../../../flagship/coaches.js';
import { GROUP_MATCHES } from '../../../flagship/cup.js';
import { GROUP } from '../../../flagship/rules.js';
import { marketTime, score } from '../words';
import { winsText } from './huddleLine';

const PLACE = ['1st', '2nd', '3rd', '4th'];
const RESULT = { 1: 'Won', 0: 'Tied', [-1]: 'Lost' };
const record = ({ wins, losses, ties }) => `${wins}\u2013${losses}${ties ? `\u2013${ties}` : ''}`;

/** A match seen from one side: the two seats and their points, that side first. */
const seenBy = (seat, { a, b, aPoints, bPoints }) => (a === seat ? { foe: b, own: aPoints, theirs: bPoints } : { foe: a, own: bPoints, theirs: aPoints });
const plays = (seat) => (m) => m.a === seat || m.b === seat;

/** Who plays another team, with its coach: 'Maya and the Capital Preserver', 'Computer, Capital Preserver'. A house team has no coach of its own. */
export function managerOf({ manager, coach, computer }, house = false) {
  const style = house ? null : coachOf(coach);
  return !style ? manager : computer ? `Computer, ${style.name}` : `${manager} and the ${style.name}`;
}

const sideOf = ({ seats }, seat) => (seat === seats.you ? 'you' : seat === seats.rival ? 'rival' : 'other');

/** The player's weeks in the group, then the cup. */
function road(facts) {
  const { seats: { you }, group, teams, over, started, day } = facts;
  const weeks = Array.from({ length: GROUP.weeks }, (_, k) => k + 1).map((week) => {
    const now = week === group.week, [a, b] = GROUP_MATCHES[week - 1].find((pair) => pair.includes(you)), match = (week < group.week ? group.played : now ? facts.matches() : []).find((m) => plays(a)(m) && plays(b)(m)); // two teams meet once in a group
    if (!match) return { week, title: `Week ${week}`, state: 'next', text: week > group.week + 1 ? 'Later' : 'Next', foe: teams[a === you ? b : a].name };
    const { foe, own, theirs } = seenBy(you, match), way = Math.sign(own - theirs), points = `${score(own)}\u2013${score(theirs)}`, running = now && !over;
    return { week, title: `Week ${week}`, state: running ? 'live' : way > 0 ? 'won' : way < 0 ? 'lost' : 'tied', text: running ? (started || day > 0 ? points : 'This week') : `${RESULT[way]} ${points}`, foe: teams[foe].name };
  });
  return [...weeks, { week: 'cup', title: 'Cup', state: 'cup', text: 'Eight teams', foe: '' }];
}

export function groupModel(facts) {
  const { seats, group, teams, coach, over, phase, started, day } = facts, { you } = seats, table = facts.table();
  const who = (seat) => (seat === you ? `You and the ${coach.name}` : managerOf(teams[seat], seat === seats.house));
  const line = (m) => { const mine = plays(you)(m), left = mine ? you : m.a, { foe, own, theirs } = seenBy(left, m); return { id: left, mine, left: teams[left].name, right: teams[foe].name, own: score(own), theirs: score(theirs), behind: own < theirs, ahead: own > theirs }; };
  return {
    name: group.name, rule: 'Top two go through', cutAfter: GROUP.advance,
    rows: table.map((row) => ({ seat: row.team, name: teams[row.team].name, who: who(row.team), coach: row.team === you ? coach.id : teams[row.team].coach ?? null, side: sideOf(facts, row.team), record: record(row), points: score(row.points), place: row.place })),
    matches: facts.matches().map(line).sort((p, q) => Number(q.mine) - Number(p.mine)),
    when: over ? 'Final' : phase === 'after' ? 'Day closed' : started ? 'Live' : `Opens ${marketTime(facts.bellOf(day))}`,
    road: road(facts), cup: facts.cup().name,
  };
}

/** The cup's first round as it would be today, and where the player stands for it. A group nobody has played in yet sends nobody yet. */
export function cupModel(facts) {
  const { seats: { you }, teams, group, started, day } = facts, { name, week, groups, matches } = facts.cup(), mine = facts.table().find((row) => row.team === you), early = !group.played.length && !started && day === 0;
  const where = (team) => { for (const { short, table } of groups) { const row = table.find((r) => r.team === team); if (row) return `${PLACE[row.place - 1]} ${short}`; } return ''; };
  const side = ({ team }) => ({ team: early && teams.some((t) => t.name === team) ? 'Nobody yet' : team, where: where(team), you: !early && team === teams[you].name });
  return {
    name, starts: `Starts week ${week}`, matches: matches.map(({ match, a, b }) => ({ match, sides: [side(a), side(b)] })),
    line: early ? 'The top two of your group go through.' : mine.through ? `You are ${PLACE[mine.place - 1]} in your group. Top two go through.` : `You are ${PLACE[mine.place - 1]}. The top two go through.`,
  };
}

const MORE = { 1: 'One more to go.', 2: 'Two more to go.' };
/** What the coach says on this tab, in the Huddle's button. Once the week is over it goes by the player's wins and the weeks the group still has. */
export function groupLine(facts) {
  const { over, lead, group } = facts, left = GROUP.weeks - group.week, done = (text) => `${text} ${left ? '' : 'That was the last week.'}`.trim();
  const text = !over ? 'Win this week and the cup is close.' : lead > 0 ? `${winsText(facts)}. ${MORE[left] || done('')}` : lead < 0 ? (left ? 'We need next week now.' : done('We lost this one.')) : left ? 'A tie. Next week decides it.' : done('A tie.');
  return { who: 'coach', text };
}
