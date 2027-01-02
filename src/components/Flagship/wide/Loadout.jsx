// src/components/Flagship/wide/Loadout.jsx
//
// BEFORE THE DRAFT ON A WIDE SCREEN: the two teams that meet this week fill the
// page, and the Huddle beside them holds what the player brings: Shadow, a
// coach and a direction.

import React, { useRef } from 'react';
import { C, LIVING, WAITS, digits, tint, type, wash } from '../gameStyle';
import { Ground, Side } from '../Stage';
import Scene from '../huddle/Scene';
import { Headline } from '../huddle/Talk';
import { firstPage } from '../model/loadoutModel';
import { splitAt } from '../model/stageModel';
import { Button, Choices } from '../parts/Buttons';
import { DirectionMark, Tile } from '../parts/Direction';
import { Figure } from '../parts/Figure';
import { useLowWindow, useRoom } from '../parts/useMedia';
import Dock from './Dock';

const SPLIT = splitAt(51, 15, 0.14);
/** How large the player's coach stands on the page; the rival's is a little smaller. */
const figureFor = (width, height) => 20 * Math.round(Math.min(720, width * 0.61, height * 0.68) / 20);

/** The match of the week: the player's side at the left, the rival's at the right, and the seam between them. */
function Poster({ facts, page, roomy, calm }) {
  const box = useRef(null), mine = useRoom(box, figureFor), theirs = Math.round(mine * 0.77), { me, rival, group, week, when, time } = page;
  const name = { margin: 0, ...type(roomy ? 76 : 58, roomy ? 78 : 60, 800, -0.045) }, under = type(roomy ? 18 : 16, 24), record = { ...digits(roomy ? 18 : 16, 24) };
  return (
    <main ref={box} style={{ position: 'relative', flex: 1, minWidth: 0, overflow: 'hidden' }}>
      <Ground {...SPLIT} />
      {mine && (
        <>
          <Side side="right" place={[theirs, '3%', `calc(100% - max(15%, 118px) - ${theirs}px)`]} drawn={Math.min(theirs, LIVING)} coach={facts.rival.coach} owner="rival" calm={calm} />
          <Side side="left" place={[mine, '-2%', '19%']} drawn={Math.min(mine, LIVING)} coach={facts.coach.id} calm={calm} />
        </>
      )}
      <div style={{ position: 'absolute', inset: '22px 36px auto', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 20 }}>
        <div><span style={type(17, 22, 700)}>{group}</span><span style={{ marginLeft: 10, ...type(15, 22), color: C.mineInk }}>{week}</span></div>
        <div><span style={{ ...type(15, 22), color: C.theirsInk }}>{when}</span><span style={{ marginLeft: 10, ...digits(16, 22) }}>{time}</span></div>
      </div>
      <div style={{ position: 'absolute', left: 34, top: 'max(9%, 62px)', maxWidth: '60%' }}>
        <h1 style={name}>{me.name}</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 14, margin: '6px 0 0 3px' }}><span style={{ ...under, color: C.mineInk }}>{me.who}</span><span style={{ ...record, color: C.teal }}>{me.record}</span></div>
      </div>
      <div style={{ position: 'absolute', right: 36, bottom: 30, maxWidth: '62%', textAlign: 'right' }}>
        <div style={name}>{rival.name}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: 14, margin: '4px 3px 0 0' }}><span style={{ ...record, color: C.theirsInk }}>{rival.record}</span><span style={{ ...under, color: C.theirsInk }}>{rival.who}</span></div>
      </div>
    </main>
  );
}

/** One of the three things the player brings. The two that can change are buttons. */
function Part({ name, ink, kind, title, art, foot, height, onPress }) {
  const Box = onPress ? 'button' : 'div', press = onPress ? { type: 'button', onClick: onPress, 'aria-label': `${kind}: ${title}. Change it` } : null;
  return (
    <Box {...press} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', height, padding: '0 14px 0 8px', borderRadius: 20, border: `1.5px solid ${tint(name, onPress ? 42 : 24)}`, background: `linear-gradient(110deg, ${wash(name, 15)} 0%, ${C.card} 66%)`, color: C.ink, textAlign: 'left', cursor: onPress ? 'pointer' : undefined }}>
      <span style={{ flex: 'none', width: 66, display: 'flex', justifyContent: 'center' }}>{art}</span>
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', ...type(12.5, 16, 600), color: ink }}>{kind}</span><span style={{ display: 'block', ...type(16, 21, 700) }}>{title}</span></span>
      {onPress ? <span style={{ flex: 'none', padding: '0 15px', borderRadius: 16, background: tint(name, 20), color: ink, ...type(13.5, 32, 700) }}>Change</span> : <span style={{ flex: 'none', ...type(13, 17), color: C.ink2 }}>{foot}</span>}
    </Box>
  );
}

/**
 * @param {Object|null} [o.weeks] the choice of weeks, when there is one (../FlagshipGame.jsx)
 * @param {{ edit: Function, enter: Function }} o.on
 */
export default function Loadout({ facts, weeks = null, calm, roomy, on }) {
  const page = firstPage(facts), coach = facts.coach.id, { direction } = facts.loadout, height = useLowWindow() ? 66 : 74;
  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
      <Poster facts={facts} page={page} roomy={roomy} calm={calm} />
      <Dock topic="loadout" foot={<>{weeks && <Choices label="Which week" {...weeks} height={46} style={{ marginBottom: 12 }} />}<Button onPress={on.enter} disabled={page.enter.off} style={page.enter.off ? WAITS : undefined}>{page.enter.text}</Button></>}>
        <Scene scene={{ tint: 'you', fill: 1 }} coach={coach} calm={calm} docked><Tile size={62}><DirectionMark id={direction} size={34} style={{ color: C.ink }} /></Tile></Scene>
        <Headline title="Your loadout" line={page.opens} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 18 }}>
          <Part name="teal" ink={C.shadow} kind="Scout" title="Shadow" foot={page.studied} height={height} art={<Figure size={78} style={{ margin: -6 }} />} />
          <Part name="gold" ink={C.coach} kind="Coach" title={page.coach} height={height} onPress={() => on.edit('coach')} art={<Figure coach={coach} size={70} style={{ margin: -2 }} />} />
          <Part name="purple" ink={C.you} kind="Direction" title={page.direction} height={height} onPress={() => on.edit('direction')} art={<Tile size={46}><DirectionMark id={direction} size={26} style={{ color: C.ink }} /></Tile>} />
        </div>
      </Dock>
    </div>
  );
}
