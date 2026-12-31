// src/components/Flagship/parts/Direction.jsx
//
// The player's direction as a small mark: which of their directions the team
// drafts in this week, and which stocks fit it.

import React from 'react';
import { Compass, Shield, ShoppingBag, Zap } from 'lucide-react';
import { C } from '../gameStyle';

const MARKS = { power: Zap, shop: ShoppingBag, steady: Shield };

export function DirectionMark({ id, size = 18, label, style }) {
  const Mark = MARKS[id] || Compass;
  return <Mark size={size} strokeWidth={2.2} fill="currentColor" fillOpacity={0.35} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ flex: 'none', color: C.you, ...style }} />;
}
