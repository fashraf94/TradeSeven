// src/components/Flagship/model/draftModel.js
//
// THE DRAFT, as the screen shows it: whose turn it is and what comes next, the
// player's seven places, what each agent wants, and the board. The order of the
// draft and the team's own picks are the rules' (src/flagship/draft.js).

import { PICKS, byPlayer, roundOf, seatOf } from '../../../flagship/draft.js';
import { DRAFT } from '../../../flagship/rules.js';
import { planPicture } from './planModel';

/** How many stocks the board shows, best first. */
const BOARD = 14;
const AGENTS = ['shadow', 'coach'];

/** Who somebody is in a sentence: 'Maya', 'The house team'. */
const named = ({ teams, seats }, seat) => (seat === seats.house ? 'The house team' : teams[seat].manager);
/** Which team took a stock that is gone. */
export const whoTook = (facts, symbol) => named(facts, seatOf(facts.state.picks.indexOf(symbol)));

/** Whose turn it is right now. `mine` is the player's own pick, with the seconds left on it; `hand` says whether a person picks in this round. */
export function turnOf(facts) {
  const { picks, draft } = facts.state, full = picks.length >= PICKS, pick = Math.min(picks.length, PICKS - 1), seat = seatOf(pick), ours = !full && seat === facts.seats.you, hand = byPlayer(pick) && !(ours && draft.finishing);
  return { full, pick, seat, ours, hand, mine: ours && hand && !draft.running, seconds: draft.clock };
}

/** The player's own picks by number, one a round. */
const ownPicks = (seat) => Array.from({ length: PICKS }, (_, pick) => pick).filter((pick) => seatOf(pick) === seat);

const COUNT = ['Your team made all seven picks for you.', 'One pick was yours. Your team made the other six.', 'Two picks were yours. Your team made the other five.', 'Three picks were yours. Your team made the other four.', 'Four picks were yours, three were theirs.'];

/** The two lines on top: whose turn, and what just happened or comes next. */
function headOf(facts, turn) {
  const { seats, state } = facts, { draft, chosen } = state, { full, pick, seat, ours, hand, mine } = turn, { talk, last, late } = draft;
  if (full) return { title: 'Your seven are in', ink: 'ink', line: COUNT[chosen.length] };
  const title = ours ? (hand ? 'Your pick' : "Your team's pick") : seat === seats.house ? 'The house team is picking' : `${named(facts, seat)}${hand ? '' : "'s team"} is picking`;
  const ink = ours ? (hand ? 'you' : 'shadow') : seat === seats.rival ? 'rival' : 'pewter';
  const came = late ? `Time ran out, so your team took ${late} for you.` : last ? `Your team took ${last.symbol}. ${last.by === 'both' ? 'They agreed.' : `It was ${last.by === 'shadow' ? "Shadow's" : "Coach's"} turn.`}` : '';
  if (mine) return { title, ink, line: came || 'Then your team picks the next one.' };
  if (ours) return { title, ink, line: talk?.said !== 'who' ? 'Shadow and Coach choose this one.' : talk.by === 'both' ? 'They want the same stock.' : 'They split, so they take turns.' };
  if (late) return { title, ink, line: came };
  const next = ownPicks(seats.you).find((p) => p > pick), away = (next ?? PICKS) - pick, yours = next !== undefined && byPlayer(next) && !draft.finishing;
  if (next === undefined) return { title, ink, line: `Your seven are in. ${away === 1 ? 'One more pick' : `${away} more picks`} to go.` };
  return { title, ink, line: away === 1 ? `${yours ? 'You are' : 'Your team is'} up next.` : `${away} picks until ${yours ? 'you' : 'your team'}.` };
}

/** What each agent wants now, and what its card says while they talk it over. */
function wantsOf(facts, turn) {
  const left = facts.draftBoard(), { talk } = facts.state.draft, decided = talk?.said === 'who';
  const card = (who) => {
    const symbol = left[who][0], { name, fact, normalDayPct } = facts.stock(symbol), takes = decided && (talk.by === who || talk.by === 'both'), waits = decided && !takes;
    return {
      who, symbol, name: name === symbol ? '' : name, plan: starPlan(facts, symbol),
      line: who === 'shadow' ? fact : facts.coachLine(symbol), more: who === 'shadow' ? facts.studyLine(symbol) : `${normalDayPct.toFixed(1)}% on a normal day`,
      state: turn.mine ? 'yours' : takes ? 'takes' : waits ? 'waits' : talk ? 'wants' : 'quiet',
      text: turn.mine ? `Draft ${symbol}` : takes ? `Takes ${symbol}` : waits ? 'Next one is mine' : `Wants ${symbol}`,
    };
  };
  const [shadow, coach] = AGENTS.map(card);
  return { shadow, coach, agree: shadow.symbol === coach.symbol };
}

/** A stock's plan on Monday, in a Star's place: what the draft compares stocks by. */
const starPlan = (facts, symbol) => planPicture(facts, { symbol, style: facts.styleFor(symbol), place: 0 });

function rowsOf(facts, turn, open) {
  return facts.draftBoard().board.slice(0, BOARD).map((symbol) => {
    const { name, fact } = facts.stock(symbol), has = facts.hasPlan(symbol), likes = facts.wantedBy(symbol), row = { symbol, name, inDirection: facts.fitsDirection(symbol), plan: has ? starPlan(facts, symbol) : null, likes, open: symbol === open };
    if (!row.open) return row;
    const lastRound = roundOf(turn.pick) >= DRAFT.rounds - 1, next = turn.mine && !lastRound ? facts.wantsAfter(symbol) : null;
    return {
      ...row, shadow: `${fact} ${facts.studyLine(symbol)}`, coach: facts.coachLine(symbol), draft: turn.mine ? `Draft ${symbol}` : 'Wait for your pick',
      after: next ? `Then your team would want ${next.shadow === next.coach ? next.shadow : `${next.shadow} or ${next.coach}`}.` : '',
    };
  });
}

export function draftModel(facts, ui) {
  const { seats, state, teams } = facts, { picks, chosen, draft } = state, turn = turnOf(facts), { full, mine, pick, ours } = turn, { mine: drafted } = facts.draftBoard(), rows = full ? [] : rowsOf(facts, turn, ui.row);
  // a pick of the player's side is violet when the player makes it and teal when the team does
  const byHand = (p) => (picks[p] ? chosen.includes(p) : byPlayer(p) && !draft.finishing);
  const who = (p) => { const seat = seatOf(p); return seat === seats.you ? (byHand(p) ? 'You' : 'Your team') : seat === seats.house ? 'House' : `${teams[seat].manager}${byPlayer(p) ? '' : "'s team"}`; };
  const inkOf = (p) => { const seat = seatOf(p); return seat === seats.you ? (byHand(p) ? 'you' : 'shadow') : seat === seats.rival ? 'rival' : 'pewter'; };
  return {
    full, mine, seconds: turn.seconds, head: headOf(facts, turn),
    slots: ownPicks(seats.you).map((p, k) => ({ round: k + 1, symbol: picks[p] ?? null, now: !full && ours && p === pick, ink: byHand(p) ? 'you' : 'shadow', who: byHand(p) ? 'You' : 'Team' })),
    round: Array.from({ length: DRAFT.teams }, (_, k) => roundOf(pick) * DRAFT.teams + k).map((p) => ({ pick: p, who: who(p), ink: inkOf(p), symbol: picks[p] ?? '', now: !full && p === pick })),
    wants: full ? null : wantsOf(facts, turn), rows,
    team: drafted.map(({ symbol, pick: p, byYou }) => ({ symbol, name: facts.stock(symbol).name, byYou, who: byYou ? 'Your pick' : byPlayer(p) ? 'Picked for you' : 'Team pick' })),
    finish: draft.running ? { text: 'Drafting...', off: true } : { text: 'Let the team finish my draft', off: false },
  };
}
