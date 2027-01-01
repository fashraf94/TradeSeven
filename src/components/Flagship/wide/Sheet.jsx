// src/components/Flagship/wide/Sheet.jsx
//
// CHANGE WHAT YOU BRING ON A WIDE SCREEN. The coach stands large on the page
// with all six under it, and what can be changed about it beside it. The
// directions stand as three cards, with the one that is picked in the Huddle.
// Every choice shows at once what the draft would open with; nothing counts
// before the button at the foot.

import React, { useRef } from 'react';
import { C, LIVING, TWO_LINES, tint, type, wash } from '../gameStyle';
import { Side } from '../Stage';
import Scene from '../huddle/Scene';
import { Headline } from '../huddle/Talk';
import { CoachDetails, Done } from '../loadout/Parts';
import { coachSheet, directionSheet } from '../model/loadoutModel';
import { CloseButton } from '../parts/Buttons';
import { DirectionMark, Picked, Studied, Tile } from '../parts/Direction';
import { Figure } from '../parts/Figure';
import { useDialog } from '../parts/useDialog';
import { useLowWindow, useRoom } from '../parts/useMedia';
import Dock from './Dock';

const GROUNDS = {
  coach: `radial-gradient(84% 78% at 56% 40%, ${wash('teal', 42)} 0%, ${wash('teal', 21)} 42%, ${C.ground} 100%)`,
  direction: `radial-gradient(90% 90% at 20% 0%, ${wash('purple', 40)} 0%, ${wash('purple', 16)} 40%, ${C.ground} 100%)`,
};
const Close = ({ onPress }) => <CloseButton onPress={onPress} style={{ marginRight: -10, color: C.ink }} />;
const OPENS = { ...type(13.5, 18), color: C.ink3 };

/** How large the coach stands in the middle of the page. */
const figureFor = (width, height) => 20 * Math.round(Math.min(780, width * 0.72, height * 0.78) / 20);

function Coach({ sheet, roomy, calm, on }) {
  const { id, name, line, coaches, board, opens, when, done } = sheet, box = useRef(null), size = useRoom(box, figureFor), low = useLowWindow();
  const big = roomy ? type(70, 70, 800, -0.045) : type(52, 54, 800, -0.045), side = roomy ? 32 : 20;
  return (
    <>
      <main ref={box} style={{ position: 'relative', flex: 1, minWidth: 0, overflow: 'hidden', background: GROUNDS.coach }}>
        {size && <Side key={id} side="left" place={[size, `calc(56% - ${size / 2}px)`, '1%']} drawn={Math.min(size, LIVING)} coach={id} calm={calm} />}
        <div style={{ position: 'absolute', left: 36, top: 26, ...type(16, 21, 600), color: C.mineInk }}>{when}</div>
        <div style={{ position: 'absolute', left: 36, bottom: 176, width: roomy ? 440 : 330 }}>
          <div style={{ ...type(16, 21, 700), color: C.gold }}>Coach</div>
          <h1 style={{ margin: '4px 0 0', ...big, textShadow: `0 3px 34px ${C.shade}` }}>{name}</h1>
          <div style={{ marginTop: 12, ...type(19, 26), color: C.ink2, textShadow: `0 2px 16px ${C.shade}` }}>{line}</div>
        </div>
        <div role="group" aria-label="Which coach" style={{ position: 'absolute', inset: `auto ${side}px 26px`, display: 'grid', gridTemplateColumns: `repeat(${coaches.length}, minmax(0, 1fr))`, gap: roomy ? 10 : 6 }}>
          {coaches.map((c) => (
            <button key={c.id} type="button" onClick={() => on.tune({ coach: c.id, habits: c.habits })} aria-pressed={c.on}
              style={{ minWidth: 0, height: 128, padding: '0 4px 6px', borderRadius: 20, border: `2px solid ${c.on ? C.gold : tint('white', 12)}`, background: tint('bg-dashboard', 62), color: c.on ? C.ink : C.ink2, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer' }}>
              <Figure coach={c.id} size={86} style={{ marginBottom: -3 }} />
              <span style={{ flex: 'none', height: 34, display: 'flex', alignItems: 'center', textAlign: 'center', ...type(roomy ? 13.5 : 12.5, 16, 700) }}>{c.name}</span>
            </button>
          ))}
        </div>
      </main>
      <Dock title="Make it yours" topic="coach" side={<Close onPress={on.close} />} foot={(
        <>
          <div role="status" style={{ marginBottom: 14 }}>
            {!opens ? null : low ? <div style={{ ...OPENS, textAlign: 'center' }}>Your board opens with <span style={{ fontWeight: 700, color: C.ink }}>{opens}</span></div> : (
              <>
                <div style={OPENS}>Your board opens with</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
                  {board.map((s) => <div key={s.symbol} style={{ minWidth: 0, height: 60, padding: '0 11px', borderRadius: 16, background: wash('white', 7), display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={type(18, 22, 800, -0.02)}>{s.symbol}</div><div style={{ ...type(12, 14), color: C.ink3, ...TWO_LINES }}>{s.name}</div></div>)}
                </div>
              </>
            )}
          </div>
          <Done what="coach" done={done} onPress={on.done} />
        </>
      )}>
        <div style={{ paddingTop: 10 }}><CoachDetails sheet={sheet} wide on={on} /></div>
      </Dock>
    </>
  );
}

function Direction({ sheet, roomy, calm, on }) {
  const { id, name, words, coach, board, directions, next, when, done } = sheet, big = roomy ? type(62, 64, 800, -0.045) : type(48, 50, 800, -0.045);
  return (
    <>
      <main data-scroll="bar" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: roomy ? '26px 36px 30px' : '26px 24px 30px', overflowY: 'auto', overflowX: 'hidden', background: GROUNDS.direction }}>
        <div style={{ flex: 'none', ...type(16, 21, 600), color: C.you }}>{when}</div>
        <h1 style={{ flex: 'none', margin: 'min(6vh, 54px) 0 0', ...big }}>Equip a direction</h1>
        <div style={{ flex: 'none', marginTop: 10, ...type(19, 26), color: C.ink2 }}>Your own ideas. Shadow looks there first.</div>
        <div role="group" aria-label="Your directions" style={{ flex: '1 0 auto', maxHeight: 440, marginTop: 'min(4vh, 34px)', display: 'grid', gridTemplateColumns: `repeat(${directions.length}, minmax(0, 1fr))`, gap: roomy ? 14 : 10 }}>
          {directions.map((d) => (
            <button key={d.id} type="button" onClick={() => on.tune({ direction: d.id })} aria-pressed={d.on}
              style={{ minWidth: 0, padding: roomy ? '22px 20px 20px' : '18px 14px 16px', borderRadius: 26, border: `2px solid ${d.on ? C.you : tint('white', 12)}`, background: d.on ? wash('purple', 20) : C.card, color: C.ink, textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', cursor: 'pointer' }}>
              <span style={{ alignSelf: 'stretch', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}><Tile size={68}><DirectionMark id={d.id} size={38} style={{ color: C.ink }} /></Tile><Picked on={d.on} size={28} /></span>
              <span style={{ marginTop: 18, ...type(22, 27, 800, -0.02) }}>{d.name}</span>
              <span style={{ marginTop: 2, ...type(14, 19), color: C.you }}>{d.guides}</span>
              <span style={{ marginTop: 14, ...type(16, 23) }}>{d.words}</span>
              <span style={{ marginTop: 'auto', paddingTop: 14, ...type(13, 17), color: C.ink3 }}>Studied</span>
              <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}><Studied symbols={d.studied} height={26} size={13} /></span>
            </button>
          ))}
        </div>
        {next && (
          <div style={{ flex: 'none', marginTop: 14, padding: '6px 18px 6px 12px', borderRadius: 22, border: `1.5px solid ${tint('white', 10)}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 }}>
            <Figure size={58} /><span style={{ ...type(16, 21, 700), color: C.ink2 }}>{next.name}</span><span style={{ marginLeft: 'auto', ...type(14, 19), color: C.ink3 }}>{next.line}</span>
          </div>
        )}
      </main>
      <Dock topic="direction" side={<Close onPress={on.close} />} foot={<Done what="direction" done={done} onPress={on.done} />}>
        <Scene scene={{ tint: 'you', fill: 1 }} coach={coach} calm={calm} docked><Tile size={62}><DirectionMark id={id} size={34} style={{ color: C.ink }} /></Tile></Scene>
        <Headline title={name} line={words} said />
        {board.length > 0 && <div style={{ ...OPENS, marginTop: 30 }}>Your board opens with</div>}
        <ul style={{ margin: '4px 0 0', padding: 0, listStyle: 'none' }}>{board.map((s) => <li key={s.symbol} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 50, borderTop: `1px solid ${tint('white', 8)}` }}><span style={{ flex: 'none', width: 74, ...type(19, 24, 800, -0.02) }}>{s.symbol}</span><span style={{ ...type(14, 19), color: C.ink2 }}>{s.name}</span></li>)}</ul>
      </Dock>
    </>
  );
}

/** @param {{ tune: Function, habit: Function, close: Function, done: Function }} on */
export default function Sheet({ facts, edit, calm, roomy, on }) {
  const box = useRef(null), coach = edit.what === 'coach';
  useDialog(box, on.close, false);
  return (
    <div ref={box} role="dialog" aria-label={coach ? 'Your coach' : 'Your direction'} tabIndex={-1} style={{ position: 'absolute', inset: 0, display: 'flex', background: C.ground, animation: 'fg-fade .22s ease-out both' }}>
      {coach ? <Coach sheet={coachSheet(facts, edit)} roomy={roomy} calm={calm} on={on} /> : <Direction sheet={directionSheet(facts, edit)} roomy={roomy} calm={calm} on={on} />}
    </div>
  );
}
