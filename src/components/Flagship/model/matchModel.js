// src/components/Flagship/model/matchModel.js
//
// THE MATCH: both teams' seven, place against place, and the week by day.

import { placeName, placeTimes, score, shortDay } from '../words';
import { faceOf } from './faceModel';

export function matchModel(facts) {
  const mine = facts.lineup(facts.day), theirs = facts.rivalLineup(facts.day);
  return {
    days: facts.days.map((d, k) => ({ name: shortDay(facts, k), today: k === facts.day, mine: d ? score(d.mine) : '\u00b7', theirs: d ? score(d.theirs) : '\u00b7' })),
    rows: mine.map((symbol, place) => ({
      place, name: placeName(place), times: placeTimes(place),
      mine: faceOf(facts, { symbol, place }), theirs: faceOf(facts, { symbol: theirs[place], place, mine: false }),
    })),
  };
}
