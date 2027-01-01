// src/components/Flagship/huddle/Scene.jsx
//
// THE TEAM AROUND ONE STOCK: Shadow on the left, the coach on the right, the
// stock in the ring between them and the player in front. The ring fills as the
// stock moves toward its last bomb. When the player sides with one of the two,
// their mark walks over and that side's line lights up.

import React from 'react';
import { C, glide, soft, tint, digits, type } from '../gameStyle';
import { Figure, YouMark } from '../parts/Figure';

const HEIGHT = 214, RING = 106, FIGURE = 158;
const TINTS = { gold: C.gold, you: C.you, teal: C.teal };
/** The glow behind each figure, out to the sheet's own edge, and the floor they stand around. */
const SHEET_PAD = 16;
const GLOW = `radial-gradient(33% 104px at 21% 104px, ${tint('teal', 26)}, transparent), radial-gradient(33% 104px at 79% 104px, ${tint('gold', 22)}, transparent), radial-gradient(33% 28px at 50% 176px, ${tint('purple', 32)}, transparent)`;
const floor = (width, height, strength) => <span style={{ position: 'absolute', left: `${50 - width / 2}%`, top: 176 - height / 2, width: `${width}%`, height, borderRadius: '50%', border: `1.5px solid ${tint('white', strength)}` }} />;

/** The dotted line from a figure to the stock. Both are bright while they ask for the player, and after that only the side the player took. */
function Line({ who, scene: { side, calls } }) {
  const left = who === 'shadow', taken = side === who;
  return (
    <svg aria-hidden="true" viewBox="0 0 42 12" style={{ position: 'absolute', top: 82, [left ? 'right' : 'left']: 'calc(50% + 49px)', width: 42, height: 12, overflow: 'visible', color: left ? C.shadow : C.coach, opacity: calls || taken ? 1 : side ? 0.22 : 0.7, transition: glide('opacity') }}>
      <path d={left ? 'M0 10C18 10 26 4 42 2' : 'M42 10C24 10 16 4 0 2'} fill="none" stroke="currentColor" strokeWidth={taken ? 4 : 2.4} strokeLinecap="round" strokeDasharray="3 13" style={{ animation: 'fg-flow 2.2s linear infinite' }} />
    </svg>
  );
}

const ROUND = 2 * Math.PI * 46;
function Ring({ scene, onSee }) {
  const { symbol, move, fill, tint: name } = scene, color = TINTS[name];
  return (
    <button type="button" onClick={onSee} aria-label={`See the plan for ${symbol}, ${move.text}`} style={{ position: 'absolute', left: '50%', top: 32, width: RING, height: RING, marginLeft: -RING / 2, padding: 0, border: 0, borderRadius: '50%', background: `radial-gradient(circle at 50% 38%, ${C.card} 0%, ${C.panel} 72%)`, boxShadow: `0 0 44px ${soft(color, name === 'teal' ? 16 : 38)}`, cursor: 'pointer', transition: glide('box-shadow') }}>
      <svg aria-hidden="true" viewBox="0 0 106 106" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)', color }}>
        <circle cx="53" cy="53" r="46" fill="none" strokeWidth="5" style={{ stroke: tint('white', 13) }} />
        {fill > 0 && <circle cx="53" cy="53" r="46" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray={ROUND} style={{ strokeDashoffset: ROUND * (1 - fill), transition: glide('stroke-dashoffset', 0.6) }} />}
      </svg>
      <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={type(25, 27, 800, -0.03)}>{symbol}</span>
        <span style={{ ...digits(13, 17), color: move.way > 0 ? C.up : move.way < 0 ? C.down : C.ink2 }}>{move.text}</span>
      </span>
    </button>
  );
}

export default function Scene({ scene, coach, moods = {}, calm, onSee }) {
  const { side, byYou, calls } = scene;
  return (
    <div style={{ position: 'relative', height: HEIGHT }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: `0 -${SHEET_PAD}px`, background: GLOW }} />
      <div aria-hidden="true">{floor(71.5, 56, 17)}{floor(47, 36, 10)}</div>
      <Line who="shadow" scene={scene} /><Line who="coach" scene={scene} />
      <Figure size={FIGURE} alive calm={calm} mood={moods.shadow} label="Shadow" style={{ position: 'absolute', left: -22, top: 14 }} />
      <Figure coach={coach} size={FIGURE} alive calm={calm} mood={moods.coach} label="Your coach" style={{ position: 'absolute', right: -18, top: 10 }} />
      <Ring scene={scene} onSee={onSee} />
      <div style={{ position: 'absolute', left: byYou ? (side === 'shadow' ? '30%' : '70%') : '50%', bottom: 10, width: 48, height: 48, marginLeft: -24, borderRadius: '50%', opacity: side && !byYou ? 0.35 : 1, boxShadow: `0 0 26px ${tint('purple', 50)}`, animation: calls ? 'fg-call 1.6s ease-in-out infinite' : undefined, transition: `${glide('left', 0.55)}, ${glide('opacity')}`, pointerEvents: 'none' }}><YouMark size={48} /></div>
    </div>
  );
}
