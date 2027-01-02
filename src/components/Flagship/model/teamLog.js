// src/components/Flagship/model/teamLog.js
//
// WHAT THE TEAM DID, newest first: every change to the week with the moment it
// happened and who made it. The two agents work every morning at 8:00 ET and
// let the plans run; the player is in it whenever something was their word.

import { STARS } from '../../../flagship/rules.js';
import { dayAndTime, dayName, listOf, money, signed as points } from '../words';
import { DID, decisionOn, wentOn } from './checkModel';
import { endedAs } from './planModel';

const MINUTE = 60_000;
/** The morning's work before a 9:30 bell: the lineup at 8:00, who goes to Support at 8:01, who joined at 8:05. */
const BEFORE_BELL = Object.freeze({ lineup: 90, fell: 89, joined: 85 });
/** The places below the Cores. */
const SUPPORT = 4;

/** Whose decision it was, after the words about it. */
const BY = Object.freeze({ you: 'your call', away: 'you were away', order: 'called ahead', both: 'both agreed', plan: 'they did not both answer' });
/** Who had a hand in it: a decision the player made, or had ordered, is theirs too. */
const byWhom = ({ by, with: side }) => (by === 'both' ? ['shadow', 'coach'] : by === 'plan' ? [] : [side, by !== 'away' && 'you']);

const capital = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
/** Is a plan that just ended as bold as it was because the player said so? A stock that joined came with its plan. */
const wasYours = (facts, symbol, d, style) => style !== facts.cameAs(symbol, d);

/** @param {number} [most] how many of them */
export function teamLog(facts, most = 4) {
  const { day, step, closeStep, state, signed } = facts, done = [], add = (d, at, text, ...who) => done.push({ key: `${d}:${text}`, at, when: dayAndTime(at), text, shadow: who.includes('shadow'), coach: who.includes('coach'), you: who.includes('you') });

  // a lineup the player made, at the moment they made it: for the same day, or ahead for the next one
  for (const d of Object.keys(state.lineups).map(Number)) {
    const at = state.setAt[d], ahead = at < facts.bellOf(d) - BEFORE_BELL.lineup * MINUTE;
    add(d, at, ahead ? `You set ${dayName(facts, d)}'s lineup` : 'You changed the lineup', 'you');
  }
  // a price the player asked to hear about, at the close that came beyond it
  for (const symbol of Object.keys(state.watching).filter((s) => state.watching[s])) {
    const came = facts.cameTo(symbol);
    if (came) add(came.day, came.at, `${symbol} closed ${came.above ? 'above' : 'below'} ${money(came.price)}, the price we waited for`, 'coach', 'you');
  }
  for (let d = 0; d <= day; d += 1) {
    const seven = facts.lineup(d), own = !!state.lineups[d], bell = facts.bellOf(d), morning = (what, ...rest) => add(d, bell - BEFORE_BELL[what] * MINUTE, ...rest);
    if (!own) morning('lineup', `${listOf(seven.slice(0, STARS))} are your Stars`, 'shadow', 'coach');
    // the player's own order for a hard fall; a stock that stays a Star does because nobody else is studied. A lineup set ahead had only those to move that did not stand
    // that low yet. One that the player made on the morning itself came after the team's, where the order had been followed already
    const ahead = own && state.setAt[d] < bell - BEFORE_BELL.lineup * MINUTE, stood = own && !ahead ? facts.planned(d) : seven, fell = ahead ? state.lowered[d] || [] : facts.fellOn(d);
    const low = fell.filter((s) => stood.indexOf(s) >= SUPPORT), stays = fell.filter((s) => stood.indexOf(s) >= 0 && stood.indexOf(s) < STARS);
    if (low.length) morning('fell', `${listOf(low)} fell hard, so ${low.length > 1 ? 'they' : 'it'} went to Support`, 'coach', 'you');
    if (stays.length) morning('fell', `${listOf(stays)} fell hard. Nobody else is studied, so ${stays.length > 1 ? 'they stay Stars' : 'it stays a Star'}`, 'coach');
    if (signed?.from === d) add(d, Math.max(signed.at, bell - BEFORE_BELL.joined * MINUTE), `${signed.symbol} joined, ${signed.drop} left`, 'shadow', (facts.coachMood(signed.symbol, d) > 0 || facts.cameTo(signed.symbol)) && 'coach', 'you');

    const now = d === day ? step : closeStep, call = state.calls[d];
    // before the plans: one that ended in the half hour up to the check did so before anybody decided, and of one moment the last word is the newest
    const did = decisionOn(facts, d);
    if (did) add(d, call.at, `${call.by === 'plan' ? wentOn(did, call.symbol) : capital(DID[did](call.symbol))}, ${BY[call.by]}`, ...byWhom(call));
    seven.forEach((symbol, place) => {
      const played = facts.stockDay(symbol, d, now, place), { end } = played;
      // the line about the decision says it already: also when the price came first, before the answer did
      if (!end || (symbol === call?.symbol && (did === 'bank' || did === 'out') && end.at >= facts.checkOf(d))) return;
      const how = end.why === 'watch' ? `left when ${end.by} turned:` : endedAs(played) === 'bank' ? 'reached its price: banked' : 'fell to its exit:';
      add(d, end.seen, `${symbol} ${how} ${points(played.points)}`, 'coach', wasYours(facts, symbol, d, played.style) && 'you');
    });
  }
  return done.sort((a, b) => b.at - a.at).slice(0, most);
}
