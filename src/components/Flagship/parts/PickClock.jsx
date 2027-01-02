// src/components/Flagship/parts/PickClock.jsx
//
// How long the player has left for their own pick: a ring that empties, with
// the seconds in it.

import React from 'react';
import { DRAFT } from '../../../flagship/rules.js';
import { C, digits, tint } from '../gameStyle';

const WHOLE = DRAFT.pickMs / 1000;

export default function PickClock({ seconds, size = 48, style }) {
  const line = size / 12, r = (size - line) / 2 - 2, round = 2 * Math.PI * r, ring = { cx: size / 2, cy: size / 2, r, fill: 'none', strokeWidth: line };
  return (
    <span role="timer" aria-label={`${seconds} seconds left`} style={{ position: 'relative', flex: 'none', display: 'block', width: size, height: size, ...style }}>
      <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle {...ring} style={{ stroke: tint('white', 12) }} />
        <circle {...ring} strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - seconds / WHOLE)} style={{ stroke: C.you, transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...digits(size * 0.27, size * 0.4) }}>{seconds}s</span>
    </span>
  );
}
