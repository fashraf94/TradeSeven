// src/components/Flagship/huddle/Talk.jsx
//
// HOW THE TEAM TALKS in the Huddle, under the scene: one headline, what each
// agent says under its own figure, the player's own words beside them, and
// what can be done about the stock.

import React from 'react';
import { C, HIDDEN, WAY, digits, glide, soft, type, wash } from '../gameStyle';
import ActionButton from '../parts/ActionButton';
import { Button } from '../parts/Buttons';
import { YouMark } from '../parts/Figure';

/** What it is about, and one line more. `said` reads it out when it changes. */
export const Headline = ({ title, line, ink = C.ink, said = false }) => (
  <div role={said ? 'status' : undefined} style={{ padding: '0 6px', textAlign: 'center' }}>
    <h2 style={{ margin: 0, ...type(24, 29, 800, -0.03), color: ink, transition: glide('color', 0.3) }}>{title}</h2>
    <div style={{ marginTop: 3, ...type(14, 19), color: C.ink2, textWrap: 'balance' }}>{line}</div>
  </div>
);

const VOICES = {
  shadow: { name: 'Shadow', ink: C.shadow, ground: wash('teal', 11), tip: { left: 58 } },
  coach: { name: 'Coach', ink: C.coach, ground: wash('gold', 12), tip: { right: 58 } },
};

/** What one agent says, as a speech bubble under its figure. While they are split it is the button that sides with it. */
function Bubble({ who, says: { verdict, line, worth }, onSide }) {
  const { name, ink, ground, tip } = VOICES[who], edge = `1.5px solid ${soft(ink, onSide ? 60 : 30)}`;
  const box = { position: 'relative', minWidth: 0, minHeight: onSide ? 136 : 88, padding: '11px 12px 12px', borderRadius: 20, border: edge, background: ground, textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' };
  const words = (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', ...tip, top: -8, width: 14, height: 14, borderLeft: edge, borderTop: edge, background: ground, transform: 'rotate(45deg)', borderRadius: '3px 0 0 0' }} />
      <span style={{ ...type(12.5, 16, 700), color: ink }}>{onSide && <span style={HIDDEN}>Side with </span>}{name}<span style={HIDDEN}>: </span></span>
      <span style={{ marginTop: 3, ...type(18, 23, 800, -0.02) }}>{verdict}<span style={HIDDEN}>. </span></span>
      {worth && <span style={{ marginTop: 2, ...digits(12.5, 16), color: ink }}>{worth}<span style={HIDDEN}>. </span></span>}
      <span style={{ marginTop: 4, ...type(13, 17), color: C.ink2 }}>{line}</span>
    </>
  );
  return onSide ? <button type="button" onClick={onSide} style={{ ...box, boxShadow: `0 0 26px ${soft(ink, 20)}`, cursor: 'pointer' }}>{words}</button> : <div style={box}>{words}</div>;
}

/** Both of them. `onSide` makes each one the button that sides with it, as long as it has an answer (`how`). */
export const Bubbles = ({ shadow, coach, onSide = null }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 16 }}>
    <Bubble who="shadow" says={shadow} onSide={onSide && shadow.how ? () => onSide('shadow') : null} /><Bubble who="coach" says={coach} onSide={onSide && coach.how ? () => onSide('coach') : null} />
  </div>
);

/** The player's own words about a stock, beside the two opinions. It opens everything on file about it. */
export function NoteRow({ note, onSee }) {
  return (
    <button type="button" onClick={onSee} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 50, marginTop: 8, padding: '6px 12px 6px 8px', borderRadius: 18, border: `1.5px solid ${soft(C.you, 42)}`, background: wash('purple', 19), textAlign: 'left', cursor: 'pointer' }}>
      <YouMark size={34} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', ...type(12.5, 16, 700), color: C.you }}>{note.label}</span><span style={{ display: 'block', ...type(13.5, 17) }}>{note.text}</span></span>
      <span style={{ flex: 'none', ...type(17, 22, 800, -0.02), color: WAY[note.way] }}>{note.worthText}</span>
    </button>
  );
}

/** What the player can do about the stock on the screen beside the Huddle. */
export function AboutActions({ about: { symbol, see, actions, back }, on }) {
  const button = { marginTop: 12, height: 50, borderRadius: 16 };
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 8 }}>
        {see && <Button kind="see" onPress={() => on.see(symbol)} label={`${see}, ${symbol}`} style={{ ...button, width: 'auto', flex: '1 1 126px' }}>{see}</Button>}
        {actions.map((action) => <ActionButton key={action.id} action={action} onAct={(id) => on.act(id, symbol)} style={{ ...button, flex: '1.4 1 150px' }} />)}
      </div>
      {back && <Button onPress={on.back} style={{ marginTop: 12, background: C.gold, color: C.onGold }}>{back}</Button>}
    </>
  );
}
