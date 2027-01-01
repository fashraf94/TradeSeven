// src/components/Flagship/model/draftTalkModel.js
//
// WHAT THE HUDDLE BESIDE THE DRAFT IS ABOUT: the stock the player looks at,
// else whose turn it is and what the two agents want, and in the end the team
// that came out of it. Its scene is the one of huddleModel.js.

import { DRAFT } from '../../../flagship/rules.js';
import { chartWords, nameOf } from '../words';
import { afterIt, headOf, nextPick, starPlan, turnOf, whoTook } from './draftModel';
import { usualMove } from './huddleModel';
import { starsSay } from './lineupModel';
import { noteBeside } from './notesModel';
import { pageModel } from './pageModel';
import { voicesOf } from './voicesModel';

const usual = (facts, symbol) => usualMove(facts, symbol).text;
/** The ring with a word or a stock in it, and a few words under that. */
const ring = (symbol, text, tint, more) => ({ symbol, move: { text, way: 0 }, fill: 1, tint, side: null, byYou: false, calls: false, ...more });

/** The stock whose page is open, or whose row the player clicked. */
function lookedAt(facts, ui, turn) {
  const symbol = ui.page?.symbol ?? ui.row;
  if (!symbol) return null;
  const { side, has, actions } = pageModel(facts, symbol, ui), shown = has && !ui.page, chart = chartWords(facts, symbol);
  return {
    about: 'stock', symbol, title: nameOf(facts.stock(symbol)) || symbol, line: side === 'gone' ? `${whoTook(facts, symbol)} took it.` : chart && `${chart}.`, ink: 'ink', scene: ring(symbol, usual(facts, symbol), 'you'), moods: {},
    ...voicesOf(facts, { symbol, side }), plan: shown ? starPlan(facts, symbol) : null, note: noteBeside(facts, symbol), after: side === 'gone' ? '' : afterIt(facts, turn, symbol),
    see: shown ? 'See the plan' : null, actions: actions.map((a) => (a.id === 'draft' ? { ...a, text: `Draft ${symbol}` } : a)),
  };
}

/** @returns {Object} `about` is 'stock', 'wants' or 'team', with the headline, the scene and how the two agents feel about it */
export function draftTalk(facts, ui) {
  const turn = turnOf(facts), { full, mine, ours, pick, seat, seconds } = turn, { talk } = facts.state.draft, both = (mood) => ({ shadow: mood, coach: mood });
  if (full) return { about: 'team', ...headOf(facts, turn), scene: ring('7 of 7', '', 'teal'), moods: both('celebrating'), ...starsSay(facts, 0) };
  const look = lookedAt(facts, ui, turn);
  if (look) return look;
  const head = { about: 'wants', ...headOf(facts, turn) }, away = { away: true };
  if (mine) return { ...head, scene: ring(String(seconds), 'seconds', 'you', { fill: (seconds * 1000) / DRAFT.pickMs, seconds, turn: true }), moods: {} };
  if (talk?.said === 'who') {
    const { symbol, by } = talk, mood = (who) => (by === who || by === 'both' ? 'confident' : 'waiting');
    return { ...head, scene: ring(symbol, usual(facts, symbol), by, { ...away, side: by }), moods: { shadow: mood('shadow'), coach: mood('coach') } };
  }
  return { ...head, scene: ours ? ring('?', '', 'teal', away) : ring(String(nextPick(facts, pick).away), 'to go', seat === facts.seats.rival ? 'rival' : 'pewter', away), moods: talk ? both('researching') : {} };
}
