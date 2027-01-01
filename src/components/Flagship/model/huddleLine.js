// src/components/Flagship/model/huddleLine.js
//
// THE HUDDLE'S ONE LINE, above the app's bar on every tab: what the team would
// tell the player right now, on this screen. When the team needs an answer the
// button says so and shows a 1.

import { STARS } from '../../../flagship/rules.js';
import { BOMBS, DAYS, marketTime, signed } from '../words';
import { matchModel } from './matchModel';

/** The morning the two bring the free agents to the player: Wednesday. */
export const SIGNING_DAY = 2;

const say = (who, text) => ({ who, text });
const WHO = Object.freeze({ shadow: 'Shadow', coach: 'Coach', both: 'Both' });

/** While the day is on: the stock nearest to its next bomb, else the one that has the most of them. */
function watching(facts) {
  const faces = matchModel(facts).rows.map((r) => r.mine), open = faces.filter((f) => f.state === 'open');
  const to = (f) => BOMBS[f.hits].at - f.x, near = open.filter((f) => f.x > 0 && f.hits < BOMBS.length && to(f) < 0.5).sort((a, b) => to(a) - to(b))[0];
  if (near) return say('coach', `${near.symbol} is ${Math.max(0.1, to(near) * facts.stock(near.symbol).normalDayPct).toFixed(1)}% from a ${BOMBS[near.hits].name}.`);
  const best = faces.filter((f) => f.hits && f.state !== 'out').sort((a, b) => b.hits - a.hits)[0];
  if (best) return say('coach', best.state === 'banked' ? `${best.symbol} is banked at ${signed(best.points)}.` : `${best.symbol} has its ${BOMBS[best.hits - 1].name}. Holding.`);
  return say('coach', 'Quiet so far. I am changing nothing.');
}

/** What the match is about at this moment. */
function onMatch(facts) {
  const { phase, day, lead, signed: signing, today } = facts;
  if (phase === 'over') return say('coach', lead > 0 ? 'Two wins. See what each of us added.' : lead < 0 ? 'We lost this one. Let us see why.' : 'A tie. See what each of us added.');
  if (phase === 'after') return say('shadow', `${today.mine >= today.theirs ? 'Good' : 'Rough'} ${DAYS[day]}. ${DAYS[day + 1]} is next.`);
  if (phase === 'open') return watching(facts);
  if (day === 0) {
    const mine = facts.planned(0)[1], kept = facts.lineup(0).indexOf(mine) < STARS;
    return say('coach', kept ? `${mine} is my Star. The bell is at ${marketTime(facts.bellOf(0))}.` : 'You changed my Star. I am with you.');
  }
  if (signing) return say('shadow', `${signing.symbol} is in. I am watching it closely.`);
  if (facts.behind) return say('both', `We trail by ${-lead}. We can catch up.`);
  if (facts.ahead) return say('both', `We lead by ${lead}. We can protect it.`);
  return say('shadow', `I found one nobody drafted: ${facts.freeOrder().shadow[0]}.`);
}

/**
 * @param {Object} facts
 * @param {string} tab
 * @param {Object} lines  what the tabs with a question of their own have to say: { free, group }
 */
export function huddleLine(facts, tab, { free, group } = {}) {
  const open = facts.phase === 'check' ? facts.check(facts.day) : null;
  const line = open ? say('both', `They split on ${open.symbol}. You break the tie.`)
    : tab === 'lineup' ? say('both', 'Tap any stock to hear us both.') : (tab === 'free' && free) || (tab === 'group' && group) || onMatch(facts);
  return { ...line, name: WHO[line.who], split: !!open, needs: !!needOf(facts) };
}

/** What the team is waiting for: a tie to break, a signing to decide, or a new stock to study while that can still make it a Star this week. */
export function needOf(facts) {
  const { phase, day, signed: signing, state } = facts;
  if (phase === 'check') return 'tie';
  if (phase === 'before' && day === SIGNING_DAY && !signing && !state.passed) return 'sign';
  return signing && day < DAYS.length - 1 && canStudy(facts, signing.symbol) ? 'study' : null; // one night, so not on the last day
}

/** A stock nobody has studied, and nobody was asked to. */
export const canStudy = (facts, symbol) => !facts.studied(symbol, Infinity) && facts.study[symbol] == null;
