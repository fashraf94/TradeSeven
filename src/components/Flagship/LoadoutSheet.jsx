// src/components/Flagship/LoadoutSheet.jsx
//
// CHANGE WHAT YOU BRING: the coach with its push and two habits, or one of the
// player's own directions. Every choice shows at once what the draft would open
// with; nothing counts before the button at the foot.

import React from 'react';
import { C, tint, type, wash } from './gameStyle';
import Spoken from './Spoken';
import { CoachDetails, Done } from './loadout/Parts';
import { CloseButton } from './parts/Buttons';
import { DirectionMark, Picked, Studied, Tile } from './parts/Direction';
import { Figure } from './parts/Figure';
import Over from './parts/Over';
import { useLowScreen } from './parts/useMedia';
import { coachSheet, directionSheet } from './model/loadoutModel';

const Top = ({ when, ink, onClose }) => (
  <div style={{ flex: 'none', position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52, padding: '0 16px 0 6px' }}><CloseButton onPress={onClose} style={{ color: C.ink }} /><span style={{ ...type(13, 17, 600), color: ink }}>{when}</span></div>
);
const Foot = ({ children }) => <div style={{ flex: 'none', padding: '12px 16px calc(18px + env(safe-area-inset-bottom, 0px))' }}>{children}</div>;

function Coach({ sheet, calm, on }) {
  const { id, name, line, coaches, opens, when, done } = sheet, low = useLowScreen(), size = low ? 224 : 312;
  return (
    <>
      <div data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* inside the part that scrolls, so the figure can stand behind it */}
          <Top when={when} ink={C.mineInk} onClose={on.close} />
          <div style={{ position: 'relative', flex: `1 0 ${low ? 146 : 190}px` }}>
            <Figure key={id} coach={id} size={size} alive calm={calm} style={{ position: 'absolute', right: -12, top: low ? -44 : -46 }} />
            <div style={{ position: 'absolute', left: 20, bottom: 14, width: 200 }}>
              <div style={{ ...type(13, 17, 600), color: C.gold }}>Coach</div>
              <h1 style={{ margin: '4px 0 0', ...type(32, 33, 800, -0.035), textShadow: `0 2px 20px ${C.shade}` }}>{name}</h1>
              <div style={{ marginTop: 7, maxWidth: 176, ...type(14, 19), color: C.ink2, textShadow: `0 1px 10px ${C.shade}` }}>{line}</div>
            </div>
          </div>
          <div role="group" aria-label="Which coach" style={{ flex: 'none', position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${coaches.length}, minmax(0, 1fr))`, gap: 6, padding: '10px 16px 0' }}>
            {coaches.map((c) => (
              <button key={c.id} type="button" onClick={() => on.tune({ coach: c.id, habits: c.habits })} aria-label={c.name} aria-pressed={c.on}
                style={{ minWidth: 0, height: 56, padding: 0, borderRadius: 15, border: `2px solid ${c.on ? C.gold : tint('white', 10)}`, background: c.on ? wash('gold', 16) : wash('white', 3), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }}><Figure coach={c.id} size={58} /></button>
            ))}
          </div>
          <div style={{ flex: 'none', padding: '14px 16px 0' }}><CoachDetails sheet={sheet} on={on} /></div>
        </div>
      </div>
      <Foot><div role="status" style={{ marginBottom: 10, ...type(13.5, 18), color: C.ink2, textAlign: 'center' }}>{opens && <>Your board opens with <span style={{ fontWeight: 700, color: C.ink }}>{opens}</span></>}</div><Done what="coach" done={done} onPress={on.done} /></Foot>
    </>
  );
}

function Direction({ sheet, on }) {
  const { directions, next, when, done } = sheet;
  return (
    <>
      <Top when={when} ink={C.you} onClose={on.close} />
      <div data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 16px 12px' }}>
        <h1 style={{ margin: 0, ...type(30, 34, 800, -0.035) }}>Equip a direction</h1>
        <div style={{ marginTop: 4, ...type(14, 19), color: C.ink2 }}>Your own ideas. Shadow looks there first.</div>
        <div role="group" aria-label="Your directions" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          {directions.map(({ id, name, words, on: picked, guides, studied }) => (
            <button key={id} type="button" onClick={() => on.tune({ direction: id })} aria-pressed={picked} style={{ padding: 14, borderRadius: 20, border: `2px solid ${picked ? C.you : tint('white', 12)}`, background: picked ? wash('purple', 20) : C.card, color: C.ink, textAlign: 'left', cursor: 'pointer' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Tile size={46}><DirectionMark id={id} size={26} style={{ color: C.ink }} /></Tile>
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', ...type(17, 21, 700) }}>{name}</span><span style={{ display: 'block', ...type(12.5, 16), color: C.you }}>{guides}</span></span>
                <Picked on={picked} />
              </span>
              <span style={{ display: 'block', marginTop: 10, ...type(14.5, 20) }}>{words}</span>
              <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 10 }}>
                <span style={{ marginRight: 2, ...type(12.5, 16), color: C.ink3 }}>Studied</span>
                <Studied symbols={studied} />
              </span>
            </button>
          ))}
          {next && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 20, border: `1.5px solid ${tint('white', 8)}` }}>
              <span style={{ flex: 'none', width: 46, height: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 15, background: wash('white', 7), overflow: 'hidden' }}><Figure size={52} /></span>
              <span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(15.5, 20, 700), color: C.ink2 }}>{next.name}</span><span style={{ display: 'block', ...type(12.5, 16), color: C.ink3 }}>{next.line}</span></span>
            </div>
          )}
        </div>
      </div>
      <Foot><Done what="direction" done={done} onPress={on.done} /></Foot>
    </>
  );
}

const GROUNDS = {
  coach: `linear-gradient(168deg, ${C.mine} 0%, ${C.mineMid} 24%, ${C.ground} 46%)`,
  direction: `linear-gradient(168deg, ${wash('purple', 34)} 0%, ${wash('purple', 16)} 20%, ${C.ground} 42%)`,
};

/**
 * @param {{ tune: Function, habit: Function, close: Function, done: Function }} on
 * @param {string} [said] what a screen reader says by itself: the week goes on under the sheet
 */
export default function LoadoutSheet({ facts, edit, said = '', calm = false, on }) {
  const coach = edit.what === 'coach';
  return (
    <Over label={coach ? 'Your coach' : 'Your direction'} onClose={on.close} calm={calm} background={GROUNDS[edit.what]}>
      <Spoken text={said} />
      {coach ? <Coach sheet={coachSheet(facts, edit)} calm={calm} on={on} /> : <Direction sheet={directionSheet(facts, edit)} on={on} />}
    </Over>
  );
}
