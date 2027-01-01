// src/components/Flagship/parts/Fuse.jsx
//
// A stock's day as a burning fuse: it runs toward the three bombs, or back
// toward a bust. The player's own stocks also show where the plan banks and
// where it gets out. The rival's fuse runs the other way, so the two meet.

import React from 'react';
import { C, glide, tint } from '../gameStyle';
import { onFuse } from '../model/faceModel';
import { BOMBS } from '../words';

const BOMB = <><circle cx="7" cy="10" r="4.8" fill="currentColor" /><path d="M10 6.4L12 4.4c.8-.9 1.7-.6 2.4-1.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>;

/** A small bomb on a line: lit once the stock has reached it. */
export function Bomb({ left, lit, size, middle, end = false }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" style={{ position: 'absolute', left: `${left}%`, top: middle - size * 0.62, marginLeft: -size * (end ? 0.62 : 0.44), color: lit ? C.gold : tint('ink-3', 78), filter: lit ? `drop-shadow(0 0 5px ${tint('gold', 90)})` : undefined, transition: glide('color') }}>{BOMB}</svg>
  );
}

export default function Fuse({ face, height = 18, bomb = 14, spark = 18 }) {
  const middle = height / 2, waiting = face.state === 'waiting', at = waiting ? 50 : onFuse(face.x);
  const burn = waiting ? tint('ink-3', 60) : face.x < 0 ? C.down : face.mine ? C.teal : C.rival;
  const mark = (days, tall, color) => <span style={{ position: 'absolute', left: `${onFuse(days)}%`, top: middle - tall / 2, width: 2.5, height: tall, marginLeft: -1.25, borderRadius: 1.25, background: color }} />;
  return (
    <span aria-hidden="true" style={{ position: 'relative', display: 'block', height, transform: face.mine ? undefined : 'scaleX(-1)' }}>
      <span style={{ position: 'absolute', left: 0, right: 0, top: middle - 2, height: 4, borderRadius: 2, background: tint('white', 13) }} />
      <span style={{ position: 'absolute', left: `${Math.min(50, at)}%`, width: `${Math.abs(at - 50)}%`, top: middle - 2, height: 4, borderRadius: 2, background: burn, transition: glide('left, width', 0.5) }} />
      {mark(0, 10, tint('white', 45))}
      {face.aims && mark(-face.aims.out, 10, C.out)}
      {face.aims && face.aims.bank !== null && mark(face.aims.bank, 14, C.bank)}
      <span style={{ position: 'absolute', left: `${at}%`, top: middle, width: spark, height: spark, margin: `${-spark / 2}px 0 0 ${-spark / 2}px`, borderRadius: '50%', background: `radial-gradient(circle, var(--ft-white) 0 24%, ${burn} 36%, transparent 68%)`, transition: glide('left', 0.5) }} />
      {BOMBS.map((b, n) => <Bomb key={b.name} left={onFuse(b.at)} lit={!waiting && n < face.hits} size={bomb} middle={middle} />)}
      {face.grew > 0 && <span key={face.hits} style={{ position: 'absolute', left: `${at}%`, top: middle, width: 44, height: 44, margin: '-22px 0 0 -22px', borderRadius: '50%', border: `3px solid ${C.gold}`, boxShadow: `0 0 22px ${tint('gold', 90)}`, opacity: 0, animation: 'fg-burst .9s ease-out both' }} />}
    </span>
  );
}
