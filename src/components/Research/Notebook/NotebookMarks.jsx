// src/components/Research/Notebook/NotebookMarks.jsx
//
// The notebook's small drawings: a shelf's shape, the icons of its buttons, and the figure of whoever wrote a note.
//   - The app's own figures of the two agents need their engine, so they are handed in (`figures`), and this folder never loads it. Without
//     them each agent has a mark of its own here.

import React, { useId } from 'react';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { NB, SHELF_LOOK, tint } from './notebookTheme.js';

/** A dot, a diamond or a square: filled for a note, hollow for one that stopped holding or is not found yet. */
export function Shape({ shape, size = 9, ink, hollow = false, style = null }) {
  const side = shape === 'dot' ? size : size - 1;
  return (
    <span
      aria-hidden="true"
      data-notebook-shape={hollow ? `${shape} hollow` : shape}
      style={{
        display: 'block', flex: 'none', boxSizing: 'border-box', width: side, height: side, borderRadius: shape === 'dot' ? '50%' : 2.5,
        background: hollow ? 'transparent' : ink, border: hollow ? `1.6px solid ${ink}` : 0, transform: shape === 'diamond' ? 'rotate(45deg)' : 'none', ...style,
      }}
    />
  );
}

/* name: [width, height, path, filled] */
const ICONS = Object.freeze({
  back: [8, 13, 'M6.5 1.5l-5 5 5 5', false],
  on: [8, 13, 'M1.5 1.5l5 5-5 5', false],
  play: [10, 12, 'M1 1l8 5-8 5z', true],
  stop: [10, 10, 'M1 1h8v8H1z', true],
  plus: [12, 12, 'M6 1v10M1 6h10', false],
  close: [16, 16, 'M3 3l10 10M13 3L3 13', false],
  film: [16, 14, 'M1.5 1h13v12h-13zM5 1v12M11 1v12M1.5 5H5M1.5 9H5M11 5h3.5M11 9h3.5', false],
});

export function Icon({ name, scale = 1 }) {
  const [w, h, d, filled] = ICONS[name];
  return (
    <svg aria-hidden="true" width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', flex: 'none' }}>
      <path d={d} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'film' ? 1.4 : 1.9} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const inRing = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', borderRadius: '50%' };

/** Who wrote a note: the research agent, the archetype, the Film Room, or the player. */
export function Figure({ by, size, figures = null }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const given = figures?.[by];
  const box = { flex: 'none', width: size, height: size };
  if (given) return <span aria-hidden="true" data-notebook-figure={by} style={{ ...box, display: 'block' }}>{given(size)}</span>;
  if (by === 'filmRoom' || by === 'player') {
    return (
      <span aria-hidden="true" data-notebook-figure={by} style={{ ...inRing, ...box, border: `2px solid ${NB.violet}`, background: tint(NB.violet, 14), color: NB.ink }}>
        {by === 'filmRoom' ? <Icon name="film" scale={size / 36} /> : <span style={{ fontSize: size * 0.31, lineHeight: 1, fontWeight: 800 }}>{COPY.you}</span>}
      </span>
    );
  }
  const { ink } = SHELF_LOOK[by === 'archetype' ? 'habits' : 'company'];
  return (
    <svg aria-hidden="true" data-notebook-figure={by} width={size} height={size} viewBox="0 0 40 40" style={{ ...box, display: 'block' }}>
      <defs>
        <radialGradient id={`nb-${id}`}>
          <stop offset="0" style={{ stopColor: NB.ink, stopOpacity: 1 }} />
          <stop offset=".22" style={{ stopColor: ink, stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: ink, stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      {by === 'archetype' ? <path d="M20 3.5L36.5 20 20 36.5 3.5 20z" style={{ fill: tint(ink, 12), stroke: ink, strokeWidth: 2, strokeLinejoin: 'round' }} /> : null}
      <circle cx="20" cy="20" r={by === 'archetype' ? 12 : 18} style={{ fill: `url(#nb-${id})` }} />
    </svg>
  );
}
