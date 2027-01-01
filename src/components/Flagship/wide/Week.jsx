// src/components/Flagship/wide/Week.jsx
//
// THE WEEK ON A WIDE SCREEN: the match on top and the tab under it on the left,
// the Huddle always at the right. A tapped stock or an open page does not cover
// the Huddle; the Huddle talks about it.

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { AWAY, PAGE } from '../gameStyle';
import FreeTab from '../FreeTab';
import GroupTab from '../GroupTab';
import LineupTab from '../LineupTab';
import MatchTab from '../MatchTab';
import Spoken from '../Spoken';
import { BODY, PARTS } from '../huddle/parts';
import { aboutModel, aboutWhom } from '../model/aboutModel';
import { momentOf } from '../model/huddleModel';
import { Choices } from '../parts/Buttons';
import { weekMoves } from '../weekMoves';
import Dock from './Dock';
import Match from './Match';
import Page from './Page';
import Stage from './Stage';

/**
 * @param {Object} o
 * @param {boolean} o.roomy two columns fit beside the Huddle
 * @param {Object} o.onPage what can be done on a stock's page (../FlagshipGame.jsx)
 */
export default function Week({ facts, act, ui, go, calm, roomy, onEdit, onPage, more }) {
  const does = weekMoves({ facts, act, ui, go, onEdit, docked: true }), { tapped } = does, { page, huddlePart: part } = ui, { phase } = facts, screen = roomy ? 'roomy' : 'docked', scroller = useRef(null);
  const whom = part === 'now' ? aboutWhom(facts, ui, tapped) : null, about = whom && aboutModel(facts, ui, whom), Body = BODY[part];

  // the two split: wherever the Huddle was, it asks the player now
  useEffect(() => { if (phase === 'check') go.huddleTo('now'); }, [phase, go]);
  // a new tab starts at its top
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [ui.tab]);

  const inHuddle = {
    ...does.huddle, back: page ? go.closePage : go.untap,
    act: (id, symbol) => { if (id === 'study') { act.study(symbol); go.untap(); } else onPage.act(id, { symbol }); },
  };
  const tab = {
    match: () => (roomy ? <Match facts={facts} tapped={tapped} onTap={does.look} /> : <MatchTab facts={facts} tapped={tapped} onTap={does.look} />),
    lineup: () => <LineupTab facts={facts} ui={ui} tapped={tapped} screen={screen} onTap={does.card} onUndo={does.undoLineup} onDay={does.day} />,
    free: () => <FreeTab facts={facts} ui={ui} calm={calm} screen={screen} on={does.free} />,
    group: () => <GroupTab facts={facts} ui={ui} screen={screen} onPart={go.groupTo} />,
  }[ui.tab];

  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape' && tapped && !page) go.untap(); }} style={{ flex: 1, minHeight: 0, display: 'flex' }}>
      <Spoken facts={facts} ui={ui} tapped={tapped} />
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Stage facts={facts} tab={ui.tab} folded={!!page} roomy={roomy} calm={calm} hint={does.hint} onGo={go.go} onClock={does.clock} />
        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          {/* the tab stays as it was under a stock's page, out of sight and out of reach */}
          <div ref={scroller} tabIndex={-1} data-scroll="bar" style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden', ...(page && AWAY) }}>
            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100%', maxWidth: PAGE, margin: '0 auto' }}>{tab()}</div>
          </div>
          {page && <Page facts={facts} ui={ui} on={onPage} roomy={roomy} more={more} />}
        </div>
      </main>
      <Dock topic={`${momentOf(facts)}:${part}:${whom?.symbol ?? ''}:${whom?.how ?? ''}`} side={<Choices label="The Huddle's parts" options={PARTS} value={part} onPick={go.huddleTo} height={36} size={13.5} radius={14} style={{ width: 232 }} />}>
        <Body key={part} facts={facts} ui={ui} calm={calm} on={inHuddle} docked about={about} />
      </Dock>
    </div>
  );
}
