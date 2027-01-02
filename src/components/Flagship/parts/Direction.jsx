// src/components/Flagship/parts/Direction.jsx
//
// The player's direction as a small mark: which of their directions the team
// drafts in this week, and which stocks fit it.

import React from 'react';
import { Check, Compass, Shield, ShoppingBag, Zap } from 'lucide-react';
import { C, MONO, tint, type, wash } from '../gameStyle';

/** The violet tile an idea stands on. */
export const Tile = ({ size, glow = false, children }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: size / 3, background: `linear-gradient(150deg, ${tint('purple', 88)}, ${wash('purple', 50)})`, boxShadow: glow ? `0 0 26px ${tint('purple', 45)}` : undefined, color: C.ink }}>{children}</span>
);

const MARKS = { power: Zap, shop: ShoppingBag, steady: Shield };

export function DirectionMark({ id, size = 18, label, style }) {
  const Mark = MARKS[id] || Compass;
  return <Mark size={size} strokeWidth={2.2} fill="currentColor" fillOpacity={0.35} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ flex: 'none', color: C.you, ...style }} />;
}

/** Whether it is the one the team drafts in. */
export const Picked = ({ on, size = 24 }) => <span aria-hidden="true" style={{ flex: 'none', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `2px solid ${on ? C.you : tint('white', 28)}`, background: on ? C.you : 'transparent', color: C.onYou }}>{on && <Check size={size * 0.625} strokeWidth={3.4} />}</span>;

/** What Shadow studied for it. */
export const Studied = ({ symbols, height = 24, size = 12 }) => symbols.map((symbol) => <span key={symbol} style={{ height, padding: '0 9px', borderRadius: Math.round(height / 3), background: tint('teal', 13), color: C.teal, fontFamily: MONO, ...type(size, height, 700) }}>{symbol}</span>);
