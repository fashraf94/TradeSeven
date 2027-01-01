// src/components/Flagship/model/voicesModel.js
//
// WHAT BOTH AGENTS SAY ABOUT A STOCK, wherever it is tapped: each gives a
// verdict in two or three words and one line behind it. The verdict on one of
// the player's own stocks is the place that agent would give it.

import { dayName, placeName, wayOf } from '../words';

/** Somebody else's stock by its chart: the verdict, what the chart does, and what that means for the player who meets that team. */
const THREAT = Object.freeze({
  up: ['A threat', 'It has been climbing.', 'It can hurt us.'], breakout: ['Watch it', 'It just broke out.'], turning: ['Watch it', 'It is turning back up.'],
  sideways: ['No worry', 'It is going nowhere.'], falling: ['Needs a bounce', 'Still falling.', 'It only helps them if it turns.'],
});
/** The same on a day that goes the other way. */
const TODAY = Object.freeze({ up: ['Watch it', 'It is up today.', 'That helps them.'], down: ['Not today', 'It is down today.', 'That helps us.'] });
/** How much of a normal day is enough to say that a day goes against the chart. */
const ENOUGH = 0.5;

/** What to say about somebody else's stock: its chart, unless today says something else. A falling stock that is up at all is not still falling. */
function threatOf(facts, symbol) {
  const { setup, normalDayPct } = facts.stock(symbol), move = facts.started ? facts.dayMove(symbol) : 0, days = move / normalDayPct;
  if (setup === 'falling') return wayOf(move) > 0 ? TODAY.up : THREAT.falling;
  return setup === 'sideways' && days >= ENOUGH ? TODAY.up : days <= -ENOUGH ? TODAY.down : THREAT[setup];
}

const say = (verdict, line) => ({ verdict, line });

/** How far down its own list of free agents each of them still says it likes one. */
const LIKED = Object.freeze({ shadow: 3, coach: 6 });
/** Did an agent name this free agent for the question on the table, while one can be signed. */
const isNamed = (facts, who, symbol) => facts.canSign && facts.answer()[who] === symbol;
/** Does each agent like a free agent enough to say so. The coach never says it about a stock that is not its kind. */
export function likedBy(facts, symbol) {
  const order = facts.freeOrder(), near = (who) => isNamed(facts, who, symbol) || order[who].slice(0, LIKED[who]).includes(symbol);
  return { shadow: near('shadow'), coach: facts.coachMood(symbol) > 0 && near('coach') };
}

/** "Sign it" is about the one stock each of them named. A coach that had to name one which is not its kind says that too. */
function onFree(facts, symbol) {
  const mood = facts.coachMood(symbol), likes = likedBy(facts, symbol), named = { shadow: isNamed(facts, 'shadow', symbol), coach: isNamed(facts, 'coach', symbol) };
  return {
    shadow: say(named.shadow ? 'Sign it' : likes.shadow ? 'I like it' : facts.fitsDirection(symbol) ? 'Good fit' : 'Pass', `${facts.stock(symbol).fact} ${facts.studyLine(symbol)}`),
    coach: say(mood > 0 ? (named.coach ? 'Sign it' : likes.coach ? 'I like it' : 'It could work') : named.coach ? 'If we must' : mood === 0 ? 'Not now' : 'Pass', facts.coachLine(symbol)),
  };
}

/** On the draft board: whose first choice it is, and who would still be glad to have it. */
function onBoard(facts, symbol) {
  const { shadow, coach, first } = facts.wantedBy(symbol), ours = facts.draftBoard().team.includes(symbol), verdict = (top, near, other) => (ours ? 'One of ours' : top ? 'My pick' : near ? 'I like it' : other);
  return {
    shadow: say(verdict(first.shadow, shadow, 'Not first for me'), `${facts.stock(symbol).fact} ${facts.studyLine(symbol)}`),
    coach: say(verdict(first.coach, coach, facts.coachMood(symbol) > 0 ? 'It could work' : 'Not for me'), facts.coachLine(symbol)),
  };
}

/**
 * @param {Object} facts
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.side  'mine', 'rival', 'free' or 'taken', and in the draft 'board' or 'gone' (facts.sideOf)
 * @param {number} [o.day] the day the player is looking at
 */
export function voicesOf(facts, { symbol, side, day = facts.day }) {
  const { fact } = facts.stock(symbol);
  if (side === 'free') return onFree(facts, symbol);
  if (side === 'board') return onBoard(facts, symbol);
  if (side === 'mine') {
    const place = facts.placeFor(symbol, day);
    return { shadow: say(`${placeName(place.shadow)} for me`, `${fact} ${facts.studyLine(symbol, day)}`), coach: say(`${placeName(place.coach)} for me`, facts.coachLine(symbol, day)) };
  }
  const [verdict, chart, forUs] = threatOf(facts, symbol);
  if (side === 'rival') return { shadow: say(`${facts.rival.manager}'s ${placeName(facts.rivalLineup(facts.day).indexOf(symbol))}`, fact), coach: say(verdict, forUs ? `${chart} ${forUs}` : chart) };
  return { shadow: say('Taken', fact), coach: say('Not ours', chart) }; // a team the player does not meet cannot hurt them
}

/** What they say when a stock nobody has studied is moved to a Star's place. */
export function notYet(facts, symbol) {
  const from = facts.study[symbol], when = from == null ? '' : dayName(facts, from);
  return {
    shadow: say('Not yet', from == null ? 'A Star needs my homework first. Give me one night.' : `I am reading it tonight. ${when ? `From ${when}` : 'Next week'} it can be a Star.`),
    coach: say(facts.coachMood(symbol) > 0 ? 'I would play it' : 'No rush', facts.coachLine(symbol)),
  };
}
