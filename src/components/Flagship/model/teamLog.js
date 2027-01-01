// src/components/Flagship/model/teamLog.js
//
// WHAT THE TEAM DID, newest first: every change to the week with the moment it
// happened and who made it. The two agents work every morning at 8:00 ET and
// let the plans run; the player is in it whenever something was their word.

import { STARS } from '../../../flagship/rules.js';
import { SHORT, listOf, shortTime, signed as points } from '../words';

const MINUTE = 60_000;
/** The morning's work before a 9:30 bell: the lineup at 8:00, who goes to Support at 8:01, who joined at 8:05. */
const BEFORE_BELL = Object.freeze({ lineup: 90, fell: 89, joined: 85 });
/** The places below the Cores. */
const SUPPORT = 4;

const CALLS = Object.freeze({ bank: 'Banked', raise: 'Raised the price on', keep: 'Kept the plan on' });
const BY = Object.freeze({ you: ', your call', away: ', you were away', order: ', called ahead' });

/** Is a plan that just ended as bold as it was because the player said so? A stock that joined came with its plan. */
function wasYours({ state, startStyle, signed }, symbol, style) {
  const words = state.styles[symbol] || [];
  return style !== startStyle && words.length > (signed?.symbol === symbol ? 1 : 0);
}

/** @param {number} [most] how many of them */
export function teamLog(facts, most = 4) {
  const { day, started, step, closeStep, state, signed } = facts, done = [];
  for (let d = 0; d <= day; d += 1) {
    const seven = facts.lineup(d), own = !!state.lineups[d], bell = facts.bellOf(d);
    const add = (at, text, ...who) => done.push({ key: `${d}:${text}`, at, when: `${SHORT[d]} ${shortTime(at)}`, text, shadow: who.includes('shadow'), coach: who.includes('coach'), you: who.includes('you') });
    const morning = (what, ...rest) => add(bell - BEFORE_BELL[what] * MINUTE, ...rest);

    if (own) morning('lineup', 'You changed the lineup', 'you'); else morning('lineup', `${listOf(seven.slice(0, STARS))} are your Stars`, 'shadow', 'coach');
    const low = own ? [] : facts.fellOn(d).filter((s) => seven.indexOf(s) >= SUPPORT);
    if (low.length) morning('fell', `${listOf(low)} fell hard, so ${low.length > 1 ? 'they' : 'it'} went to Support`, 'coach', 'you');
    if (signed?.from === d) morning('joined', `${signed.symbol} joined, ${signed.drop} left`, 'shadow', facts.coachMood(signed.symbol, d) > 0 && 'coach', 'you');

    if (d === day && !started) break;
    const now = d === day ? step : closeStep, call = state.calls[d];
    seven.forEach((symbol, place) => {
      const played = facts.stockDay(symbol, d, now, place), { end } = played;
      if (!end || end.why === 'call') return;
      add(end.seen, `${symbol} ${end.why === 'bank' ? 'reached its price: banked' : 'fell to its exit:'} ${points(played.points)}`, 'coach', wasYours(facts, symbol, played.style) && 'you');
    });
    if (call && now >= facts.checkStep) add(facts.checkOf(d), `${CALLS[call.how]} ${call.symbol}${BY[call.by] || ''}`, call.with || (call.by === 'both' && 'shadow'), call.by === 'both' && 'coach', BY[call.by] && call.by !== 'away' && 'you');
  }
  return done.sort((a, b) => b.at - a.at).slice(0, most);
}
