// src/components/Flagship/model/notesModel.js
//
// THE PLAYER'S OWN WORDS about a stock: this week's calls and signing as they
// turned out, and the notes kept from the weeks before. After a call has
// settled it asks one question, what do we do next time, and the answer is the
// note the player reads the next time the two agents split the same way.

import { BOMBS, dayName, shortTime, signed as points } from '../words';
import { decisionOn, wentOn } from './checkModel';

const NAMES = { shadow: 'Shadow', coach: 'Coach' };
const bombsIn = (hi) => BOMBS.filter((b) => hi >= b.at - 1e-9).length;

const MADE = { bank: 'banked it', out: 'got out', raise: 'raised the price', run: 'let it run', keep: 'kept the plan', left: 'left it banked' };
/** How a call turned out, in two short sentences that start with who made it. */
function turnedOut(facts, { symbol, day, place, by, with: side, worth }) {
  const did = decisionOn(facts, day), who = { you: 'You', away: NAMES[side], both: 'They' }[by] || 'We', [start, end] = [facts.checkStep, facts.closeStep].map((step) => facts.stockDay(symbol, day, step, place)), now = bombsIn(end.hi);
  const better = worth > 0, lost = did === 'out' || start.points < 0;
  const then = worth === 0 ? 'It made no difference.'
    : did === 'bank' || did === 'left' ? (better ? 'Then it slipped.' : 'It kept climbing.')
      : lost ? (better === (did === 'out') ? 'It fell further.' : 'It came back.')
        : !better ? 'It slipped.' : now > bombsIn(start.hi) ? `It ${end.end?.why === 'bank' ? 'banked at the' : 'ran to a'} ${BOMBS[now - 1].name}.` : 'It held.';
  return `${by === 'plan' ? wentOn(did, symbol) : `${who} ${MADE[did]}`}. ${then}`;
}

/** The two answers to "What do we do next time?", each as the button and the note it leaves. */
function nextTime(facts, { symbol, day, place, reached, raiseTo, worth }) {
  const did = decisionOn(facts, day), better = worth > 0, after = `after ${shortTime(facts.checkOf(day))}`;
  const two = (again, why, other, whyNot) => [[again, why], [other, whyNot]].map(([button, reason]) => ({ button, note: `${worth === 0 ? 'It made no difference' : reason}. ${button}.` }));
  if (did === 'bank') return two('Bank it again', better ? `It slipped ${after}` : 'The points were safe', !reached ? 'Keep the plan next time' : raiseTo === null ? 'Let it run next time' : 'Raise it next time', better ? 'I was too careful' : 'It kept climbing');
  if (did === 'out') return two('Get out again', better ? `It fell further ${after}` : 'The loss stayed small', 'Keep the plan next time', better ? 'I was too careful' : 'It came back');
  const again = { raise: 'Raise it again', run: 'Let it run again' }[did] || 'Keep the plan again', losing = facts.stockDay(symbol, day, facts.checkStep, place).points < 0;
  return two(again, !better ? 'It was bad luck' : losing ? 'It came back' : 'It kept climbing', losing ? 'Get out next time' : 'Bank it next time', better ? 'I was lucky' : losing ? 'It fell further' : 'It slipped');
}

const keyOf = (symbol, day) => `${symbol}:${day}`;
/** Whose call it was, over the words about it. */
const LABELS = { away: 'You were away', order: 'Your standing order', both: 'They agreed', plan: 'They did not both answer' };

/** Everything on file about a stock, newest first. `call` marks the notes about a 2:00 PM call; `ask` are the answers still open. */
export function notesOn(facts, symbol) {
  const { state, signed } = facts, notes = [];
  for (const day of Object.keys(state.calls).map(Number).reverse()) {
    const call = facts.callWorth(day);
    if (call?.symbol !== symbol) continue;
    const key = keyOf(symbol, day), kept = state.notes[key], mine = call.by === 'you', label = kept ? 'Your note' : mine ? `Your call with ${NAMES[call.with]}` : LABELS[call.by];
    notes.push({ key, call: true, label: `${label}, ${dayName(facts, day)}`, text: kept || turnedOut(facts, call), worth: call.worth, ask: mine && !kept ? nextTime(facts, call) : null });
  }
  if (signed?.symbol === symbol) notes.push({ key: `${symbol}:signed`, label: 'Your signing', text: `You signed it and let ${signed.drop} go.`, worth: facts.made(symbol), ask: null });
  for (const { week, text, worth, did } of facts.notebook(symbol)) notes.push({ key: `${symbol}:${week}`, call: !did.includes('sign '), label: `Your note, ${week}`, text, worth, ask: null });
  return notes.map((n) => ({ ...n, symbol, worthText: n.worth === null ? '' : points(n.worth), way: Math.sign(n.worth ?? 0) }));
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
  return { ...note, label: `Your call on ${open.symbol}, ${dayName(facts, open.day)}`, text: 'What do we do next time?' };
}
