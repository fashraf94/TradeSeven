// src/components/Flagship/model/huddleLine.js
//
// THE HUDDLE'S ONE LINE, above the app's bar on every tab: what the team would
// tell the player right now, on this screen. When the team needs an answer the
// button says so and shows a 1.

import { STARS } from '../../../flagship/rules.js';
import { BOMBS, dayName, listOf, marketTime, money, score, signed } from '../words';
import { splitLine, tieModel } from './checkModel';
import { matchModel } from './matchModel';

/** The morning the two bring the free agents to the player: the week's third. */
export const SIGNING_DAY = 2;

const say = (who, text) => ({ who, text });
const WHO = Object.freeze({ shadow: 'Shadow', coach: 'Coach', both: 'Both' });
const QUIET = say('coach', 'Quiet so far. I am changing nothing.');

/** While the day is on: the stock nearest to its next bomb, else the one that has the most of them, else the ones that got out. */
function watching(facts) {
  if (facts.step >= facts.closeStep) return say('coach', 'That was the bell. I add it up.');
  const faces = matchModel(facts).rows.map((r) => r.mine), open = faces.filter((f) => f.state === 'open'), out = faces.filter((f) => f.state === 'out').map((f) => f.symbol);
  const to = (f) => BOMBS[f.hits].at - f.x, near = open.filter((f) => f.x > 0 && f.hits < BOMBS.length && to(f) < 0.5).sort((a, b) => to(a) - to(b))[0];
  if (near) return say('coach', `${near.symbol} is ${Math.max(0.1, to(near) * facts.stock(near.symbol).normalDayPct).toFixed(1)}% from a ${BOMBS[near.hits].name}.`);
  const best = faces.filter((f) => f.state === 'banked' || (f.hits && f.state !== 'out')).sort((a, b) => b.hits - a.hits)[0];
  if (best) return say('coach', best.state === 'banked' ? `${best.symbol} is banked at ${signed(best.points)}.` : `${best.symbol} has its ${BOMBS[best.hits - 1].name}. Holding.`);
  return out.length ? say('coach', `${out.length > 2 ? `${out.length} plans` : listOf(out)} got out. ${open.length ? 'The others hold.' : 'That was our day.'}`) : QUIET;
}

/** Which free agent the team puts forward, and who named it: Shadow's, or the coach's while Shadow has no answer. Both null while nobody has one. */
export function foundBy(facts) {
  const { shadow, coach } = facts.answer(), who = shadow ? 'shadow' : coach ? 'coach' : null;
  return { who, symbol: { shadow, coach }[who] ?? null };
}

/** A free agent the player asked to hear about, when its price came on the last day that closed: as long as it can be signed and no day is on. */
function justCame({ canSign, live, closed, state, sideOf, cameTo }) {
  if (!canSign || live) return null;
  return Object.keys(state.watching).filter((symbol) => state.watching[symbol] && sideOf(symbol) === 'free').map((symbol) => ({ symbol, ...cameTo(symbol) })).find((c) => c.day === closed - 1) ?? null;
}

const COUNT = ['No wins', 'One win', 'Two wins', 'Three wins'];
/** The player's wins in the group with the week that just ended: 'Two wins'. */
export function winsText(facts) {
  const wins = facts.recordOf(facts.seats.you).wins + (facts.lead > 0 ? 1 : 0);
  return COUNT[wins] ?? `${wins} wins`;
}

/** What the match is about at this moment. */
function onMatch(facts) {
  const { phase, day, lead, signed: signing, today: { mine, theirs } } = facts, came = justCame(facts);
  if (phase === 'over') return say('coach', lead > 0 ? `${winsText(facts)}. See what each of us added.` : lead < 0 ? 'We lost this one. Let us see why.' : 'A tie. See what each of us added.');
  if (came) return say('coach', `${came.symbol} closed ${came.above ? 'above' : 'below'} ${money(came.price)}. Its plan can start.`);
  if (phase === 'after') return say('shadow', `${mine > theirs ? 'Good' : mine < theirs ? 'Rough' : 'An even'} ${dayName(facts, day)}. ${dayName(facts, day + 1)} is next.`);
  if (phase === 'open') return watching(facts);
  if (day === 0) {
    const star = facts.planned(0)[1], bell = `The bell is at ${marketTime(facts.bellOf(0))}.`;
    return say('coach', !star ? `I have not named my Star yet. ${bell}` : facts.lineup(0).indexOf(star) < STARS ? `${star} is my Star. ${bell}` : 'You changed my Star. I am with you.');
  }
  if (signing) return say('shadow', `${signing.symbol} is in. I am watching it closely.`);
  if (facts.behind) return say('both', `We trail by ${score(-lead)}. We can catch up.`);
  if (facts.ahead) return say('both', `We lead by ${score(lead)}. We can protect it.`);
  const { who, symbol } = foundBy(facts);
  return symbol ? say(who, `I found one nobody drafted: ${symbol}.`) : QUIET;
}

/**
 * @param {Object} facts
 * @param {string} tab
 * @param {Object} lines  what the tabs with a question of their own have to say: { free, group }
 */
export function huddleLine(facts, tab, { free, group } = {}) {
  const open = tieModel(facts);
  const line = open ? say('both', splitLine(open, 'You break the tie.'))
    : tab === 'lineup' ? say('both', 'Tap any stock to hear us both.') : (tab === 'free' && free) || (tab === 'group' && group) || onMatch(facts);
  return { ...line, name: WHO[line.who], split: !!open, needs: !!needOf(facts) };
}

/** What the team is waiting for: a tie to break, a signing to decide, or a new stock to study while that can still make it a Star this week. */
export function needOf(facts) {
  const { phase, day, signed: signing, state } = facts;
  if (phase === 'check') return 'tie';
  if (phase === 'before' && day === SIGNING_DAY && !signing && !state.passed && foundBy(facts).symbol) return 'sign';
  return signing && day < facts.days.length - 1 && canStudy(facts, signing.symbol) ? 'study' : null; // one night, so not on the last day
}

/** A stock nobody has studied, and nobody was asked to. */
export const canStudy = (facts, symbol) => !facts.studied(symbol, Infinity) && facts.study[symbol] == null;
