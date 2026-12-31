// src/components/Flagship/FlagshipGame.jsx
//
// THE FLAGSHIP GAME, one week of it: the frame every tab stands in. The match
// stays on top, the tab scrolls under it, and at the bottom the Huddle's button
// or the sheet of the stock the player tapped.
//
// It reads one moment of the week (`facts`) and asks for changes through `act`.
// Both come from a game store: today the sample week (src/flagship/sample),
// later the live one. No screen works out a point, a price or a lineup itself.

import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { APP_BAR, C, GAME_CSS, glide } from './gameStyle';
import HuddleButton from './HuddleButton';
import LineupTab from './LineupTab';
import MatchTab from './MatchTab';
import Stage from './Stage';
import StockSheet from './StockSheet';
import { huddleLine } from './model/huddleLine';
import { lineupDay } from './model/lineupModel';
import { sheetModel } from './model/sheetModel';
import { tappedNow, useGameUi } from './uiState';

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

export default function FlagshipGame({ game, calm = false }) {
  const facts = useSyncExternalStore(game.subscribe, game.snapshot), { act } = game;
  const [ui, go] = useGameUi(), tapped = tappedNow(ui, facts);
  const scroller = useRef(null), sheetBox = useRef(null), room = useSheetRoom(scroller, sheetBox, tapped?.symbol, calm);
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

  const sheet = tapped && sheetModel(facts, tapped, looked);
  const tab = {
    match: () => <MatchTab facts={facts} tapped={tapped} onTap={look} />,
    lineup: () => <LineupTab facts={facts} ui={ui} tapped={tapped} onTap={onCard} onUndo={() => { act.undoLineup(); go.untap(); }} onDay={(id) => go.showDay(id === 'next' ? facts.day : null)} />,
  }[ui.tab] || (() => null);

  return (
    <div data-flagship data-calm={calm || undefined} onKeyDown={(e) => { if (e.key === 'Escape' && tapped) go.untap(); }}
      style={{ position: 'relative', height: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: APP_BAR, background: C.ground, overflow: 'hidden' }}>
      <style>{GAME_CSS}</style>
      <Stage facts={facts} tab={ui.tab} calm={calm} hint={ui.hint && phase === 'before' && facts.day === 0 && ui.tab === 'match'} onGo={go.go} onClock={act.play ? onClock : null} />
      <main style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        <div ref={scroller} data-scroll style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden' }}>
          <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', paddingBottom: FOOT }}>{tab()}</div>
          {/* room to scroll the tapped card clear of the sheet: there at once when it opens, gone gently when it closes */}
          <div aria-hidden="true" style={{ height: tapped ? Math.max(0, room + 24 - FOOT) : 0, transition: tapped ? 'none' : glide('height', 0.3) }} />
        </div>
        {!sheet && <div aria-hidden="true" style={{ position: 'absolute', inset: 'auto 0 0', height: 112, background: `linear-gradient(180deg, transparent 0%, ${C.ground} 62%)`, opacity: 0.94, pointerEvents: 'none' }} />}
        {sheet
          ? <StockSheet key={sheet.symbol} boxRef={sheetBox} sheet={sheet} coach={facts.coach.id} direction={facts.loadout.direction} onClose={go.untap} onSee={() => go.see(sheet.symbol)}
              onStyle={(style) => act.setStyle(sheet.symbol, style)} onAct={() => { act.study(sheet.symbol); go.untap(); }} />
          : <HuddleButton line={huddleLine(facts, ui.tab, { bestFree: facts.bestFree })} coach={facts.coach.id} onOpen={() => go.openHuddle(facts.over ? 'record' : 'now')} />}
      </main>
    </div>
  );
}
