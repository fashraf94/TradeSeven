// src/components/Flagship/parts/Voice.jsx
//
// One voice with room to speak: the figure on the left, what it is about over
// it, the verdict, and the words behind it. Shadow, the coach and the player's
// own notes all read this way.

import React from 'react';
import { C, EYEBROW, META, digits, type } from '../gameStyle';
import { Figure, YouMark } from './Figure';

/** The small capitals over a part of a page, with a few words at the end of the line. */
export function Heading({ children, ink = C.ink3, side, sideInk, size, style }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, ...style }}>
      <span style={{ ...EYEBROW, ...(size ? { fontSize: size } : null), color: ink }}>{children}</span>
      {side && <span style={{ ...META, ...(sideInk ? { color: sideInk } : null) }}>{side}</span>}
    </div>
  );
}

/** @param {'shadow'|'coach'|'you'} who */
export default function Voice({ who, coach, title, side, verdict, words, worth, worthInk, children, style }) {
  const ink = { shadow: C.shadow, coach: C.coach, you: C.you }[who];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr)', gap: '0 12px', marginTop: 20, ...style }}>
      {who === 'shadow' ? <Figure size={50} style={{ margin: '-6px 0 0 -7px' }} /> : who === 'coach' ? <Figure coach={coach} size={46} style={{ margin: '-4px 0 0 -5px' }} /> : <YouMark size={36} style={{ marginLeft: 2 }} />}
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ ...EYEBROW, color: ink }}>{title}</span>
          {side && <span style={META}>{side}</span>}
          {worth && <span style={{ ...digits(13, 14), color: worthInk }}>{worth}</span>}
        </div>
        {verdict && <div style={{ marginTop: 4, ...type(16, 21, 700, -0.01) }}>{verdict}</div>}
        <div style={{ marginTop: verdict ? 1 : 4, ...type(14.5, 20), fontStyle: 'italic' }}>{'\u201c'}{words}{'\u201d'}</div>
        {children}
      </div>
    </div>
  );
}
