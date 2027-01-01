// src/components/Flagship/model/voicesModel.js
//
// WHAT BOTH AGENTS SAY ABOUT A STOCK, wherever it is tapped: each gives a
// verdict in two or three words and one line behind it. The verdict on one of
// the player's own stocks is the place that agent would give it.

import { placeName } from '../words';

/** What a rival's stock could do to the player, by its chart. */
const THREAT = Object.freeze({
  up: ['A threat', 'It has been climbing. It can hurt us.'], breakout: ['Watch it', 'It just broke out.'], turning: ['Watch it', 'It is turning back up.'],
  sideways: ['No worry', 'It is going nowhere.'], falling: ['Needs a bounce', 'Still falling. It only helps them if it turns.'],
});

const say = (verdict, line) => ({ verdict, line });

/** How far down its own list of free agents each of them still says it likes one. */
const LIKED = Object.freeze({ shadow: 3, coach: 6 });
/** Does each agent like a free agent enough to say so. The coach never says it about a stock that is not its kind. */
export function likedBy(facts, symbol) {
  const named = facts.answer(), order = facts.freeOrder(), near = (who) => (facts.canSign && named[who] === symbol) || order[who].slice(0, LIKED[who]).includes(symbol);
  return { shadow: near('shadow'), coach: facts.coachMood(symbol) > 0 && near('coach') };
}

function onFree(facts, symbol) {
  const named = facts.answer(), order = facts.freeOrder(), mood = facts.coachMood(symbol), first = (who) => (facts.canSign && named[who] === symbol) || order[who][0] === symbol;
  return {
    shadow: say(first('shadow') ? 'Sign it' : likedBy(facts, symbol).shadow ? 'I like it' : facts.fitsDirection(symbol) ? 'Good fit' : 'Pass', `${facts.stock(symbol).fact} ${facts.studyLine(symbol)}`),
    coach: say(mood > 0 ? (first('coach') ? 'Sign it' : 'I like it') : mood === 0 ? 'Not now' : 'Pass', facts.coachLine(symbol)),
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
  const { fact, setup } = facts.stock(symbol);
  if (side === 'free') return onFree(facts, symbol);
  if (side === 'board') return onBoard(facts, symbol);
  if (side === 'mine') {
    const place = facts.placeFor(symbol, day);
    return { shadow: say(`${placeName(place.shadow)} for me`, `${fact} ${facts.studyLine(symbol, day)}`), coach: say(`${placeName(place.coach)} for me`, facts.coachLine(symbol, day)) };
  }
  const [verdict, line] = THREAT[setup];
  if (side === 'rival') return { shadow: say(`${facts.rival.manager}'s ${placeName(facts.rivalLineup(facts.day).indexOf(symbol))}`, fact), coach: say(verdict, line) };
  return { shadow: say('Taken', fact), coach: say('Not ours', line) };
}

/** What they say when a stock nobody has studied is moved to a Star's place. */
export const notYet = (facts, symbol) => ({
  shadow: say('Not yet', 'A Star needs my homework first. Give me one night.'),
  coach: say(facts.coachMood(symbol) > 0 ? 'I would play it' : 'No rush', facts.coachLine(symbol)),
});
