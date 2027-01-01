// src/components/Flagship/model/lineupModel.js
//
// THE LINEUP: the seven places of a day. Until the bell the player can trade
// any two; after it the tab shows how the day goes, and tomorrow's lineup.

import { STARS } from '../../../flagship/rules.js';
import { SETUPS, dayName, inPoints, marketTime, placeName, placeTimes, shortDay, signed } from '../words';
import { faceOf } from './faceModel';
import { ownPlan } from './planModel';
import { tappedNow } from '../uiState';

const bigCard = (place) => place < 4;

/** The day the Lineup tab shows: today, or the next one once today's places are locked. */
export function lineupDay(facts, ui) {
  const { day, started, openDay } = facts, next = started && openDay !== null && ui.tomorrowOf === day;
  return { shown: next ? openDay : day, next, canTrade: !started || next };
}

/** Why each agent's Star is its Star. A coach can name one that is not its kind: a Star needs homework. The player can put another stock in its place. */
export function starsSay(facts, day) {
  const seven = facts.lineup(day), [one, two] = facts.planned(day), isStar = (symbol) => seven.indexOf(symbol) < STARS, moved = 'You moved my Star. I follow your lineup.';
  return {
    shadow: { verdict: `${one} is my Star`, line: isStar(one) ? `${facts.stock(one).fact} ${facts.studyLine(one, day)}` : moved },
    coach: { verdict: `${two} is my Star`, line: !isStar(two) ? moved : facts.coachMood(two, day) > 0 ? facts.coachLine(two, day) : 'The closest to my kind that we have studied.' },
  };
}

/** What a card says about its stock: how its day goes, and before that what its chart looks like, or that a Star's place is not open to it. */
function noteOf(facts, { symbol, place, face, shown }) {
  const big = bigCard(place);
  if (face?.state === 'waiting') return 'No price yet';
  if (face) return `${big ? inPoints(face.points) : signed(face.points)}, ${face.end ? face.word.toLowerCase() : face.word}`;
  return facts.studied(symbol, shown) ? SETUPS[facts.stock(symbol).setup][big ? 'line' : 'short'] : facts.study[symbol] != null ? 'Being studied' : 'Not studied';
}

export function lineupModel(facts, ui) {
  const { day, started, over, openDay } = facts, { shown, next, canTrade } = lineupDay(facts, ui);
  const seven = facts.lineup(shown), planned = facts.planned(shown), changed = !!facts.state.lineups[shown] && canTrade;
  const tapped = tappedNow(ui, facts), lifted = tapped?.how === 'lift' ? tapped.symbol : null, live = shown === day && started;
  /** Whose Star it is: each agent names one, and the player can put another in its place. */
  const starOf = (symbol, place) => (place >= STARS ? null : symbol === planned[0] ? 'shadow' : symbol === planned[1] ? 'coach' : 'you');

  const cards = seven.map((symbol, place) => {
    const face = live ? faceOf(facts, { symbol, place }) : null;
    return {
      symbol, place, role: placeName(place), times: placeTimes(place), note: noteOf(facts, { symbol, place, face, shown }), star: starOf(symbol, place),
      plan: ownPlan(facts, { symbol, place, day: shown, live: face?.played }),
      tapped: tapped?.symbol === symbol, lifted: lifted === symbol, target: !!lifted && lifted !== symbol,
    };
  });

  return {
    cards, canTrade, changed, lifted, title: `${dayName(facts, shown)}'s lineup`,
    line: over ? 'The week is over.' : !canTrade ? (facts.step >= facts.closeStep ? `${dayName(facts, day)} is over.` : 'The places are locked. The plans are not.')
      : lifted ? `Now pick who trades places with ${lifted}.` : changed ? 'You changed it. It counts from the bell.' : 'Each agent names one Star. Pick two to trade places.',
    lock: canTrade ? `Locks ${marketTime(facts.bellOf(shown))}` : 'Locked',
    days: started && openDay !== null ? [{ id: 'today', label: shortDay(facts, day) }, { id: 'next', label: shortDay(facts, openDay) }] : null, dayOn: next ? 'next' : 'today',
    says: starsSay(facts, shown),
  };
}
