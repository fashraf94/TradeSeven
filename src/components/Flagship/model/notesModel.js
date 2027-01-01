// src/components/Flagship/model/notesModel.js
//
// THE PLAYER'S OWN WORDS about a stock: this week's calls and signing as they
// turned out, and the notes kept from the weeks before. After a call has
// settled it asks one question, what do we do next time, and the answer is the
// note the player reads the next time the two agents split the same way.

import { BOMBS, DAYS, signed as points } from '../words';

const NAMES = { shadow: 'Shadow', coach: 'Coach' };
const bombsIn = (hi) => BOMBS.filter((b) => hi >= b.at - 1e-9).length;

/** How a call turned out, in one sentence that starts with who made it. */
function turnedOut(facts, { symbol, day, place, how, by, with: side, worth }) {
  const who = by === 'you' ? 'You' : by === 'away' ? NAMES[side] : 'We';
  if (how === 'bank') return `${who} banked it. ${worth >= 0 ? 'Then it slipped.' : 'It kept climbing.'}`;
  const start = facts.stockDay(symbol, day, facts.checkStep, place), end = facts.stockDay(symbol, day, facts.closeStep, place), now = bombsIn(end.hi), did = how === 'raise' ? 'raised the price' : 'kept the plan';
  if (worth < 0) return `${who} ${did}. It slipped.`;
  return `${who} ${did}. ${now > bombsIn(start.hi) ? `It ${end.end?.why === 'bank' ? 'banked at the' : 'ran to a'} ${BOMBS[now - 1].name}.` : 'It held.'}`;
}

/** The two answers to "What do we do next time?", each as the button and the note it leaves. */
function nextTime({ how, worth }) {
  const won = worth >= 0;
  if (how === 'bank') return [{ button: 'Bank it again', note: `${won ? 'It slipped after 2:00' : 'The points were safe'}. Bank it again.` }, { button: 'Keep the plan next time', note: `${won ? 'I was too careful' : 'It kept climbing'}. Keep the plan next time.` }];
  const again = how === 'raise' ? 'Raise it again' : 'Keep the plan again';
  return [{ button: again, note: `${won ? 'It kept climbing' : 'It was bad luck'}. ${again}.` }, { button: 'Bank it next time', note: `${won ? 'I was lucky' : 'It slipped'}. Bank it next time.` }];
}

const keyOf = (symbol, day) => `${symbol}:${day}`;

/** Everything on file about a stock, newest first. `call` marks the notes about a 2:00 PM call; `ask` are the answers still open. */
export function notesOn(facts, symbol) {
  const { state, signed } = facts, notes = [];
  for (const day of Object.keys(state.calls).map(Number).reverse()) {
    const call = facts.callWorth(day);
    if (call?.symbol !== symbol) continue;
    const key = keyOf(symbol, day), kept = state.notes[key], mine = call.by === 'you';
    const label = kept ? 'Your note' : mine ? `Your call with ${NAMES[call.with]}` : call.by === 'away' ? 'You were away' : 'Your standing order';
    notes.push({ key, call: true, label: `${label}, ${DAYS[day]}`, text: kept || turnedOut(facts, call), worth: call.worth, ask: mine && !kept ? nextTime(call) : null });
  }
  if (signed?.symbol === symbol) notes.push({ key: `${symbol}:signed`, label: 'Your signing', text: `You signed it and let ${signed.drop} go.`, worth: facts.made(symbol), ask: null });
  for (const { week, text, worth, did } of facts.notebook(symbol)) notes.push({ key: `${symbol}:${week}`, call: !did.includes('sign '), label: `Your note, ${week}`, text, worth, ask: null });
  return notes.map((n) => ({ ...n, symbol, worthText: n.worth === null ? '' : points(n.worth), way: n.worth === null ? 0 : n.worth >= 0 ? 1 : -1 }));
}

/** The note to show beside the two opinions. While they split it is the last time the player faced the same choice, on this stock or on another one. */
export function noteBeside(facts, symbol, split = false) {
  const own = notesOn(facts, symbol), same = split ? own.find((n) => n.call) : own[0];
  if (same || !split) return same || null;
  const days = Object.keys(facts.state.calls).map(Number).reverse(), last = days.map((day) => facts.callWorth(day)).find((c) => c?.by === 'you' && c.symbol !== symbol);
  const note = last && notesOn(facts, last.symbol).find((n) => n.key === keyOf(last.symbol, last.day));
  return note ? { ...note, ask: null, label: note.label.replace(/^Your (note|call)( with \w+)?, /, (_, word) => `Your ${word} on ${last.symbol}, `) } : own[0] || null;
}

/** The newest call of the player's own that still waits for an answer to "What do we do next time?". */
export function openNote(facts) {
  const calls = Object.keys(facts.state.calls).map((day) => facts.callWorth(Number(day))).reverse(), open = calls.find((c) => c?.by === 'you' && !facts.state.notes[keyOf(c.symbol, c.day)]);
  if (!open) return null;
  const note = notesOn(facts, open.symbol).find((n) => n.key === keyOf(open.symbol, open.day));
  return { ...note, label: `Your call on ${open.symbol}, ${DAYS[open.day]}`, text: 'What do we do next time?' };
}
