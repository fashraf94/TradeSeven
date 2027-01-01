// src/flagship/sample/people.js
//
// THE SAMPLE WEEK'S PEOPLE: the four teams of the player's group, the player's
// directions, and what is left of last week. All made up.

/** The four seats of the group, in draft order. `wants` is the order a rival's own team drafts in. */
export const TEAMS = Object.freeze([
  { name: 'Dip Society', manager: 'Maya', coach: 'contrarian', wants: ['TSLA', 'UNH', 'INTC', 'NKE', 'BA', 'SBUX', 'PYPL', 'OXY', 'AMD', 'DECK', 'NOW'] },
  { name: 'Late Tape', manager: 'Dev', coach: 'diversifier', wants: ['NVDA', 'LLY', 'JPM', 'AMZN', 'NFLX', 'CAT', 'XOM', 'CRWD', 'PLTR', 'SHOP', 'NOW', 'DECK'] },
  { name: 'Gap & Go', manager: 'You', coach: null, wants: [] },
  { name: 'Steady Hands', manager: 'House team', coach: 'guardian', wants: ['COST', 'WMT', 'JNJ', 'MCD', 'V', 'KO', 'ISRG', 'NOW', 'JPM', 'XOM', 'LLY'] },
]);

/** The group they play in, and which of its three weeks this is. */
export const GROUP = Object.freeze({ name: 'Harbor Group', week: 2 });

export const YOU = 2;
export const RIVAL = 0;
export const HOUSE = 3;

/** The player's directions from Ideas: a sentence in the player's words, and how much it has done so far. */
export const DIRECTIONS = Object.freeze([
  { id: 'power', name: 'Data center power', words: 'Data centers need more power than the grid can give them.', plans: 2, used: 'Week 1: +143' },
  { id: 'shop', name: 'Shoppers', words: 'People still spend on trips and small treats.', plans: 1, used: 'Not used yet' },
  { id: 'steady', name: 'Steady', words: 'When the market gets jumpy, money hides in calm companies.', plans: 1, used: 'Not used yet' },
]);

export const directionOf = (id) => DIRECTIONS.find((d) => d.id === id);

/** The stocks the player already follows in Ideas, on a longer clock than a week. */
export const IN_IDEAS = Object.freeze(['GEV', 'VST', 'RCL', 'COST']);

/** What the player starts the week with. */
export const LOADOUT = Object.freeze({ coach: 'momentum_chaser', push: 'standard', habits: ['TF-04', 'TF-02'], direction: 'power' });

/**
 * Last week's three splits, each kept as the player's own note on that stock's page.
 * `right` is who had it right, `worth` what siding with that call was worth.
 */
export const LAST_WEEK = Object.freeze({
  GEV: { week: 'week 1', day: 'Mon', text: 'I banked it at 2:00 PM. It kept climbing.', did: 'You sided with Shadow: bank GEV', right: 'Coach', worth: -31 },
  RCL: { week: 'week 1', day: 'Wed', text: 'Coach wanted to wait. I signed it.', did: 'You sided with Shadow: sign RCL', right: 'Shadow', worth: 37 },
  VST: { week: 'week 1', day: 'Fri', text: 'I kept the plan past 2:00 PM. It held.', did: "You sided with Coach: keep VST's plan", right: 'Coach', worth: 24 },
});
