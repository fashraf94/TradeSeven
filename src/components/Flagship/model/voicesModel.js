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

/**
 * @param {Object} facts
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.side  'mine', 'rival' or 'taken' (facts.sideOf); a free agent's and a draft pick's voices are theirs (freeModel, draftModel)
 * @param {number} [o.day] the day the player is looking at
 */
export function voicesOf(facts, { symbol, side, day = facts.day }) {
  const { fact, setup } = facts.stock(symbol);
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
