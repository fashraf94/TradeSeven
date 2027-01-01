// src/components/Flagship/model/spokenModel.js
//
// WHAT A SCREEN READER SAYS BY ITSELF while the week is on the screen: that a
// day began or ended, that the two need the player, and what came up after a
// tap or a question. The numbers of a day that runs change every half hour, and
// nobody wants to hear all of those.

import { nameOf } from '../words';
import { aboutWhom } from './aboutModel';
import { freeModel } from './freeModel';
import { huddleModel, momentOf } from './huddleModel';
import { lineupModel } from './lineupModel';
import { sheetModel } from './sheetModel';

const headline = ({ title, line }) => `${title}. ${line}`;
const both = ({ shadow, coach }) => `Shadow: ${shadow.verdict}. ${shadow.line} Coach: ${coach.verdict}. ${coach.line}`;
const WRITING = 'They are writing a plan.';

/** A stock's own page has the keyboard and says its name, so there is only something new to say. */
function onPage(facts, { page: { symbol } }) {
  const tie = facts.phase === 'check' ? facts.check(facts.day) : null, writing = !!facts.state.writing[symbol];
  return { key: `page ${symbol} ${tie ? 'tie' : writing}`, say: () => (tie ? `They split on ${tie.symbol}. You decide.` : writing ? WRITING : '') };
}

/** The lineup after a tap: the stock that is picked up, or that the places are new. */
function onLineup(facts, ui, whom) {
  const { lifted, changed, line, title, cards } = lineupModel(facts, ui);
  if (lifted) return { key: `lift ${lifted}`, say: () => line };
  return changed && !whom ? { key: `${title} ${cards.map((c) => c.symbol).join(' ')}`, say: () => line } : null;
}

/**
 * @param {Object|null} tapped the tapped stock, if it still counts (uiState.js tappedNow)
 * @returns {{ key: string, say: () => string, moment: boolean|undefined }} what it is about, and the words, which go out when `key` changes. `moment` = only where the week stands, which is said once: not again each time the player comes back from a stock
 */
export function spokenModel(facts, ui, tapped) {
  if (ui.page) return onPage(facts, ui);
  const { day, phase, question, state } = facts, whom = aboutWhom(facts, ui, tapped), moment = momentOf(facts), team = () => headline(huddleModel(facts, ui));
  if (phase === 'check' && !whom) return { key: `tie ${day}`, say: team };
  if (ui.question) return { key: `${ui.question} ${moment} ${day}`, say: () => both(huddleModel(facts, ui)) };
  const lineup = ui.tab === 'lineup' && !ui.huddle ? onLineup(facts, ui, whom) : null;
  if (lineup) return lineup;
  if (ui.tab === 'free' && facts.canSign && state.looking) return { key: `looking ${question}`, say: () => headline(freeModel(facts, ui).looking) };
  if (!whom) return { key: `${moment} ${day}`, moment: true, say: team };
  const { symbol, how } = whom;
  if (state.writing[symbol]) return { key: `${symbol} writing`, say: () => WRITING };
  return { key: `${symbol} ${how} ${day} ${how === 'card' ? question : ''}`, say: () => `${nameOf(facts.stock(symbol)) || symbol}. ${both(sheetModel(facts, whom, day))}` };
}
