// src/flagship/coaches.js
//
// THE SIX COACHES, IN THE GAME'S OWN WORDS: what each drafts, what it does at
// the 2:00 PM check, what its push changes and the habits a player can give it.
//
// Keyed by the app's archetype code ids. The names, the push labels and the
// habit names are the app's own; they are written out here because the tables
// that hold them take no new importers (the archetype spec's §2.3), and coaches.test.js
// fails the day one of them drifts. The short lines are the game's.

/** How hard a coach pushes, in the app's own order (rules.js STYLE_BY_PUSH turns it into a plan's style). */
export const PUSHES = Object.freeze([
  Object.freeze({ id: 'measured', name: 'Measured' }),
  Object.freeze({ id: 'standard', name: 'Standard' }),
  Object.freeze({ id: 'aggressive', name: 'Aggressive' }),
]);

/** A coach carries two habits at a time. */
export const HABITS_AT_ONCE = 2;

const habit = (id, name, line) => Object.freeze({ id, name, line });
/** `opposites` are two of a coach's habits that the app never lets run together. `patterns` are the ones it looks for first when it writes a plan (patterns.js); the first of three coaches' lists is the one the app's own coach waits for in Ideas. */
const coach = ({ opposites = null, ...o }) => Object.freeze({ ...o, opposites: Object.freeze(opposites || []), patterns: Object.freeze(o.patterns), push: Object.freeze(o.push), habits: Object.freeze(o.habits), starts: Object.freeze(o.habits.slice(0, HABITS_AT_ONCE).map((h) => h.id)) });

export const COACHES = Object.freeze([
  coach({
    id: 'momentum_chaser', name: 'Trend Follower', line: 'Goes where the momentum is.', drafts: 'Stocks already climbing', atTwo: 'Lets the plan run until the last day',
    patterns: ['pullback', 'newHigh', 'climb'],
    push: { measured: 'Lets the trend prove itself first.', standard: 'Buys strength once the trend is clear.', aggressive: 'Reaches for younger moves and moves on sooner.' },
    habits: [
      habit('TF-04', 'Let Winners Run', 'Gives a winner more room.'), habit('TF-02', 'Confirm First', 'Waits for stronger proof.'),
      habit('TF-01', 'Fresh Breakouts', 'Early moves over late ones.'), habit('TF-03', 'Strongest Sectors', 'Sticks to the leading group.'),
    ],
  }),
  coach({
    id: 'contrarian', name: 'Contrarian', line: "Buys what everyone's giving up on.", drafts: 'Stocks the crowd has dropped', atTwo: 'Banks into strength',
    patterns: ['dip', 'bounce'],
    push: { measured: 'Waits for the turn to show.', standard: 'Buys when the selling slows.', aggressive: 'Steps in earlier and harder.' },
    habits: [
      habit('CN-05', 'Sell Into Strength', 'Takes the bounce when it comes.'), habit('CN-02', 'Confirmed Turn', 'Waits until it turns.'),
      habit('CN-04', 'Most Hated', 'Goes for the deepest drops.'), habit('CN-06', 'Fundamental Backing', 'Only fallen good businesses.'),
    ],
  }),
  coach({
    id: 'diversifier', name: 'Diversifier', line: 'No single bet can sink you.', drafts: 'One from every group', atTwo: 'Banks to keep things even',
    patterns: ['reclaim', 'threeUp'],
    push: { measured: 'Lets the spread sit.', standard: 'Keeps every group in balance.', aggressive: 'Rebalances more often.' },
    habits: [
      habit('DV-02', 'More Sectors', 'Wants more groups covered.'), habit('DV-07', 'Fill The Gaps', 'Drafts what the team lacks.'),
      habit('DV-04', 'Equal Weight', 'Spreads the roles evenly.'), habit('DV-05', 'Slight Tilt', 'Lets one winner run a little.'),
    ],
  }),
  coach({
    id: 'degen', name: 'Speculator', line: 'Chases the biggest moves.', drafts: 'The widest daily swings', atTwo: 'Lets almost anything run until the last day',
    patterns: ['newHigh', 'knock', 'bounce'],
    push: { measured: 'Fast and bold, with one eye on the exit.', standard: 'Goes where the swings are widest.', aggressive: 'Reaches for the wildest names on the board.' },
    opposites: ['SP-04', 'SP-05'],
    habits: [
      habit('SP-04', 'High Conviction', 'Fewer, bigger bets.'), habit('SP-07', 'Stronger Trigger', 'Needs a real spark first.'),
      habit('SP-02', 'Tamer Volatility', 'Skips the very wildest.'), habit('SP-05', 'Wider Net', 'Spreads the chaos.'),
    ],
  }),
  coach({
    id: 'analyst', name: 'Fundamental Investor', line: 'Lets the fundamentals do the work.', drafts: 'The strongest businesses', atTwo: 'Holds what it believes in until the last day',
    patterns: ['pullback', 'reclaim'],
    push: { measured: 'Waits for a better price.', standard: 'Buys good businesses and holds.', aggressive: 'Acts on its conviction sooner.' },
    opposites: ['FI-03', 'FI-04'],
    habits: [
      habit('FI-01', 'Higher Quality', 'Raises the bar.'), habit('FI-03', 'Patient Hold', 'Gives a slow one more time.'),
      habit('FI-02', 'Cleaner Setup', 'Wants the chart to agree.'), habit('FI-04', 'Cut Dead Money', 'Moves on from stalled names.'),
    ],
  }),
  coach({
    id: 'guardian', name: 'Capital Preserver', line: 'Protects the downside first.', drafts: 'The calmest stocks', atTwo: 'Banks early',
    patterns: ['threeUp', 'climb'],
    push: { measured: 'Only the calmest names.', standard: 'Calm first, points second.', aggressive: 'A little more reach, still careful.' },
    opposites: ['CP-05', 'CP-04'],
    habits: [
      habit('CP-02', 'Calmer Names', 'Lowers the swing limit.'), habit('CP-01', 'Higher Quality', 'Raises the bar.'),
      habit('CP-05', 'Tighter Leash', 'Gets out a touch sooner.'), habit('CP-04', 'Breathing Room', 'More patience on good names.'),
    ],
  }),
]);

export const coachOf = (id) => COACHES.find((c) => c.id === id) || null;

/** A coach's habits after the player picks one: on or off. A new one takes the place of its opposite, else of the one picked longest ago. */
export function withHabit({ coach: id, habits }, pick) {
  if (habits.includes(pick)) return habits.filter((h) => h !== pick);
  const { opposites } = coachOf(id), other = opposites.includes(pick) ? habits.find((h) => opposites.includes(h)) : null;
  return other ? habits.map((h) => (h === other ? pick : h)) : [...habits.slice(1 - HABITS_AT_ONCE), pick];
}
