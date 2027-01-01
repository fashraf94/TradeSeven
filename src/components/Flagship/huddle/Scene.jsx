// src/components/Flagship/huddle/Scene.jsx
//
// THE TEAM AROUND ONE STOCK: Shadow on the left, the coach on the right, the
// stock in the ring between them and the player in front. The ring fills as the
// stock moves toward its last bomb. When the player sides with one of the two,
// their mark walks over and that side's line lights up. On a wide screen the
// scene is larger, and before the week it holds the direction or the pick's
// clock instead of a stock.

import React from 'react';
import { C, WAY, glide, soft, tint, digits, type } from '../gameStyle';
import { Figure, YouMark } from '../parts/Figure';
import { useLowScreen } from '../parts/useMedia';
import { commas } from '../words';

/** Where everything stands, in px: the ring and the line beside it, each figure's size and place, the floor and the player's mark. */
const SHEET = { height: 214, ring: 106, top: 32, line: 82, shadow: [158, -22, 14], coach: [158, -18, 10], glow: 104, floor: 176, you: 48, foot: 10 };
const DOCKED = { height: 254, ring: 118, top: 40, line: 94, shadow: [198, -36, 6], coach: [190, -15, 6], glow: 116, floor: 214, you: 50, foot: 14 };
const TINTS = { gold: C.gold, you: C.you, teal: C.teal, shadow: C.teal, coach: C.coach, both: C.ink, rival: C.rival, pewter: C.pewter };
/** Nothing has happened around these yet, so the ring glows only faintly. */
const FAINT = ['teal', 'rival', 'pewter'];
/** The glow behind each figure reaches out to the sheet's own edge. */
const SHEET_PAD = 16;
const glowAt = ({ glow, floor }) => `radial-gradient(33% ${glow}px at 21% ${glow}px, ${tint('teal', 26)}, transparent), radial-gradient(33% ${glow}px at 79% ${glow}px, ${tint('gold', 22)}, transparent), radial-gradient(33% 28px at 50% ${floor}px, ${tint('purple', 32)}, transparent)`;
const Floor = ({ at, width, height, strength }) => <span style={{ position: 'absolute', left: `${50 - width / 2}%`, top: at - height / 2, width: `${width}%`, height, borderRadius: '50%', border: `1.5px solid ${tint('white', strength)}` }} />;

/** The dotted line from a figure to the stock. Both are bright while they ask for the player, and after that only the side that has it. */
function Line({ who, scene: { side, calls }, at }) {
  const left = who === 'shadow', taken = side === who || side === 'both';
  return (
    <svg aria-hidden="true" viewBox="0 0 42 12" style={{ position: 'absolute', top: at.line, [left ? 'right' : 'left']: `calc(50% + ${at.ring / 2 - 4}px)`, width: 42, height: 12, overflow: 'visible', color: left ? C.shadow : C.coach, opacity: calls || taken ? 1 : side ? 0.22 : 0.7, transition: glide('opacity') }}>
      <path d={left ? 'M0 10C18 10 26 4 42 2' : 'M42 10C24 10 16 4 0 2'} fill="none" stroke="currentColor" strokeWidth={taken ? 4 : 2.4} strokeLinecap="round" strokeDasharray="3 13" style={{ animation: 'fg-flow 2.2s linear infinite' }} />
    </svg>
  );
}

const ROUND = 2 * Math.PI * 46;
/** The ring opens the plan of the stock in it. Without one, or beside its open page, it only shows. In the draft it counts the seconds of the player's pick. */
function Ring({ scene, at, onSee, children }) {
  const { symbol, move, fill, tint: name, seconds, see = 'See the plan for' } = scene, color = TINTS[name], Box = onSee ? 'button' : 'div', press = onSee ? { type: 'button', onClick: onSee, 'aria-label': commas(`${see} ${symbol}`, move.text) } : seconds !== undefined ? { role: 'timer', 'aria-label': `${seconds} seconds left` } : null;
  return (
    <Box {...press} style={{ position: 'absolute', left: '50%', top: at.top, width: at.ring, height: at.ring, marginLeft: -at.ring / 2, padding: 0, border: 0, borderRadius: '50%', background: `radial-gradient(circle at 50% 38%, ${C.card} 0%, ${C.panel} 72%)`, boxShadow: `0 0 44px ${soft(color, FAINT.includes(name) ? 16 : 38)}`, cursor: onSee ? 'pointer' : undefined, transition: glide('box-shadow') }}>
      <svg aria-hidden="true" viewBox="0 0 106 106" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)', color }}>
        <circle cx="53" cy="53" r="46" fill="none" strokeWidth="5" style={{ stroke: tint('white', 13) }} />
        {fill > 0 && <circle cx="53" cy="53" r="46" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray={ROUND} style={{ strokeDashoffset: ROUND * (1 - fill), transition: glide('stroke-dashoffset', 0.6) }} />}
      </svg>
      <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {children || <><span style={type(at.ring > 110 ? 28 : 25, at.ring > 110 ? 30 : 27, 800, -0.03)}>{symbol}</span><span style={{ ...digits(13, 17), color: WAY[move.way] }}>{move.text}</span></>}
      </span>
    </Box>
  );
}

/**
 * @param {Object} o
 * @param {Object} o.scene { symbol, move: { text, way }, fill 0 to 1, tint, side, byYou, calls, see } (model/huddleModel.js), and in the draft { turn, away, seconds } (model/draftModel.js): `calls` = they ask for the player, `see` = what a tap on the stock does when it has no plan to show, `turn` = the player's own pick, `away` = nothing here waits for them
 * @param {boolean} [o.docked] the larger one of a wide screen
 * @param {(() => void)|null} [o.onSee] opens the plan of the stock in the ring
 * @param {React.ReactNode} [o.children] what the ring holds instead of a stock
 */
export default function Scene({ scene, coach, moods = {}, calm, docked = false, onSee = null, children }) {
  const low = useLowScreen(), { side, byYou, calls, turn, away } = scene, at = docked && !low ? DOCKED : SHEET, place = ([, x, y], edge) => ({ position: 'absolute', [edge]: x, top: y });
  return (
    <div style={{ position: 'relative', flex: 'none', height: at.height }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: `0 -${SHEET_PAD}px`, background: glowAt(at) }} />
      <div aria-hidden="true"><Floor at={at.floor} width={71.5} height={56} strength={17} /><Floor at={at.floor} width={47} height={36} strength={10} /></div>
      <Line who="shadow" scene={scene} at={at} /><Line who="coach" scene={scene} at={at} />
      <Figure size={at.shadow[0]} alive calm={calm} mood={moods.shadow} label="Shadow" style={place(at.shadow, 'left')} />
      <Figure coach={coach} size={at.coach[0]} alive calm={calm} mood={moods.coach} label="Your coach" style={place(at.coach, 'right')} />
      <Ring scene={scene} at={at} onSee={onSee}>{children}</Ring>
      <div style={{ position: 'absolute', left: byYou ? (side === 'shadow' ? '30%' : '70%') : '50%', bottom: at.foot, width: at.you, height: at.you, marginLeft: -at.you / 2, borderRadius: '50%', opacity: away || (side && !byYou) ? 0.35 : 1, boxShadow: `0 0 26px ${tint('purple', 50)}`, animation: calls || turn ? 'fg-call 1.6s ease-in-out infinite' : undefined, transition: `${glide('left', 0.55)}, ${glide('opacity')}`, pointerEvents: 'none' }}><YouMark size={at.you} /></div>
    </div>
  );
}
