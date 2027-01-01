// src/components/Flagship/parts/Figure.jsx
//
// WHO IS SPEAKING. Shadow and the coach are the app's own agent figures
// (src/components/AgentForm): Shadow bare, the coach in its archetype's armor,
// a rival's coach in copper and turned the other way, the other teams' in
// pewter. The player is a ring with the word "You".

import React, { useContext, useState } from 'react';
import AgentForm from '../../AgentForm/AgentForm';
import { UNLIT, hasWebGL } from '../../AgentForm/agentFormSpec';
import { C, type, wash } from '../gameStyle';
import { Covered } from './frame';

const ALLEGIANCE = { you: 'player', rival: 'opponent', other: UNLIT };

/**
 * @param {Object} o
 * @param {string|null} [o.coach] the coach's archetype; none = Shadow
 * @param {number} o.size
 * @param {'you'|'rival'|'other'} [o.owner] whose agent it is
 * @param {boolean} [o.alive] moves, where it is large and stands on its own; the rest are pictures
 * @param {string} [o.mood] one of AgentForm's moods
 * @param {string|null} [o.label] what a screen reader says; the default is nothing, since the name stands beside it
 */
export function Figure({ coach = null, size, owner = 'you', alive = false, calm = false, mood = 'idle', label = null, style }) {
  // hidden until the figure has drawn itself, so its placeholder never flashes
  const [drawn, setDrawn] = useState(() => !hasWebGL()), covered = useContext(Covered);
  return (
    <span style={{ display: 'block', flex: 'none', width: size, height: size, visibility: drawn ? undefined : 'hidden', pointerEvents: 'none', ...style }}>
      <AgentForm archetype={coach || undefined} size={size} mood={mood} allegiance={ALLEGIANCE[owner]} rate={alive && !calm ? 'half' : 'still'} paused={alive && covered} reducedMotion={calm} bloom="css" batched label={label} onStatus={() => setDrawn(true)} />
    </span>
  );
}

export function YouMark({ size, style }) {
  return (
    <span aria-hidden="true" style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: size, height: size, borderRadius: '50%', border: `2px solid ${C.you}`, background: wash('purple', 26), color: C.ink, ...type(Math.max(10, Math.round(size * 0.3)), 1, 800), lineHeight: 1, ...style }}>You</span>
  );
}

/** Both agents, each with one short line: what they think of the stock, the lineup or the question on the screen. */
export function BothSay({ coach, shadow, coachSays, size = 13.5, line: tall = 18, style }) {
  const line = ({ verdict, line: words }, ink) => <div style={type(size, tall)}>{verdict && <span style={{ fontWeight: 700, color: ink }}>{verdict}. </span>}{words}</div>;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '38px minmax(0, 1fr)', gap: '8px 6px', alignItems: 'center', ...style }}>
      <Figure size={46} label="Shadow" style={{ margin: '-5px 0 -5px -6px' }} />{line(shadow, C.shadow)}
      <Figure coach={coach} size={42} label="Your coach" style={{ margin: '-3px 0 -3px -4px' }} />{line(coachSays, C.coach)}
    </div>
  );
}
