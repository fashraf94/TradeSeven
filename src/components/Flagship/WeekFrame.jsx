// src/components/Flagship/WeekFrame.jsx
//
// THE WEEK, on a phone: the frame every tab stands in. The match stays on top,
// the tab scrolls under it, and at the bottom the Huddle's button or the sheet
// of the stock the player tapped. The Huddle opens over the tab.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AWAY, C, glide } from './gameStyle';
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
import { asPart } from './parts/frame';
import { useShortScreen } from './parts/useMedia';
import { weekMoves } from './weekMoves';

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

/** @param {Function} onEdit opens the loadout's sheets (weekMoves.js) */
export default function WeekFrame({ facts, act, ui, go, calm, onEdit }) {
  const does = weekMoves({ facts, act, ui, go, onEdit }), { tapped } = does, onSheet = tapped && tapped.side !== 'free' ? tapped : null; // a free agent opens on its own tab's card
  const scroller = useRef(null), sheetBox = useRef(null), room = useSheetRoom(scroller, sheetBox, onSheet?.symbol, calm);
  const { shown } = lineupDay(facts, ui), looked = ui.tab === 'lineup' ? shown : facts.day, short = useShortScreen();

  // a new tab starts at its top
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [ui.tab]);

  const sheet = onSheet && sheetModel(facts, onSheet, looked);
  const tab = {
    match: () => <MatchTab facts={facts} tapped={tapped} onTap={does.look} />,
    lineup: () => <LineupTab facts={facts} ui={ui} tapped={tapped} onTap={does.card} onUndo={does.undoLineup} onDay={does.day} />,
    free: () => <FreeTab facts={facts} ui={ui} calm={calm} on={does.free} />,
    group: () => <GroupTab facts={facts} ui={ui} onPart={go.groupTo} />,
  }[ui.tab], line = () => huddleLine(facts, ui.tab, { free: ui.tab === 'free' ? freeLine(facts, ui) : null, group: groupLine(facts) });

  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape' && tapped) go.untap(); }} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Stage facts={facts} tab={ui.tab} folded={ui.huddle || short} calm={calm} hint={does.hint} onGo={go.go} onClock={does.clock} />
      <main style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        {/* the tab stays as it was under the Huddle, out of sight and out of reach; what the keyboard goes to comes up clear of the sheet or the button over its foot */}
        <div ref={scroller} {...asPart(ui.tab)} data-scroll style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden', outlineOffset: -2, scrollPaddingBottom: sheet ? room + 24 : FOOT, ...(ui.huddle && AWAY) }}>
          <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', paddingBottom: FOOT }}>{tab()}</div>
          {/* room to scroll the tapped card clear of the sheet: there at once when it opens, gone gently when it closes */}
          <div aria-hidden="true" style={{ height: sheet ? Math.max(0, room + 24 - FOOT) : 0, transition: sheet ? 'none' : glide('height', 0.3) }} />
        </div>
        {!sheet && !ui.huddle && <div aria-hidden="true" style={{ position: 'absolute', inset: 'auto 0 0', height: 112, background: `linear-gradient(180deg, transparent 0%, ${C.ground} 62%)`, opacity: 0.94, pointerEvents: 'none' }} />}
        {sheet
          ? <StockSheet key={sheet.symbol} boxRef={sheetBox} sheet={sheet} lifted={onSheet.how === 'lift'} coach={facts.coach.id} direction={facts.loadout.direction} onClose={go.untap} onSee={() => go.see(sheet.symbol)}
              onStyle={(style) => act.setStyle(sheet.symbol, style)} onAct={() => { act.study(sheet.symbol); go.untap(); }} />
          : <HuddleButton line={line()} coach={facts.coach.id} away={ui.huddle} onOpen={() => go.openHuddle(facts.over ? 'record' : 'now')} />}
        {ui.huddle && <Huddle facts={facts} ui={ui} calm={calm} on={does.huddle} />}
      </main>
    </div>
  );
}
