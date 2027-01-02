// src/components/Flagship/weekMoves.js
//
// WHAT A TAP DOES in the week, for both layouts. On a phone a tapped stock
// comes up as a sheet and the Huddle opens over the tab. On a wide screen the
// Huddle stands beside the tab and talks about whatever was tapped, so there a
// tap also brings it back to its first part.

import { tappedNow } from './uiState';

/**
 * @param {Object} o
 * @param {Object} o.ui where the player is, and `go` the moves from there (uiState.js)
 * @param {boolean} [o.docked] the Huddle stands beside the tab
 * @param {(what: 'coach'|'direction', when: 'now'|'next') => void} o.onEdit opens the loadout's sheets
 */
export function weekMoves({ facts, act, ui, go, onEdit, docked = false }) {
  const { phase } = facts, tapped = tappedNow(ui, facts), first = () => { if (docked) go.huddleTo('now'); };
  const tap = (symbol, side, how = 'look') => { first(); go.tap({ symbol, side, phase, how }); };
  const see = (symbol) => { first(); go.see(symbol); };
  const look = (symbol, side) => (tapped?.symbol === symbol ? go.untap() : tap(symbol, side));
  const sign = (symbol, drop) => act.sign(symbol, drop, facts.styleFor(symbol));
  const toFree = (symbol) => { first(); go.go('free', symbol && { tapped: { symbol, side: 'free', phase, how: 'look' }, card: symbol }); };

  return {
    tapped, look, see,
    /** Escape puts back what the player tapped, picked up or put on the free agents' card, unless something lies over the tab: that closes first. */
    escape: (e) => { if (e.key === 'Escape' && (tapped || ui.card) && !ui.page && !ui.huddle) go.untap(); },
    /** The first line of help, about the clock, stands until the player has done anything at all. */
    hint: !!act.play && ui.hint && phase === 'before' && facts.day === 0 && ui.tab === 'match',

    /** The clock plays a week against the computer (model/stageModel.js says what a tap does). While the team waits for an answer it leads to them instead. A day that is made to stand still, or goes on, leaves what the player has tapped as it is. */
    clock: act.play && (() => {
      if (phase === 'check') { if (docked) { go.go(ui.tab); first(); } else go.openHuddle('now'); return; }
      if (phase === 'over') go.restart(); else if (phase !== 'open') go.moveOn();
      act.play();
    }),

    /** The lineup's own taps: the first picks a stock up, the second trades the two places, or says what the stock lacks for a Star's place. When the bell was faster the places are locked, and the tab says that itself. */
    card: ({ symbol }, canTrade) => {
      const lifted = tapped?.how === 'lift' ? tapped.symbol : null;
      if (!canTrade) look(symbol, 'mine');
      else if (lifted === symbol) go.untap();
      else if (!lifted) tap(symbol, 'mine', 'lift');
      else {
        const answer = act.trade(lifted, symbol);
        if (answer.why === 'star_not_studied') tap(answer.symbol, 'mine', 'denied'); else go.untap();
      }
    },
    undoLineup: () => { act.undoLineup(); go.untap(); },
    /** Today's lineup, or the next day's once today's places are locked. */
    day: (id) => go.showDay(id === 'next' ? facts.day : null),

    free: {
      ask: (question) => { go.untap(); act.ask(question); }, look: (symbol) => tap(symbol, 'free'), drop: go.setDrop, see,
      write: act.writePlan, sign: (symbol, drop) => { sign(symbol, drop); go.untap(); }, watch: act.watch, study: act.study, play: act.setStyle,
    },

    /** Everything the Huddle can do. A page it opens leaves it at the part it is at. A question the score asks goes to the free agents while there is a signing left, else to the seven plans. */
    huddle: {
      close: go.closeHuddle, to: go.huddleTo, toNow: () => go.huddleTo('now'), toRecord: () => go.huddleTo('record'), toFree, see: go.see, ask: go.askHuddle,
      side: act.answer, sign, pass: act.passOnSigning, study: act.study,
      team: (question) => { if (facts.canSign) { toFree(); act.ask(question); } else go.huddleTo('plans'); },
      every: act.setEveryStyle, play: act.setStyle, order: act.setOrder, edit: (what) => onEdit(what, 'next'),
    },
  };
}
