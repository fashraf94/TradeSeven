// src/components/Flagship/parts/OurPlay.jsx
//
// One of the player's own stocks, played bolder or safer: who suggests it, on
// which pattern of its chart, what its plan would pay and cost, what it did
// before, and one button to do it. The team brings up to two of these when the
// score asks for it (../model/freeModel.js oursModel).

import React from 'react';
import { C, digits, glide, soft, tint, type } from '../gameStyle';
import { commas } from '../words';
import { Button } from './Buttons';
import { Figure } from './Figure';

const Points = ({ now, was, ink }) => (
  <span style={{ display: 'block', ...digits(13, 17, 700, -0.03), whiteSpace: 'nowrap', color: ink }}>{now}<span style={{ marginLeft: 7, fontSize: 12, fontWeight: 500, color: C.ink3 }}>was {was}</span></span>
);

export default function OurPlay({ play, coach, onSee, onPlay }) {
  const { symbol, by, on, role, pattern, win, lose, winWas, loseWas, ends, endsWas, text } = play;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, padding: '4px 10px 4px 6px', borderRadius: 18, border: `1.5px solid ${on ? C.you : tint('white', 12)}`, background: on ? soft(C.you, 12) : tint('white', 3), transition: glide('border-color, background', 0.2) }}>
      <button type="button" onClick={onSee} aria-label={`${by === 'shadow' ? 'Shadow' : 'Coach'} would play ${symbol}, ${commas(role, pattern)}: ${ends}. Before: ${endsWas}. See the plan`}
        style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, minHeight: 70, padding: 0, border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
        {by === 'shadow' ? <Figure size={44} style={{ margin: '-4px 0' }} /> : <Figure coach={coach} size={40} style={{ margin: '-2px 2px' }} />}
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}><span style={type(17, 21, 800, -0.02)}>{symbol}</span><span style={{ ...type(12.5, 16), color: C.ink2 }}>{role}</span></span>
          {pattern && <span style={{ display: 'block', ...type(12.5, 16, 600), color: C.ink2 }}>{pattern}</span>}
          <Points now={win} was={winWas} ink={C.bank} /><Points now={lose} was={loseWas} ink={C.out} />
        </span>
      </button>
      <Button kind="ghost" wide={false} onPress={onPlay} pressed={on} label={`${text}: ${symbol}`} style={{ flex: 'none', height: 44, padding: '0 13px', borderRadius: 13, borderColor: soft(C.you, 60), background: soft(C.you, 13) }} text={type(13.5, 18, 700)}>{text}</Button>
    </div>
  );
}
