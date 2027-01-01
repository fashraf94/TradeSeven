// src/components/Flagship/HuddleButton.jsx
//
// THE TEAM, always one tap away: a button above the app's bar with one line
// from Shadow or the coach that fits the screen. It turns gold and shows a 1
// when they need the player.

import React from 'react';
import { ChevronUp } from 'lucide-react';
import { AWAY, C, LAYER, TWO_LINES, inkOf, tint, type } from './gameStyle';
import { Figure } from './parts/Figure';

/** How large the mark is, in px. */
const MARK = 74, part = (share) => Math.round(MARK * share);
/** Shadow and the coach together in one round frame. */
function TeamMark({ coach, split = false, needs = false, style }) {
  return (
    <span aria-hidden="true" style={{ position: 'relative', flex: 'none', display: 'block', width: MARK, height: MARK, ...style }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `2.5px solid ${split ? C.gold : tint('teal', 60)}`, background: `linear-gradient(100deg, ${C.shadowSide} 0%, ${C.panel} 48%, ${C.coachSide} 100%)`, boxShadow: split ? `0 0 26px ${tint('gold', 70)}` : `0 0 20px ${tint('teal', 30)}`, overflow: 'hidden' }}>
        <Figure size={part(0.76)} style={{ position: 'absolute', left: -part(0.1), top: part(0.09) }} />
        <Figure coach={coach} size={part(0.68)} style={{ position: 'absolute', right: -part(0.07), top: part(0.13) }} />
      </span>
      {needs && <span style={{ position: 'absolute', left: 55, top: -1, width: 22, height: 22, borderRadius: '50%', border: `2.5px solid ${C.panel}`, background: C.gold, color: C.onGold, ...type(12, 17, 800), textAlign: 'center' }}>1</span>}
    </span>
  );
}

/** @param {boolean} [o.away] out of sight while the Huddle itself is open; the keyboard comes back to it when that closes */
export default function HuddleButton({ line, coach, away = false, onOpen }) {
  const { who, name, text, split, needs } = line, ink = split ? C.gold : who === 'both' ? C.mineInk : inkOf(who);
  return (
    <button type="button" onClick={onOpen} aria-label={`Huddle. ${name}: ${text}${needs ? ' They need you.' : ''}`}
      style={{ position: 'absolute', zIndex: LAYER.bar, left: 10, right: 10, bottom: 10, height: 58, padding: '0 15px 0 80px', borderRadius: 29, border: `1.5px solid ${split ? C.gold : tint('white', 20)}`, background: `linear-gradient(98deg, ${C.shadowSide} 0%, ${C.sheet} 44%, ${split ? C.coachSide : C.coachDim} 100%)`, boxShadow: `0 -6px 26px ${C.drop}`, display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', cursor: 'pointer', ...(away && AWAY), animation: needs && !away ? 'fg-need 1.7s ease-in-out infinite' : undefined }}>
      <TeamMark coach={coach} split={split} needs={needs} style={{ position: 'absolute', left: -4, top: -11 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
          <span style={type(13, 17, 800, -0.01)}>Huddle</span><span style={{ ...type(12, 17, 700), color: ink }}>{name}</span>
        </span>
        <span style={{ marginTop: 1, ...type(13.5, 17, 600, -0.01), color: C.ink, ...TWO_LINES }}>{text}</span>
      </span>
      <ChevronUp aria-hidden="true" size={18} strokeWidth={2.6} style={{ flex: 'none', color: split ? C.gold : C.ink2 }} />
    </button>
  );
}
