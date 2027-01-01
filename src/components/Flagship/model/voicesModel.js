// src/components/Flagship/model/voicesModel.js
//
// WHAT BOTH AGENTS SAY ABOUT A STOCK, wherever it is tapped: each gives a
// verdict in two or three words and one line behind it. The verdict on one of
// the player's own stocks is the place that agent would give it. An agent that
// has not answered yet says so.

import { STARS } from '../../../flagship/rules.js';
import { dayName, money, normalOf, placeName, sentences, wayOf } from '../words';

const say = (verdict, line) => ({ verdict, line });
/** What an agent says that has no answer yet. */
export const NO_ANSWER = Object.freeze(say('Still thinking', 'I have no answer yet.'));

/** Somebody else's stock by its chart: the verdict, what the chart does, and what that means for the player who meets that team. */
const THREAT = Object.freeze({
  up: ['A threat', 'It has been climbing.', 'It can hurt us.'], breakout: ['Watch it', 'It just broke out.'], turning: ['Watch it', 'It is turning back up.'],
  sideways: ['No worry', 'It is going nowhere.'], falling: ['Needs a bounce', 'Still falling.', 'It only helps them if it turns.'], bounce: ['Watch it', 'It is bouncing.', 'That helps them.'],
});
/** The same on a day that goes the other way. */
const TODAY = Object.freeze({ up: ['Watch it', 'It is up today.', 'That helps them.'], down: ['Not today', 'It is down today.', 'That helps us.'] });
const UNREAD = ['Hard to say', 'Nobody has read its chart yet.'];
/** How much of a normal day is enough to say that a day goes against the chart. */
const ENOUGH = 0.5;

/** What to say about somebody else's stock: its chart, unless today says something else. A falling stock that is up at all is not still falling, and one that bounces does not while it is down. */
function threatOf(facts, symbol) {
  const chart = facts.looks(symbol), move = facts.started ? facts.dayMove(symbol) : 0, days = move / normalOf(facts.stock(symbol));
  if (chart === 'falling') return wayOf(move) > 0 ? TODAY.up : THREAT.falling;
  if (chart === 'bounce') return wayOf(move) < 0 ? TODAY.down : THREAT.bounce;
  return chart === 'sideways' && days >= ENOUGH ? TODAY.up : days <= -ENOUGH ? TODAY.down : THREAT[chart] ?? UNREAD;
}

/** How far down its own list of free agents each of them still says it likes one. */
const LIKED = Object.freeze({ shadow: 3, coach: 6 });
/** Did an agent name this free agent for the question on the table, while one can be signed. */
const isNamed = (facts, who, symbol) => facts.canSign && facts.answer()[who] === symbol;
/** Does each agent like a free agent enough to say so, next to the team without `drop`, who would leave for it. The coach never says it about a stock that is not its kind. */
export function likedBy(facts, symbol, drop) {
  const order = facts.freeOrder(), near = (who) => isNamed(facts, who, symbol) || order[who].slice(0, LIKED[who]).includes(symbol);
  return { shadow: near('shadow'), coach: facts.coachMood(symbol, facts.day, drop) > 0 && near('coach') };
}

/**
 * How the coach takes a free agent, next to the team without the one that would leave for it: whether it is its kind, whether
 * it closed beyond the price the coach had asked for, and what it says. `wants` is one of the two.
 */
export function coachOn(facts, symbol, drop) {
  const mood = facts.coachMood(symbol, facts.day, drop), came = mood > 0 ? null : facts.cameTo(symbol);
  return { mood, came, wants: mood > 0 || !!came, line: came ? `It closed ${came.above ? 'above' : 'below'} ${money(came.price)}, as I asked.` : facts.coachLine(symbol, facts.day, drop) };
}

/** What Shadow says about any stock: what it knows about the company, and how well. That is what it knows now: a night that is still to come has not taught it anything, whatever day the plan is for. */
export const shadowLine = (facts, symbol) => sentences(facts.stock(symbol).fact, facts.studyLine(symbol));

/** "Sign it" is about the one stock each of them named. A coach that had to name one which is not its kind says that too. */
function onFree(facts, symbol, drop) {
  const { mood, came, line } = coachOn(facts, symbol, drop), likes = likedBy(facts, symbol, drop), named = { shadow: isNamed(facts, 'shadow', symbol), coach: isNamed(facts, 'coach', symbol) };
  const coach = mood > 0 ? (named.coach ? 'Sign it' : likes.coach ? 'I like it' : 'It could work') : came ? (named.coach ? 'Sign it' : 'It can start') : named.coach ? 'If we must' : mood === 0 ? 'Not now' : 'Pass';
  return { shadow: say(named.shadow ? 'Sign it' : likes.shadow ? 'I like it' : facts.fitsDirection(symbol) ? 'Good fit' : 'Pass', shadowLine(facts, symbol)), coach: say(coach, line) };
}

/** On the draft board: whose first choice it is, and who would still be glad to have it. A coach whose first choice is not its kind says so, as it does about a free agent. */
function onBoard(facts, symbol) {
  const { shadow, coach, first } = facts.wantedBy(symbol), ours = facts.draftBoard().team.includes(symbol), likes = facts.coachMood(symbol) > 0;
  return {
    shadow: say(ours ? 'One of ours' : first.shadow ? 'My pick' : shadow ? 'I like it' : 'Not first for me', shadowLine(facts, symbol)),
    coach: say(ours ? 'One of ours' : first.coach ? (likes ? 'My pick' : 'If we must') : !likes ? 'Not for me' : coach ? 'I like it' : 'It could work', facts.coachLine(symbol)),
  };
}

/** Why the coach plays a stock as a Star: it is its kind, or the team knows it, which a Star needs, or will know it by then. */
export function starLine(facts, symbol, day) {
  if (facts.coachMood(symbol, day) > 0) return facts.coachLine(symbol, day);
  return !facts.studied(symbol, day) ? 'Nobody else is studied, so it stands in.' : facts.studied(symbol, facts.day) ? 'We have studied it, and a Star needs that.' : 'Shadow reads it tonight, and a Star needs that.';
}

/** One of the player's own: the place each would give it, and why. */
function onOurs(facts, symbol, day) {
  const { shadow, coach } = facts.placeFor(symbol, day), at = (place, line) => (place == null ? NO_ANSWER : say(`${placeName(place)} for me`, line));
  return { shadow: at(shadow, shadowLine(facts, symbol)), coach: at(coach, coach < STARS ? starLine(facts, symbol, day) : facts.coachLine(symbol, day)) };
}

/**
 * @param {Object} facts
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.side  'mine', 'rival', 'free' or 'taken', and in the draft 'board' or 'gone' (facts.sideOf)
 * @param {number} [o.day] the day the player is looking at
 * @param {string} [o.drop] for a free agent, the stock that would leave for it (freeModel.js roomFor)
 */
export function voicesOf(facts, { symbol, side, day = facts.day, drop }) {
  if (side === 'free') return onFree(facts, symbol, drop);
  if (side === 'board') return onBoard(facts, symbol);
  if (side === 'mine') return onOurs(facts, symbol, day);
  const { fact } = facts.stock(symbol), [verdict, chart, forUs] = threatOf(facts, symbol);
  if (side === 'rival') return { shadow: say(theirPlace(facts, facts.rivalLineup(facts.day).indexOf(symbol)), fact), coach: say(verdict, sentences(chart, forUs)) };
  return { shadow: say('Taken', fact), coach: say('Not ours', chart) }; // a team the player does not meet cannot hurt them
}

/** What Shadow says of a stock that only the other side has: how much it swings on a normal day. */
export const swingOf = (stock) => { const usual = normalOf(stock); return usual >= 3.4 ? 'It can swing' : usual >= 2.2 ? 'It can move' : usual ? 'It moves slowly' : UNREAD[0]; };

/** Whose a rival's stock is, and as what: "Maya's Star", or only whose while it has no place that day. */
export const theirPlace = ({ rival: { manager } }, place) => (place < 0 ? `${manager}'s stock` : `${manager}'s ${placeName(place)}`);

/** What they say when a stock nobody has studied is moved to a Star's place. */
export function notYet(facts, symbol) {
  const from = facts.study[symbol], when = from == null ? '' : dayName(facts, from);
  return {
    shadow: say('Not yet', from == null ? 'A Star needs my homework first. Give me one night.' : `I am reading it tonight. ${when ? `From ${when}` : 'Next week'} it can be a Star.`),
    coach: say(facts.coachMood(symbol) > 0 ? 'I would play it' : 'No rush', facts.coachLine(symbol)),
  };
}
