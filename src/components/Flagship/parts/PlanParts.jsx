// src/components/Flagship/parts/PlanParts.jsx
//
// A plan drawn small: how bold it is, one line of it, the way between its two
// prices, and the three styles to pick from. All of it reads one picture
// (../model/planModel.js drawPlan).

import React from 'react';
import { STYLES } from '../../../flagship/rules.js';
import { C, MONO, digits, figures, glide, tint, type } from '../gameStyle';
import { STYLE_IDS } from '../model/planModel';
import { Choices } from './Buttons';
import { Bomb } from './Fuse';

/** How bold a plan is: three small bars, as many lit as it is bold. */
export function Boldness({ level, color = C.ink, height = 11 }) {
  return (
    <span aria-hidden="true" style={{ flex: 'none', display: 'inline-flex', alignItems: 'flex-end', gap: 2, height }}>
      {[0.45, 0.72, 1].map((part, n) => <span key={part} style={{ width: 3, height: Math.round(height * part), borderRadius: 1, background: n <= level ? color : tint('white', 22) }} />)}
    </span>
  );
}

/** The ground of a plan's line: red up to its start, green after it. */
const ground = (zero, [a, b, c, d]) => `linear-gradient(90deg, ${tint('neg', a)} 0%, ${tint('neg', b)} ${zero}%, ${tint('pos', c)} ${zero}%, ${tint('pos', d)} 100%)`;
const liveInk = (plan) => (plan.rising ? C.teal : C.out);
/** The points at a plan's two ends. Once it is over the one it did not reach goes quiet. */
const endInk = ({ off }) => ({ lose: off.lose ? C.ink3 : C.out, win: off.win ? C.ink3 : C.bank });

/** A plan on one line: what it costs if it fails, what it pays if it works, and where the stock is between the two. */
export function PlanLine({ plan, size = 12, height = 6, gap = 8 }) {
  const bead = height + 4, ink = endInk(plan);
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap, width: '100%', ...digits(size, size + 4, 700, -0.03), whiteSpace: 'nowrap' }}>
      <span style={{ flex: 'none', color: ink.lose }}>{plan.lose}</span>
      <span aria-hidden="true" style={{ position: 'relative', flex: 1, minWidth: 0, height, borderRadius: height / 2, background: ground(plan.zero, [55, 30, 24, 55]) }}>
        <span style={{ position: 'absolute', left: `${plan.zero}%`, top: -height / 2, width: 2, height: height * 2, marginLeft: -1, borderRadius: 1, background: C.ink }} />
        {plan.bead !== null && <span style={{ position: 'absolute', left: `${plan.bead}%`, top: '50%', width: bead, height: bead, margin: `${-bead / 2}px 0 0 ${-bead / 2}px`, borderRadius: '50%', background: liveInk(plan), boxShadow: `0 0 0 2px ${C.panel}`, transition: glide('left', 0.5) }} />}
      </span>
      <span style={{ flex: 'none', color: ink.win }}>{plan.win}</span>
    </span>
  );
}

/** The way from the get-out price to the bank price, with the start, the bombs on it and where the stock is now. */
export function PlanBar({ plan, height = 12, bomb = 17 }) {
  const middle = height / 2, bead = height + 6, ink = liveInk(plan), at = plan.bead;
  return (
    <span aria-hidden="true" style={{ position: 'relative', display: 'block', height, borderRadius: middle, background: ground(plan.zero, [50, 20, 16, 46]) }}>
      {at !== null && <span style={{ position: 'absolute', left: `${Math.min(plan.zero, at)}%`, width: `${Math.abs(at - plan.zero)}%`, top: 0, height, background: ink, opacity: 0.85, transition: glide('left, width') }} />}
      {plan.bombs.map((b) => <Bomb key={b.left} left={b.left} lit={b.lit} size={bomb} middle={middle} />)}
      {plan.bank !== null && <Bomb left={100} lit size={bomb} middle={middle} end />}
      <span style={{ position: 'absolute', left: `${plan.zero}%`, top: -5, width: 3, height: height + 10, marginLeft: -1.5, borderRadius: 1.5, background: C.ink }} />
      {at !== null && <span style={{ position: 'absolute', left: `${at}%`, top: middle, width: bead, height: bead, margin: `${-bead / 2}px 0 0 ${-bead / 2}px`, borderRadius: '50%', border: `4px solid ${ink}`, background: C.white, boxShadow: `0 0 14px ${ink}`, transition: glide('left') }} />}
    </span>
  );
}

/** The plan of one of the player's own stocks where it is tapped: whose day, the pattern it rests on, its line, how bold, and from when a change counts (model/sheetModel.js). */
export function PlanInPlay({ plan, size = 14, gap = 11, onStyle, style }) {
  const about = [plan.when, plan.rests].filter(Boolean).join(' \u00b7 ');
  return (
    <div style={style}>
      {about && <div style={{ marginBottom: 5, ...type(12.5, 16, 600), color: C.ink2 }}>{about}</div>}
      <PlanLine plan={plan} size={size} height={7} gap={gap} />
      {plan.canChange && <div style={{ marginTop: 11 }}><StylePicker value={plan.picked} onPick={onStyle} />{plan.from && <div style={{ marginTop: 6, ...type(12.5, 17), color: C.ink2 }}>{plan.from}</div>}</div>}
    </div>
  );
}

/** A plan on a card: its points at both ends, the way between them, and the two prices under it. */
export function PlanCard({ plan, size = 23, height = 10, bomb = 15 }) {
  const ink = endInk(plan), end = (points, color) => <span style={{ ...type(size, size + 3, 800, -0.035), ...figures, color }}>{points}</span>;
  const price = (words, value) => <span>{words} <span style={{ fontFamily: MONO, fontWeight: 600, letterSpacing: '-0.02em' }}>{value}</span></span>;
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr) auto', alignItems: 'center', gap: 14 }}>{end(plan.lose, ink.lose)}<PlanBar plan={plan} height={height} bomb={bomb} />{end(plan.win, ink.win)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3, ...type(12.5, 16), color: C.ink2 }}>{price('Out at', plan.out)}{plan.bank !== null && price('Bank at', plan.bank)}</div>
    </div>
  );
}

/** No plan yet: an empty line, with a light running through it while somebody writes one. */
export function EmptyPlan({ height = 12, working = false }) {
  return (
    <span aria-hidden="true" style={{ position: 'relative', display: 'block', height, borderRadius: height / 2, border: `1.5px dashed ${tint('white', 24)}`, overflow: 'hidden' }}>
      {working && <span style={{ position: 'absolute', inset: 0, width: '45%', borderRadius: height / 2, background: `linear-gradient(90deg, ${tint('teal', 0)}, ${tint('teal', 80)})`, animation: 'fg-seek 1s ease-in-out infinite alternate' }} />}
    </span>
  );
}

/** Safe, Balanced, Bold on one line: a plan changed without leaving the screen you are on. */
export function StylePicker({ value, onPick, height = 42, label = 'How bold the plan is' }) {
  return <Choices label={label} value={value} onPick={onPick} height={height} size={13.5} radius={14} on={C.you} onInk={C.onYou} options={STYLE_IDS.map((id, level) => ({ id, label: STYLES[id].label, before: (ink) => <Boldness level={level} color={ink} /> }))} />;
}
