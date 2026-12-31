// src/components/Flagship/model/lineupModel.js
//
// THE LINEUP: the seven places of a day. Until the bell the player can trade
// any two; after it the tab shows how the day goes, and tomorrow's lineup.

import { STARS } from '../../../flagship/rules.js';
import { DAYS, SETUPS, SHORT, marketTime, placeName, placeTimes, signed } from '../words';
import { faceOf } from './faceModel';
import { planPicture } from './planModel';
import { tappedNow } from '../uiState';

const bigCard = (place) => place < 4;

/** The day the Lineup tab shows: today, or the next one once today's places are locked. */
export function lineupDay(facts, ui) {
  const { day, started, openDay } = facts, next = started && openDay !== null && ui.tomorrowOf === day;
  return { shown: next ? openDay : day, next, canTrade: !started || next };
}

export function lineupModel(facts, ui) {
  const { day, started, over, openDay, studied, study } = facts, { shown, next, canTrade } = lineupDay(facts, ui);
  const seven = facts.lineup(shown), planned = facts.planned(shown), changed = !!facts.state.lineups[shown] && canTrade;
  const tapped = tappedNow(ui, facts), lifted = tapped?.how === 'lift' ? tapped.symbol : null, live = shown === day && started;
  /** Whose Star it is: each agent names one, and the player can put another in its place. */
  const starOf = (symbol, place) => (place >= STARS ? null : symbol === planned[0] ? 'shadow' : symbol === planned[1] ? 'coach' : 'you');

  const cards = seven.map((symbol, place) => {
    const { setup } = facts.stock(symbol), face = live ? faceOf(facts, { symbol, place }) : null, style = facts.styleAt(symbol, shown, live ? facts.step : 0);
    const words = SETUPS[setup][bigCard(place) ? 'line' : 'short'];
    const note = face ? `${signed(face.points)}${bigCard(place) ? ' points' : ''}, ${face.end ? face.word.toLowerCase() : face.word}`
      : studied(symbol, shown) ? words : study[symbol] != null ? 'Being studied' : 'Not studied';
    return {
      symbol, place, role: placeName(place), times: placeTimes(place), note, star: starOf(symbol, place),
      plan: planPicture(facts, { symbol, style, place, day: shown, live: face && { x: face.x, hi: face.hi }, raiseTo: raisedTo(facts, symbol, shown, live) }),
      tapped: tapped?.symbol === symbol, lifted: lifted === symbol, target: !!lifted && lifted !== symbol,
    };
  });

  const [one, two] = planned, isStar = (symbol) => seven.indexOf(symbol) < STARS, moved = 'You moved my Star. I follow your lineup.';
  return {
    cards, canTrade, changed, lifted, title: `${DAYS[shown]}'s lineup`,
    line: over ? 'The week is over.' : !canTrade ? 'The places are locked. The plans are not.' : lifted ? `Now pick who trades places with ${lifted}.` : changed ? 'You changed it. It is saved.' : 'Each agent names one Star. Pick two to trade places.',
    lock: canTrade ? `Locks ${marketTime(facts.bellOf(shown))}` : 'Locked',
    days: started && openDay !== null ? [{ id: 'today', label: SHORT[day] }, { id: 'next', label: SHORT[openDay] }] : null, dayOn: next ? 'next' : 'today',
    says: {
      shadow: { verdict: `${one} is my Star`, line: isStar(one) ? `${facts.stock(one).fact} ${facts.studyLine(one, shown)}` : moved },
      coach: { verdict: `${two} is my Star`, line: isStar(two) ? facts.coachLine(two, shown) : moved },
    },
  };
}

/** The bomb a raised plan aims at now; undefined when its style's own price stands. */
export function raisedTo(facts, symbol, day, live) {
  const call = facts.state.calls[day];
  if (!live || call?.symbol !== symbol || call.how !== 'raise') return undefined;
  const { bank } = facts.aimsOf(symbol, day, facts.step);
  return bank === call.raiseTo ? bank : undefined;
}
