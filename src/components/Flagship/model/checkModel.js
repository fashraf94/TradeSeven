// src/components/Flagship/model/checkModel.js
//
// THE 2:00 PM MOMENT: the one plan the team talks about, what each agent would
// do with it, what that is worth, and what both say once it is decided. The
// Huddle and the stock's own page show the same two answers from here, and
// every screen that tells of a decision later names it the same way.

import { CHECK } from '../../../flagship/rules.js';
import { money, signed } from '../words';
import { endedAs } from './planModel';
import { NO_ANSWER } from './voicesModel';

const VERDICTS = { keep: 'Keep the plan', raise: 'Raise it' };
const say = (verdict, line) => ({ verdict, line });

/**
 * The open question, or null. Each side: `how` the rules' word for it, its verdict, what it is worth, and why. An agent whose
 * answer is not there yet has no side to take (`how` null), and then the question is `late`.
 */
export function tieModel(facts) {
  const { phase, day, step, now } = facts, open = phase === 'check' ? facts.check(day) : null;
  if (!open) return null;
  const { symbol, place, reached, raiseTo, style, views, why, checkMs } = open, at = facts.stockDay(symbol, day, step, place), losing = at.points < 0;
  const side = (who) => {
    if (!views[who]) return { how: null, ...NO_ANSWER, worth: '' };
    const how = views[who], goal = how === 'bank' ? null : facts.planOf(symbol, { style, place, start: at.start, raiseTo: how === 'raise' ? raiseTo : undefined, hi: at.hi, lo: at.lo, now: at.now.price });
    const verdict = how === 'bank' ? (losing ? 'Get out now' : reached ? 'Bank it' : 'Bank it now') : how === 'raise' && raiseTo === null ? 'Let it run' : VERDICTS[how];
    return { how, verdict, line: why[who], worth: how === 'bank' ? `Keep ${signed(at.points)}` : goal.bank === null ? 'To the close' : `${signed(goal.works)} at ${money(goal.bank)}` };
  };
  const minutes = Math.max(0, Math.round((checkMs + CHECK.answerWithinMs - now) / 60_000));
  return { symbol, place, reached, late: !views.shadow || !views.coach, points: at.points, pct: at.pct, x: at.x, left: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} left`, shadow: side('shadow'), coach: side('coach') };
}
/** The same in a few words. Two who have not both answered have not split. */
export const splitWords = ({ symbol, late }) => (late ? `They talk about ${symbol}` : `They split on ${symbol}`);
/** And what that means for the player. */
export const splitLine = (tie, asks = 'You decide.') => `${splitWords(tie)}. ${tie.late ? 'One is still thinking.' : asks}`;

/**
 * What was decided about a plan at the check, in the one word every screen goes by: 'bank', 'out' (a loss was taken),
 * 'raise', 'run' (raised past the last bomb), 'keep', or 'left' (it had reached its price, and that stayed as it was).
 * Null without a decision.
 */
export function decisionOn(facts, day) {
  const call = facts.state.calls[day];
  if (!call) return null;
  const { symbol, how, at, reached, raiseTo } = call;
  if (how === 'raise') return raiseTo === null ? 'run' : 'raise';
  if (how === 'keep') return reached ? 'left' : 'keep';
  const played = facts.stockDay(symbol, day, day < facts.day ? facts.closeStep : facts.step, facts.lineup(day).indexOf(symbol)), { end } = played;
  return end && (end.why === 'call' || end.at < at) ? endedAs(played) : 'keep'; // an order to bank takes no loss: then the plan went on
}

/** A decision in a sentence about its stock: 'banked GEV'. */
export const DID = Object.freeze({
  bank: (s) => `banked ${s}`, out: (s) => `got out of ${s}`, raise: (s) => `raised the price on ${s}`, run: (s) => `let ${s} run`, keep: (s) => `kept the plan on ${s}`, left: (s) => `left ${s} banked`,
});
/** The same as what there is to do: 'bank GEV'. */
export const TO_DO = Object.freeze({
  bank: (s) => `bank ${s}`, out: (s) => `get out of ${s}`, raise: (s) => `raise ${s}`, run: (s) => `let ${s} run`, keep: (s) => `keep ${s}'s plan`, left: (s) => `leave ${s} banked`,
});
/** What happened when nobody decided, because one of the two had no answer: 'GEV's plan went on'. */
export const wentOn = (did, name) => (did === 'left' ? `${name} stayed banked` : `${name}'s plan went on`);

/** What the one who wanted it says about a decision. */
const ACTS = Object.freeze({
  bank: (s) => say('Points are ours', `${s} cannot take them back today.`), out: (s) => say('We got out', `${s} cannot cost us more today.`),
  raise: (s) => say('New price set', `${s} has to go further now.`), run: () => say('It runs on', 'No price now. It goes to the close.'),
  keep: () => say('Plan stays on', 'I bank it if it gets there.'), left: (s) => say('It stays banked', `${s} cannot take the points back today.`),
});
/** What is said once a plan that went on has ended too. */
const ENDED = Object.freeze({ bank: say('It got there', 'The plan banked it for us.'), out: say('It turned', 'The plan got us out.') });

/** What both say about a stock once its plan has been decided, until the day closes: the one who lost the argument is in too. */
export function decidedVoices(facts, symbol) {
  const { day, phase, step, state } = facts, call = state.calls[day];
  if (phase !== 'open' || call?.symbol !== symbol || !call.with || call.by === 'plan') return null;
  const did = decisionOn(facts, day), goesOn = ['raise', 'run', 'keep'].includes(did), played = facts.stockDay(symbol, day, step, facts.lineup(day).indexOf(symbol)), since = goesOn ? endedAs(played) : null;
  const acts = !since ? ACTS[did](symbol) : played.end.why === 'watch' ? say('It left early', `${played.end.by} turned down, so the plan left.`) : ENDED[since], other = call.with === 'shadow' ? 'coach' : 'shadow';
  return { [call.with]: acts, [other]: call.by === 'both' ? say('Same here', since ? 'We both wanted to go on.' : 'We both wanted this.') : say('I am in', goesOn && !since ? 'One team. I will watch it with you.' : 'One team. We move on together.') };
}
