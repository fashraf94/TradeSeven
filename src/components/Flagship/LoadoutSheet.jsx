// src/components/Flagship/LoadoutSheet.jsx
//
// CHANGE WHAT YOU BRING: the coach with its push and two habits, or one of the
// player's own directions. Every choice shows at once what the draft would open
// with; nothing counts before the button at the foot.

import React from 'react';
import { Check } from 'lucide-react';
import { C, MONO, soft, tint, type, wash } from './gameStyle';
import { Button, Choices, CloseButton } from './parts/Buttons';
import { DirectionMark, Tile } from './parts/Direction';
import { Figure } from './parts/Figure';
import Over from './parts/Over';
import { useLowScreen } from './parts/useMedia';
import { coachSheet, directionSheet } from './model/loadoutModel';

const H2 = { margin: 0, ...type(16.5, 21, 700, -0.01) };
const SMALL = { ...type(12.5, 16), color: C.ink2 };

const Top = ({ when, ink, onClose }) => (
  <div style={{ flex: 'none', position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52, padding: '0 16px 0 6px' }}><CloseButton onPress={onClose} style={{ color: C.ink }} /><span style={{ ...type(13, 17, 600), color: ink }}>{when}</span></div>
);
const Foot = ({ done, color, ink, onDone, children }) => (
  <div style={{ flex: 'none', padding: '12px 16px calc(18px + env(safe-area-inset-bottom, 0px))' }}>{children}<Button onPress={onDone} disabled={done.off} style={done.off ? { background: tint('white', 7), color: C.ink2 } : { background: color, color: ink }}>{done.text}</Button></div>
);

function Coach({ sheet, calm, on }) {
  const { id, name, line, drafts, atTwo, coaches, pushes, push, pushLine, plans, habits, opens, when, done } = sheet, low = useLowScreen(), size = low ? 224 : 312;
  const fact = (title, text) => <div><div style={SMALL}>{title}</div><div style={{ marginTop: 1, minHeight: 36, ...type(14, 18, 600) }}>{text}</div></div>;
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
          <div style={{ flex: 'none', padding: '14px 16px 0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>{fact('Drafts', drafts)}{fact('On a close call', atTwo)}</div>
            <Choices label="How hard it pushes" options={pushes} value={push} onPick={(next) => on.tune({ push: next })} height={44} size={13.5} radius={15} on={C.gold} onInk={C.onGold} style={{ marginTop: 8 }} />
            <div style={{ marginTop: 7, ...type(13, 17), color: C.ink2, textAlign: 'center' }}>{pushLine}<br /><span style={{ fontWeight: 600, color: C.ink }}>{plans}</span></div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 16 }}><h2 style={H2}>Two habits</h2><span style={SMALL}>Pick any two</span></div>
            <div role="group" aria-label="Two habits" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
              {habits.map((h) => (
                <button key={h.id} type="button" onClick={() => on.habit(h.id)} aria-pressed={h.on} style={{ minWidth: 0, minHeight: 67, padding: '8px 12px', borderRadius: 15, border: `1.5px solid ${h.on ? soft(C.gold, 75) : tint('white', 12)}`, background: h.on ? tint('gold', 12) : 'transparent', textAlign: 'left', cursor: 'pointer' }}>
                  <span style={{ display: 'block', ...type(13.5, 18, 700), color: h.on ? C.ink : C.ink2 }}>{h.name}</span><span style={{ display: 'block', ...type(12, 15), color: C.ink3 }}>{h.line}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Foot done={done} color={C.gold} ink={C.onGold} onDone={on.done}><div role="status" style={{ marginBottom: 10, ...type(13.5, 18), color: C.ink2, textAlign: 'center' }}>Your board opens with <span style={{ fontWeight: 700, color: C.ink }}>{opens}</span></div></Foot>
    </>
  );
}

const Picked = ({ on }) => <span aria-hidden="true" style={{ flex: 'none', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `2px solid ${on ? C.you : tint('white', 28)}`, background: on ? C.you : 'transparent', color: C.onYou }}>{on && <Check size={15} strokeWidth={3.4} />}</span>;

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
                {studied.map((symbol) => <span key={symbol} style={{ height: 24, padding: '0 9px', borderRadius: 8, background: tint('teal', 13), color: C.teal, fontFamily: MONO, ...type(12, 24, 700) }}>{symbol}</span>)}
              </span>
            </button>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 20, border: `1.5px solid ${tint('white', 8)}` }}>
            <span style={{ flex: 'none', width: 46, height: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 15, background: wash('white', 7), overflow: 'hidden' }}><Figure size={52} /></span>
            <span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(15.5, 20, 700), color: C.ink2 }}>{next.name}</span><span style={{ display: 'block', ...type(12.5, 16), color: C.ink3 }}>{next.line}</span></span>
          </div>
        </div>
      </div>
      <Foot done={done} color={C.you} ink={C.onYou} onDone={on.done} />
    </>
  );
}

const GROUNDS = {
  coach: `linear-gradient(168deg, ${C.mine} 0%, ${C.mineMid} 24%, ${C.ground} 46%)`,
  direction: `linear-gradient(168deg, ${wash('purple', 34)} 0%, ${wash('purple', 16)} 20%, ${C.ground} 42%)`,
};

/** @param {{ tune: Function, habit: Function, close: Function, done: Function }} on */
export default function LoadoutSheet({ facts, edit, calm = false, on }) {
  const coach = edit.what === 'coach';
  return (
    <Over label={coach ? 'Your coach' : 'Your direction'} onClose={on.close} calm={calm} background={GROUNDS[edit.what]}>
      {coach ? <Coach sheet={coachSheet(facts, edit)} calm={calm} on={on} /> : <Direction sheet={directionSheet(facts, edit)} on={on} />}
    </Over>
  );
}
