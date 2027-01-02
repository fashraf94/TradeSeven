// src/components/Flagship/uiState.js
//
// WHERE THE PLAYER IS in the game: which tab, what they tapped, what is open
// over it. It knows nothing about the week itself; that is the game's own state
// (src/flagship/solo/game.js). Every move is one line below, so a
// screen says `ui.see('GEV')` and never sets a field.

import { useMemo, useReducer, useState } from 'react';
import { withHabit } from '../../flagship/coaches.js';

export const TABS = Object.freeze([
  { id: 'match', label: 'Match' }, { id: 'lineup', label: 'Lineup' }, { id: 'free', label: 'Free agents' }, { id: 'group', label: 'Group' },
]);

/** Nothing tapped, nothing open: what every change of place starts from. `card` is the free agent the player put on that tab's card, null for the one the team puts there. */
const CLEAR = Object.freeze({ huddle: false, page: null, tapped: null, card: null, question: null, opened: null });

export const START = Object.freeze({
  ...CLEAR,
  tab: 'match',
  huddlePart: 'now', // now, plans or record
  groupPart: 'group', // group or cup
  /** The day whose tomorrow the Lineup tab shows; any other day it shows today. */
  tomorrowOf: null,
  /** Who leaves when a free agent is signed; the team's own suggestion until the player picks another. */
  drop: null,
  /** The first line of help, until the player does anything at all. */
  hint: true,
  /** The stock of the draft's board whose row is open. */
  row: null,
  /** The sheet that changes the loadout: { what: 'coach' or 'direction', when: 'now' or 'next', loadout }, the loadout as it stands on the sheet. */
  edit: null,
});

const MOVES = {
  /** To a tab. It closes whatever was open over the old one. */
  go: (s, tab, more) => ({ ...CLEAR, hint: false, tab, ...more }),
  /** The Huddle opens over the tab the player is on, and closes back to it. `question` is what the player asked both agents there. */
  openHuddle: (s, huddlePart = 'now') => ({ ...CLEAR, card: s.card, hint: false, huddle: true, huddlePart }),
  closeHuddle: () => ({ huddle: false, question: null }),
  huddleTo: (s, huddlePart) => ({ huddlePart, question: null }),
  askHuddle: (s, question) => ({ question: s.question === question ? null : question }),
  groupTo: (s, groupPart) => ({ groupPart }),

  /**
   * A tapped stock: { symbol, side, phase, how }. `how` is 'look' for a stock
   * the player asks about, 'lift' for one picked up to trade places, 'denied'
   * for one that may not be a Star yet. `phase` is the week's phase it was
   * tapped in; once the week moves on, the tap no longer counts (tappedNow).
   * But a free agent stays on the card, over the button that signs it, until
   * the player puts it back, asks something else or leaves the tab.
   */
  tap: (s, tapped) => ({ tapped, hint: false, ...(tapped.side === 'free' && { card: tapped.symbol }) }),
  untap: () => ({ tapped: null, card: null }),
  moveOn: () => ({ tapped: null }),
  showDay: (s, tomorrowOf) => ({ tomorrowOf, tapped: null }),
  setDrop: (s, drop) => ({ drop }),

  /** A stock's own page, opened from anywhere, on its plan. */
  see: (s, symbol) => ({ page: { symbol, tab: 'plan' }, tapped: null, question: null, opened: null, hint: false }),
  pageTab: (s, tab) => ({ page: { ...s.page, tab } }),
  closePage: () => ({ page: null, opened: null }),
  /** One of a page's questions, opened in place. */
  open: (s, opened) => ({ opened: s.opened === opened ? null : opened }),
  /** The draft's board: a row opens in place. Once a pick is in, whatever was open over the board or on it closes. */
  openRow: (s, row) => ({ row: s.row === row ? null : row }),
  clearBoard: () => ({ row: null, page: null, opened: null }),

  /** The loadout's sheets. Nothing counts before the player says so. */
  edit: (s, what, loadout, when = 'now') => ({ edit: { what, when, loadout } }),
  tune: (s, change) => ({ edit: { ...s.edit, loadout: { ...s.edit.loadout, ...change } } }),
  habit: (s, id) => ({ edit: { ...s.edit, loadout: { ...s.edit.loadout, habits: withHabit(s.edit.loadout, id) } } }),
  closeEdit: () => ({ edit: null }),
  /** Back to a fresh start: the week is played again. */
  restart: () => START,
};

export const uiReducer = (state, [move, ...args]) => ({ ...state, ...MOVES[move](state, ...args) });

/**
 * @param {Object} game the game on the screen: another one starts fresh
 * @returns {[Object, Object]} where the player is, and the moves by name
 */
export function useGameUi(game) {
  const [state, dispatch] = useReducer(uiReducer, START), [shown, setShown] = useState(game);
  if (shown !== game) { setShown(game); dispatch(['restart']); }
  const moves = useMemo(() => Object.fromEntries(Object.keys(MOVES).map((move) => [move, (...args) => dispatch([move, ...args])])), []);
  return [state, moves];
}

/** The tapped stock, unless the week has moved on since. */
export const tappedNow = (ui, facts) => (ui.tapped && ui.tapped.phase === facts.phase ? ui.tapped : null);
