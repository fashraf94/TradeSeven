// src/components/Flagship/model/aboutModel.js
//
// THE HUDDLE BESIDE THE SCREEN talks about whatever is on it: the stock the
// player tapped, the one whose page is open, or the free agent on the card.
// What both agents argue about or just decided goes before that
// (huddleModel.js), so those stocks are not picked up here.

import { chartWords, dayName, inPoints, nameOf, percent, placeName, sentences, wayOf } from '../words';
import { faceOf, standsText } from './faceModel';
import { freeHero, lately, roomFor } from './freeModel';
import { fillOf, usualMove } from './huddleModel';
import { lineupDay } from './lineupModel';
import { noteBeside } from './notesModel';
import { pageModel } from './pageModel';
import { sheetModel } from './sheetModel';
import { theirPlace } from './voicesModel';

/**
 * @param {Object|null} tapped the tapped stock, if it still counts (uiState.js tappedNow)
 * @returns {{ symbol: string, side: string, how: string }|null} `how` is 'page' for an open page, 'card' for the free agent on the card, else how it was tapped; null = the team talks about the week
 */
export function aboutWhom(facts, ui, tapped) {
  const { phase, day, state } = facts, tie = phase === 'check' ? facts.check(day)?.symbol : null, called = phase === 'open' ? state.calls[day]?.symbol : null, { page } = ui;
  if (page) return page.symbol === tie || page.symbol === called ? null : { symbol: page.symbol, side: facts.sideOf(page.symbol), how: 'page' };
  if (tapped) return tapped.symbol === tie ? null : tapped;
  const hero = ui.tab === 'free' && !tie ? freeHero(facts, ui) : null;
  return hero ? { symbol: hero, side: 'free', how: 'card' } : null;
}

/** What a rival's stock could do on one day, by how far it usually moves. */
const swing = (normalDayPct) => (normalDayPct >= 3.4 ? 'It can swing' : normalDayPct >= 2.2 ? 'It can move' : 'It moves slowly');

/** Whose stock it is and how its day goes, in one line under its name. */
function lineOf(facts, { symbol, side, place, face }) {
  const { signed, step, closeStep } = facts, words = chartWords(facts, symbol), chart = words && `${words}.`, mine = side === 'mine';
  if (place < 0) return sentences(mine && signed?.symbol === symbol && `It joins ${dayName(facts, signed.from)}.`, chart);
  const owner = mine ? `Your ${placeName(place)}` : theirPlace(facts, place);
  if (!face) return sentences(`${owner}.`, chart);
  return face.state !== 'waiting' ? `${owner}, ${inPoints(face.points)}. ${standsText(face.stands)}.` : `${owner}. ${step >= closeStep ? 'It did not trade today' : 'No price yet'}.`;
}

/** The same shape as huddleModel's answer, for one stock, with its plan and what the player can do about it. */
export function aboutModel(facts, ui, { symbol, side, how }) {
  const { day, started, phase } = facts, { normalDayPct, fact } = facts.stock(symbol), paged = how === 'page', mine = side === 'mine', rival = side === 'rival';
  const looked = ui.tab === 'lineup' && !paged ? lineupDay(facts, ui).shown : day, place = mine ? facts.lineup(looked).indexOf(symbol) : rival ? facts.rivalLineup(looked).indexOf(symbol) : -1;
  const face = started && looked === day && place >= 0 ? faceOf(facts, { symbol, place, mine }) : null, free = side === 'free', written = free && facts.hasPlan(symbol) && !facts.state.writing[symbol];
  const sheet = sheetModel(facts, { symbol, side, how, drop: free ? roomFor(facts, ui, symbol).drop : undefined }, looked), did = lately(facts, symbol);
  const move = face ? { text: percent(face.pct), way: wayOf(face.pct) } : did.moved && !mine && !rival ? { text: did.text, way: did.way } : usualMove(facts, symbol);
  return {
    symbol, title: nameOf(facts.stock(symbol)) || symbol, line: lineOf(facts, { symbol, side, place, face }),
    shadow: rival ? { verdict: swing(normalDayPct), line: fact } : sheet.shadow, coach: sheet.coach,
    scene: { symbol, move, fill: face ? fillOf(face.x) : 0, tint: rival ? 'rival' : 'teal', side: null, byYou: false, calls: false, ...(sheet.plan || written ? null : { see: 'Look closer at' }) },
    note: noteBeside(facts, symbol), plan: paged ? null : sheet.plan, see: paged ? null : written ? 'See the plan' : sheet.see,
    actions: paged ? pageModel(facts, symbol, ui).actions : sheet.act ? [{ ...sheet.act, kind: 'primary' }] : [],
    back: phase === 'check' ? `Back to the tie on ${facts.check(day).symbol}` : null, canClose: how !== 'card',
  };
}
