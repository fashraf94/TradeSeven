// src/components/Flagship/model/checkModel.js
//
// THE 2:00 PM MOMENT: the one plan the team talks about, what each agent would
// do with it, what that is worth, and what both say once it is decided. The
// Huddle and the stock's own page show the same two answers from here.

import { CHECK } from '../../../flagship/rules.js';
import { money, signed } from '../words';

const VERDICTS = { keep: 'Keep the plan', raise: 'Raise it' };
const say = (verdict, line) => ({ verdict, line });

/** The open question, or null. Each side: `how` the rules' word for it, its verdict, what it is worth, and why. */
export function tieModel(facts) {
  const { phase, day, step, now } = facts, open = phase === 'check' ? facts.check(day) : null;
  if (!open) return null;
  const { symbol, place, reached, raiseTo, style, views, why, checkMs } = open, at = facts.stockDay(symbol, day, step, place), losing = at.pct < 0;
  const side = (who) => {
    const how = views[who], goal = how === 'bank' ? null : facts.planOf(symbol, { style, place, start: facts.closeBefore(symbol, day), raiseTo: how === 'raise' ? raiseTo : undefined });
    const verdict = how === 'bank' ? (losing ? 'Get out now' : reached ? 'Bank it' : 'Bank it now') : how === 'raise' && raiseTo === null ? 'Let it run' : VERDICTS[how];
    return { how, verdict, line: why[who], worth: how === 'bank' ? `Keep ${signed(at.points)}` : goal.bank === null ? 'To the close' : `${signed(goal.works)} at ${money(goal.bank)}` };
  };
  const minutes = Math.round((checkMs + CHECK.answerWithinMs - now) / 60_000);
  return { symbol, place, reached, points: at.points, pct: at.pct, x: at.x, left: `${minutes} minutes left`, shadow: side('shadow'), coach: side('coach') };
}

/** What both say about a stock once its plan has been decided, until the day closes: the one who lost the argument is in too. */
export function decidedVoices(facts, symbol) {
  const { day, phase, state } = facts, call = state.calls[day];
  if (phase !== 'open' || call?.symbol !== symbol || !call.with) return null;
  const other = call.with === 'shadow' ? 'coach' : 'shadow';
  const acts = call.how === 'bank' ? say('Points are ours', `${symbol} cannot take them back today.`) : call.how === 'raise' ? say('New price set', `${symbol} has to go further now.`) : say('Plan stays on', 'I bank it if it gets there.');
  return { [call.with]: acts, [other]: say('I am in', 'One team. I will watch it with you.') };
}
