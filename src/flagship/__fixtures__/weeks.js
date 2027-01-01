// src/flagship/__fixtures__/weeks.js
//
// SOMEBODY WHO PLAYS THE SAMPLE WEEK, for the tests: the usual week of the
// mockup, and weeks in which every choice is a throw of the dice. Both go
// through the store's own moves, the way a screen does. And a fingerprint, to
// write down in one word what something looked like.

import { COACHES, HABITS_AT_ONCE, PUSHES, withHabit } from '../coaches.js';
import { PICKS } from '../draft.js';
import { onTheClock } from '../sample/facts.js';
import { DIRECTIONS } from '../sample/people.js';
import { SLATE } from '../sample/slate.js';

/** Numbers that look random and are the same on every run: 0 to 1. */
export const dice = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const pick = (list, random) => list[Math.floor(random() * list.length)];

/**
 * A short fingerprint of anything a screen shows: the same words, numbers and order give the same one, whatever
 * machine it runs on (the last digits of a fraction and the kind of space in a time differ between them).
 */
export function fingerprint(value) {
  const text = JSON.stringify(value, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(8)) : typeof v === 'string' ? v.replace(/\s/g, ' ').replace(/\d+\.\d{4,}/g, (n) => Number(n).toFixed(3)) : v));
  let h = 2166136261;
  for (let k = 0; k < text.length; k += 1) h = Math.imul(h ^ text.charCodeAt(k), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** The mockup's usual week: the agents' favorites, the call on GEV with Coach, NRG for HOOD on Wednesday, the call on NRG with Shadow. */
export const USUAL = Object.freeze({
  draft: (facts) => facts.draftBoard().shadow[0],
  monday: 'coach', friday: 'shadow',
  wednesday: (act) => { const answer = act.sign('NRG', 'HOOD', 'bold'); act.study('NRG'); return answer; },
});

/** Any loadout at all, with two habits that go together. */
export function anyLoadout(random) {
  const { id, habits: all } = pick(COACHES, random);
  let habits = [];
  while (habits.length < HABITS_AT_ONCE) { const more = pick(all, random).id; if (!habits.includes(more)) habits = withHabit({ coach: id, habits }, more); }
  return { coach: id, push: pick(PUSHES, random).id, habits, direction: pick(DIRECTIONS, random).id };
}

/** Everything a player can do between two looks at the week, some of it pointless. */
const MOVES = [
  (act, facts, random) => { const d = facts.openDay ?? 0, seven = facts.lineup(d); act.trade(pick(seven, random), pick(seven, random)); },
  (act, facts, random) => { const d = facts.openDay ?? 0, seven = facts.lineup(d); act.trade(seven[0], pick(seven, random)); },
  (act) => act.undoLineup(),
  (act, facts, random) => act.setStyle(pick(facts.roster(facts.day), random), pick(['safe', 'balanced', 'bold'], random)),
  (act, facts, random) => act.setStyle(pick(facts.free(), random).symbol, pick(['safe', 'balanced', 'bold'], random)),
  (act, facts, random) => act.setEveryStyle(pick(['safe', 'balanced', 'bold'], random)),
  (act, facts, random) => act.study(pick(SLATE, random).symbol),
  (act, facts, random) => act.writePlan(pick(facts.free(), random).symbol),
  (act, facts, random) => act.watch(pick(facts.free(), random).symbol),
  (act, facts, random) => act.carry(pick(facts.roster(facts.day), random)),
  (act, facts, random) => act.ask(pick(['up', 'safe', 'beat', 'fit', 'move'], random)),
  (act, facts, random) => { const { shadow, coach } = facts.answer(), symbol = random() < 0.5 ? shadow : coach; act.sign(symbol, pick(facts.makesRoom().choices, random), facts.styleFor(symbol)); },
  (act, facts, random) => act.sign(pick(SLATE, random).symbol, pick(SLATE, random).symbol, 'balanced'),
  (act) => act.passOnSigning(),
  (act, facts, random) => { const [id, values] = pick([['check', ['ask', 'keep', 'bank']], ['fell', ['support', 'leave']], ['away', ['shadow', 'coach']]], random); act.setOrder(id, pick(values, random)); },
  (act, facts, random) => act.setLoadout(anyLoadout(random), 'next'),
];

/**
 * A week played from the loadout to Friday's close.
 * @param {Object} o
 * @param {Object} o.game a store somebody subscribed to (../sample/sampleGame.js)
 * @param {() => number} o.random
 * @param {(ms: number) => void} o.wait lets the store's clocks run
 * @param {(facts: Object, when: string) => void} o.look called at every stop on the way
 */
export function playAtRandom({ game, random, wait, look }) {
  const { act } = game, facts = () => game.snapshot(), see = (when) => look(facts(), when);
  act.setLoadout(anyLoadout(random));
  see('loadout');
  act.enterDraft();
  see('draft');
  for (let n = 0; facts().state.picks.length < PICKS || facts().state.draft.running; n += 1) {
    if (n > 400) throw new Error('the draft does not end');
    const { picks, draft } = facts().state, luck = random();
    if (!draft.running && onTheClock(picks)) {
      if (luck < 0.05) act.leaveDraftToTeam();
      else if (luck < 0.15) wait(47_000); // nobody there: the clock runs out
      else if (luck < 0.3) act.writePlan(pick(facts().draftBoard().board, random));
      else act.draft(pick(facts().draftBoard().board.slice(0, 14), random));
    }
    wait(Math.floor(random() * 2600));
    see('draft');
  }
  act.toWeek();
  see('week');
  for (let n = 0; !facts().over; n += 1) {
    if (n > 400) throw new Error('the week does not end');
    for (let k = Math.floor(random() * 3); k > 0; k -= 1) pick(MOVES, random)(act, facts(), random);
    see('moved');
    const { phase } = facts();
    if (phase === 'check') { if (random() < 0.7) act.answer(pick(['shadow', 'coach', 'away'], random)); }
    else if (phase !== 'open' && random() < 0.6) act.play();
    wait(Math.floor(random() * 2400));
    see(facts().phase);
  }
}
