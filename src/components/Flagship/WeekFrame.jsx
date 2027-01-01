// src/components/Flagship/WeekFrame.jsx
//
// THE WEEK, on a phone: the frame every tab stands in. The match stays on top,
// the tab scrolls under it, and at the bottom the Huddle's button or the sheet
// of the stock the player tapped. The Huddle opens over the tab.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { C, glide } from './gameStyle';
import FreeTab from './FreeTab';
import GroupTab from './GroupTab';
import Huddle from './Huddle';
import HuddleButton from './HuddleButton';
import LineupTab from './LineupTab';
import MatchTab from './MatchTab';
import Stage from './Stage';
import StockSheet from './StockSheet';
import { freeLine } from './model/freeModel';
import { groupLine } from './model/groupModel';
import { huddleLine } from './model/huddleLine';
import { lineupDay } from './model/lineupModel';
import { sheetModel } from './model/sheetModel';
import { tappedNow } from './uiState';

/** The room the Huddle's button takes at the foot of a tab. */
const FOOT = 92;

/** How tall the open sheet is, and the tapped card scrolled clear of it. */
function useSheetRoom(scroller, sheet, symbol, calm) {
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => { setRoom(symbol && sheet.current ? sheet.current.offsetHeight : 0); }, [symbol, sheet]);
  useEffect(() => {
    const box = scroller.current, card = symbol && room && box ? [...box.querySelectorAll('[data-symbol]')].find((el) => el.dataset.symbol === symbol) : null;
    if (!card) return;
    const by = card.getBoundingClientRect().bottom - (box.getBoundingClientRect().bottom - room - 8) + 12;
    if (by > 0) box.scrollBy?.({ top: by, behavior: calm ? 'auto' : 'smooth' });
  }, [symbol, room, scroller, calm]);
  return room;
}

/**
 * @param {Object} o.ui where the player is, and `go` the moves from there (uiState.js)
 * @param {(what: 'coach'|'direction', when: 'now'|'next') => void} o.onEdit opens the loadout's sheets
 */
export default function WeekFrame({ facts, act, ui, go, calm, onEdit }) {
  const tapped = tappedNow(ui, facts), onSheet = tapped && tapped.side !== 'free' ? tapped : null; // a free agent opens on its own tab's card
  const scroller = useRef(null), sheetBox = useRef(null), room = useSheetRoom(scroller, sheetBox, onSheet?.symbol, calm);
  const { phase } = facts, { shown } = lineupDay(facts, ui), looked = ui.tab === 'lineup' ? shown : facts.day;

  // a new tab starts at its top
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [ui.tab]);

  const onClock = () => {
    if (phase === 'check') { go.openHuddle('now'); return; }
    if (phase === 'over') go.restart(); else go.untap();
    act.play?.();
  };
  const look = (symbol, side) => (tapped?.symbol === symbol ? go.untap() : go.tap({ symbol, side, phase, how: 'look' }));

  /** The lineup's own taps: the first picks a stock up, the second trades the two places, or says why not. */
  const onCard = ({ symbol }, canTrade) => {
    const lifted = tapped?.how === 'lift' ? tapped.symbol : null;
    if (!canTrade) look(symbol, 'mine');
    else if (lifted === symbol) go.untap();
    else if (!lifted) go.tap({ symbol, side: 'mine', phase, how: 'lift' });
    else {
      const answer = act.trade(lifted, symbol);
      if (answer.ok) go.untap(); else go.tap({ symbol: answer.symbol, side: 'mine', phase, how: 'denied' });
    }
  };

  const freeAgents = {
    ask: (question) => { go.untap(); act.ask(question); }, look: (symbol) => go.tap({ symbol, side: 'free', phase, how: 'look' }), drop: go.setDrop, see: go.see,
    write: act.writePlan, sign: (symbol, drop) => { act.sign(symbol, drop, facts.styleFor(symbol)); go.untap(); }, watch: act.watch, study: act.study, play: act.setStyle,
  };
  /** Everything the Huddle can do. A question the score asks goes to the free agents while there is a signing left, else to the seven plans. */
  const toFree = (symbol) => go.go('free', symbol && { tapped: { symbol, side: 'free', phase, how: 'look' } }), huddle = {
    close: go.closeHuddle, to: go.huddleTo, toNow: () => go.huddleTo('now'), toRecord: () => go.huddleTo('record'), toFree, see: go.see, ask: go.askHuddle,
    side: act.answer, sign: (symbol, drop) => act.sign(symbol, drop, facts.styleFor(symbol)), pass: act.passOnSigning, study: act.study,
    team: (question) => { if (facts.canSign) { toFree(); act.ask(question); } else go.huddleTo('plans'); },
    every: act.setEveryStyle, play: act.setStyle, order: act.setOrder, edit: (what) => onEdit(what, 'next'),
  };
  const sheet = onSheet && sheetModel(facts, onSheet, looked);
  const tab = {
    match: () => <MatchTab facts={facts} tapped={tapped} onTap={look} />,
    lineup: () => <LineupTab facts={facts} ui={ui} tapped={tapped} onTap={onCard} onUndo={() => { act.undoLineup(); go.untap(); }} onDay={(id) => go.showDay(id === 'next' ? facts.day : null)} />,
    free: () => <FreeTab facts={facts} ui={ui} calm={calm} on={freeAgents} />,
    group: () => <GroupTab facts={facts} ui={ui} onPart={go.groupTo} />,
  }[ui.tab], line = () => huddleLine(facts, ui.tab, { free: ui.tab === 'free' ? freeLine(facts, ui) : null, group: groupLine(facts) });

  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape' && tapped) go.untap(); }} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Stage facts={facts} tab={ui.tab} folded={ui.huddle} calm={calm} hint={ui.hint && phase === 'before' && facts.day === 0 && ui.tab === 'match'} onGo={go.go} onClock={act.play ? onClock : null} />
      <main style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        {/* the tab stays as it was under the Huddle, out of sight and out of reach */}
        <div ref={scroller} data-scroll style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden', visibility: ui.huddle ? 'hidden' : undefined }}>
          <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', paddingBottom: FOOT }}>{tab()}</div>
          {/* room to scroll the tapped card clear of the sheet: there at once when it opens, gone gently when it closes */}
          <div aria-hidden="true" style={{ height: sheet ? Math.max(0, room + 24 - FOOT) : 0, transition: sheet ? 'none' : glide('height', 0.3) }} />
        </div>
        {!sheet && !ui.huddle && <div aria-hidden="true" style={{ position: 'absolute', inset: 'auto 0 0', height: 112, background: `linear-gradient(180deg, transparent 0%, ${C.ground} 62%)`, opacity: 0.94, pointerEvents: 'none' }} />}
        {sheet
          ? <StockSheet key={sheet.symbol} boxRef={sheetBox} sheet={sheet} coach={facts.coach.id} direction={facts.loadout.direction} onClose={go.untap} onSee={() => go.see(sheet.symbol)}
              onStyle={(style) => act.setStyle(sheet.symbol, style)} onAct={() => { act.study(sheet.symbol); go.untap(); }} />
          : <HuddleButton line={line()} coach={facts.coach.id} away={ui.huddle} onOpen={() => go.openHuddle(facts.over ? 'record' : 'now')} />}
        {ui.huddle && <Huddle facts={facts} ui={ui} calm={calm} on={huddle} />}
      </main>
    </div>
  );
}
