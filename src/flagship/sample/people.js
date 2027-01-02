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

/** The group they play in, which of its three weeks this is, when it drafts, and how its first week ended (by seat). */
export const GROUP = Object.freeze({
  name: 'Harbor Group', short: 'Harbor', week: 2, draft: { time: '7:00 PM', day: 'tonight' },
  played: [{ a: 0, b: 1, aPoints: 598, bPoints: 540 }, { a: 2, b: 3, aPoints: 634, bPoints: 521 }],
});

/** The cup after it, and the three other groups it brings together with their first week (by place in `teams`). */
export const CUP_NAME = 'Winter Cup';
const firstWeek = ([a, b], [c, d]) => [{ a: 0, b: 1, aPoints: a, bPoints: b }, { a: 2, b: 3, aPoints: c, bPoints: d }];
export const OTHER_GROUPS = Object.freeze([
  { short: 'Canyon', teams: ['Night Shift', 'Open Range', 'Bid & Ask', 'Thin Volume'], played: firstWeek([688, 602], [641, 547]) },
  { short: 'Summit', teams: ['Higher Lows', 'Fair Value', 'Cash Drag', 'Loose Change'], played: firstWeek([671, 590], [615, 533]) },
  { short: 'Prairie', teams: ['Odd Lot', 'Round Lot', 'Slow Money', 'Second Wind'], played: firstWeek([659, 611], [624, 498]) },
]);

export const YOU = 2;
export const RIVAL = 0;
export const HOUSE = 3;

/** The two seats ahead of the player have picked already: the draft opens on the player's turn. */
export const FIRST_PICKS = Object.freeze(['TSLA', 'NVDA']);

/** The player's directions from Ideas: a sentence in the player's words, and how many of their plans it guides there. */
export const DIRECTIONS = Object.freeze([
  { id: 'power', name: 'Data center power', words: 'Data centers need more power than the grid can give them.', plans: 2 },
  { id: 'shop', name: 'Shoppers', words: 'People still spend on trips and small treats.', plans: 1 },
  { id: 'steady', name: 'Steady', words: 'When the market gets jumpy, money hides in calm companies.', plans: 1 },
]);

export const directionOf = (id) => DIRECTIONS.find((d) => d.id === id);

/** A direction Shadow is still reading up on. It cannot be equipped yet. */
export const NEXT_DIRECTION = Object.freeze({ name: 'Weight loss shots', ready: 'Thursday' });

/** The stocks the player already follows in Ideas, on a longer clock than a week. */
export const IN_IDEAS = Object.freeze(['GEV', 'VST', 'RCL', 'COST']);

/** What the player starts the week with. */
export const LOADOUT = Object.freeze({ coach: 'momentum_chaser', push: 'standard', habits: ['TF-04', 'TF-02'], direction: 'power' });

/**
 * Last week's three splits, each kept as the player's own note on that stock's page.
 * `right` is who had it right, `worth` what siding with that call was worth.
 */
export const LAST_WEEK = Object.freeze({
  GEV: { week: 'week 1', day: 'Mon', text: 'I banked it at 2:00 PM. It kept climbing.', did: 'You sided with Shadow: bank GEV', right: 'coach', worth: -31 },
  RCL: { week: 'week 1', day: 'Wed', text: 'Coach wanted to wait. I signed it.', did: 'You sided with Shadow: sign RCL', right: 'shadow', worth: 37 },
  VST: { week: 'week 1', day: 'Fri', text: 'I kept the plan past 2:00 PM. It held.', did: "You sided with Coach: keep VST's plan", right: 'coach', worth: 24 },
});
