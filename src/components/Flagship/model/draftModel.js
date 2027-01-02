// src/components/Flagship/model/draftModel.js
//
// THE DRAFT, as the screen shows it: whose turn it is and what comes next, the
// player's seven places, what each agent wants, and the board. The order of the
// draft and the team's own picks are the rules' (src/flagship/draft.js). On a
// wide screen the Huddle stands beside the board; what it is about is in
// draftTalkModel.js.

import { PICKS, byPlayer, roundOf, seatOf } from '../../../flagship/draft.js';
import { DRAFT } from '../../../flagship/rules.js';
import { chartWords, commas, likedText, nameOf, sentences, usualDay, whose } from '../words';
import { drawPlan, endsLabel } from './planModel';

/** How many stocks the board shows, best first. */
const BOARD = 14;
const AGENTS = ['shadow', 'coach'];

/** Who somebody is in a sentence: 'Maya', 'The house team'. */
const named = ({ teams, seats }, seat) => (seat === seats.house ? 'The house team' : teams[seat].manager);
/** Who picks for another team: the person by hand, or "Maya's team" in the rounds of the agents. Nobody picks by hand for a team of the computer. */
const picker = ({ teams }, seat, hand) => { const { manager, computer } = teams[seat]; return hand || computer ? manager : `${whose(manager)} team`; };
/** Which team took a stock that is gone. */
export const whoTook = (facts, symbol) => named(facts, seatOf(facts.state.picks.indexOf(symbol)));

/** Whose turn it is right now. `mine` is the player's own pick, with the seconds left on it; `hand` says whether a person picks in this round. */
export function turnOf(facts) {
  const { picks, draft } = facts.state, full = picks.length >= PICKS, pick = Math.min(picks.length, PICKS - 1), seat = seatOf(pick), ours = !full && seat === facts.seats.you, hand = byPlayer(pick) && !(ours && draft.finishing);
  return { full, pick, seat, ours, hand, mine: ours && hand, seconds: draft.clock };
}

/** The player's own picks by number, one a round. */
const ownPicks = (seat) => Array.from({ length: PICKS }, (_, pick) => pick).filter((pick) => seatOf(pick) === seat);

/** When the player's side picks next: `next` by number, or undefined once its seven are in; `away` counts the picks until then, or until the end. */
export function nextPick(facts, pick) {
  const next = ownPicks(facts.seats.you).find((p) => p > pick);
  return { next, away: (next ?? PICKS) - pick };
}

const COUNT = ['Your team made all seven picks for you.', 'One pick was yours. Your team made the other six.', 'Two picks were yours. Your team made the other five.', 'Three picks were yours. Your team made the other four.', 'Four picks were yours, three were theirs.'];

/** The two lines on top: whose turn, and what just happened or comes next. */
export function headOf(facts, turn) {
  const { seats, state } = facts, { draft, chosen } = state, { full, pick, seat, ours, hand, mine } = turn, { talk, last, late } = draft;
  if (full) return { title: 'Your seven are in', ink: 'ink', line: COUNT[chosen.length] };
  const title = ours ? (hand ? 'Your pick' : "Your team's pick") : `${seat === seats.house ? 'The house team' : picker(facts, seat, hand)} is picking`;
  const ink = ours ? (hand ? 'you' : 'shadow') : seat === seats.rival ? 'rival' : 'pewter';
  const came = late ? `Time ran out, so your team took ${late} for you.` : last ? `Your team took ${last.symbol}. ${last.by === 'both' ? 'They agreed.' : `It was ${last.by === 'shadow' ? "Shadow's" : "Coach's"} turn.`}` : '';
  if (mine) return { title, ink, line: came || 'Then your team picks the next one.' };
  if (ours) return { title, ink, line: talk?.said !== 'who' ? 'Shadow and Coach choose this one.' : talk.by === 'both' ? 'They want the same stock.' : 'They split, so they take turns.' };
  if (late) return { title, ink, line: came };
  const { next, away } = nextPick(facts, pick), yours = next !== undefined && byPlayer(next) && !draft.finishing;
  if (next === undefined) return { title, ink, line: `Your seven are in. ${away === 1 ? 'One more pick' : `${away} more picks`} to go.` };
  return { title, ink, line: away === 1 ? `${yours ? 'You are' : 'Your team is'} up next.` : `${away} picks until ${yours ? 'you' : 'your team'}.` };
}

const LOOKS = { name: 'Still looking', line: 'I have not named one yet.' };
/** What each agent wants now, and what its card says while they talk it over. One that has no answer yet has no stock. */
function wantsOf(facts, turn) {
  const left = facts.draftBoard(), { talk } = facts.state.draft, decided = talk?.said === 'who';
  const card = (who) => {
    const symbol = left[who][0], takes = decided && (talk.by === who || talk.by === 'both'), waits = decided && !takes;
    if (!symbol) return { who, symbol: null, ...LOOKS, state: 'quiet' };
    const usual = usualDay(facts.stock(symbol));
    return {
      who, symbol, name: nameOf(facts.stock(symbol)), plan: starPlan(facts, symbol),
      line: who === 'shadow' ? facts.stock(symbol).fact : facts.coachLine(symbol), more: who === 'shadow' ? facts.studyLine(symbol) : usual && `${usual} on a normal day`,
      state: turn.mine ? 'yours' : takes ? 'takes' : waits ? 'waits' : talk ? 'wants' : 'quiet',
      text: turn.mine ? `Draft ${symbol}` : takes ? `Takes ${symbol}` : waits ? 'Fine with me' : `Wants ${symbol}`,
    };
  };
  const [shadow, coach] = AGENTS.map(card);
  return { shadow, coach, agree: !!shadow.symbol && shadow.symbol === coach.symbol };
}

/** A stock's plan on Monday, in a Star's place: what the draft compares stocks by. */
export const starPlan = (facts, symbol) => drawPlan(facts, { symbol, style: facts.styleFor(symbol), place: 0 });

/** What the team would want in its own next round if the player took this one now. */
export function afterIt(facts, turn, symbol) {
  const lastRound = roundOf(turn.pick) >= DRAFT.rounds - 1, next = turn.mine && !lastRound ? facts.wantsAfter(symbol) : null, wanted = [...new Set([next?.shadow, next?.coach].filter(Boolean))];
  return wanted.length ? `Then your team would want ${wanted.join(' or ')}.` : '';
}

function rowsOf(facts, turn, open, most) {
  return facts.draftBoard().board.slice(0, most).map((symbol) => {
    const stock = facts.stock(symbol), name = nameOf(stock), plan = facts.hasPlan(symbol) ? starPlan(facts, symbol) : null, inDirection = facts.fitsDirection(symbol);
    const wanted = facts.wantedBy(symbol), likes = { shadow: wanted.shadow, coach: wanted.coach && facts.coachMood(symbol) > 0 }; // a coach that would take a stock which is not its kind does not like it
    const row = {
      symbol, name, inDirection, plan, likes, open: symbol === open, read: chartWords(facts, symbol), usual: usualDay(stock),
      label: `${commas(symbol, name)}, ${plan ? endsLabel(plan) : 'no plan yet'}${inDirection ? ', fits your direction' : ''}${likedText(likes)}`,
    };
    if (!row.open) return row;
    return { ...row, shadow: sentences(stock.fact, facts.studyLine(symbol)), coach: facts.coachLine(symbol), draft: turn.mine ? `Draft ${symbol}` : 'Wait for your pick', after: afterIt(facts, turn, symbol) };
  });
}

/** @param {number} [most] how many stocks the board shows */
export function draftModel(facts, ui, most = BOARD) {
  const { seats, state } = facts, { picks, chosen, draft } = state, turn = turnOf(facts), { full, mine, pick, ours } = turn, { mine: drafted } = facts.draftBoard(), rows = full ? [] : rowsOf(facts, turn, ui.row, most);
  // a pick of the player's side is violet when the player makes it and teal when the team does
  const byHand = (p) => (picks[p] ? chosen.includes(p) : byPlayer(p) && !draft.finishing);
  const who = (p) => { const seat = seatOf(p); return seat === seats.you ? (byHand(p) ? 'You' : 'Your team') : seat === seats.house ? 'House' : picker(facts, seat, byPlayer(p)); };
  const inkOf = (p) => { const seat = seatOf(p); return seat === seats.you ? (byHand(p) ? 'you' : 'shadow') : seat === seats.rival ? 'rival' : 'pewter'; };
  return {
    full, mine, seconds: turn.seconds, head: headOf(facts, turn), count: full ? `${PICKS} of ${PICKS + facts.draftBoard().board.length} stocks are gone` : `Round ${roundOf(pick) + 1} of ${DRAFT.rounds}`,
    slots: ownPicks(seats.you).map((p, k) => {
      const symbol = picks[p] ?? null, hand = byHand(p), now = !full && ours && p === pick;
      return { round: k + 1, symbol, now, ink: hand ? 'you' : 'shadow', who: hand ? 'You' : 'Team', name: symbol ? nameOf(facts.stock(symbol)) : now ? (hand ? 'Your pick' : 'Choosing') : '' };
    }),
    round: Array.from({ length: DRAFT.teams }, (_, k) => roundOf(pick) * DRAFT.teams + k).map((p) => ({ pick: p, who: who(p), ink: inkOf(p), symbol: picks[p] ?? '', now: !full && p === pick })),
    wants: full ? null : wantsOf(facts, turn), rows,
    team: drafted.map(({ symbol, pick: p, byYou }) => ({ symbol, name: nameOf(facts.stock(symbol)), byYou, who: byYou ? 'Your pick' : byPlayer(p) ? 'Picked for you' : 'Team pick' })),
    finish: draft.running ? { text: 'Drafting...', off: true } : { text: 'Let the team finish my draft', off: false },
  };
}
