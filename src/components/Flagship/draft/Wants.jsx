// src/components/Flagship/draft/Wants.jsx
//
// WHAT EACH AGENT WANTS in the draft, with its plan: two cards, or one when it
// is the same stock. On a phone the agents stand on their cards; in the Huddle
// of a wide screen they stand over them already, so there the words have the
// room.

import React from 'react';
import { ChevronRight } from 'lucide-react';
import { BOTH, C, ONE_LINE, glide, soft, tint, type, wash } from '../gameStyle';
import { Button } from '../parts/Buttons';
import { Figure } from '../parts/Figure';
import { PlanLine } from '../parts/PlanParts';

const TONES = { shadow: { name: 'teal', ink: C.shadow, on: C.onTeal, title: 'Shadow' }, coach: { name: 'gold', ink: C.coach, on: C.onGold, title: 'Coach' } };
/** How an agent stands while it takes a stock, waits for its turn, or looks. */
const MOODS = { takes: 'confident', waits: 'waiting', wants: 'researching', yours: 'idle', quiet: 'idle' };
const SIZE = {
  phone: { card: { minHeight: 246, padding: 12 }, symbol: 30, both: 32, line: [13, 17], take: { height: 44, borderRadius: 13 } },
  docked: { card: { minHeight: 240, padding: 13 }, symbol: 32, both: 34, line: [13.5, 18], take: { height: 46, borderRadius: 14 } },
};

/** A stock's name on a card, and the way to its own page. */
const Name = ({ symbol, name, size, ink, onSee, style }) => (
  <button type="button" onClick={onSee} aria-label={`See the plan for ${symbol}`} style={{ position: 'relative', display: 'block', maxWidth: 'calc(100% + 24px)', padding: '8px 12px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', ...style }}>
    <span style={{ display: 'flex', alignItems: 'center', gap: 3, ...type(size, size + 2, 800, -0.03) }}>{symbol}<ChevronRight aria-hidden="true" size={18} strokeWidth={2.6} style={{ flex: 'none', color: ink }} /></span>
    <span style={{ display: 'block', ...type(12.5, 16), color: C.ink3, ...ONE_LINE }}>{name}</span>
  </button>
);

/** The button under what an agent wants: the player drafts it, or it says what the agent does about it. */
function Take({ want, onDraft, style }) {
  const { who, symbol, state, text } = want, tone = TONES[who], lit = state === 'yours' || state === 'takes';
  return <Button onPress={() => onDraft(symbol)} disabled={state !== 'yours'} style={{ flex: 'none', background: lit ? tone.ink : tint('white', 7), color: lit ? tone.on : C.ink2, transition: glide('background', 0.3), ...style }} text={type(14.5, 20, 700)}>{text}</Button>;
}

const CARD = { position: 'relative', minWidth: 0, borderRadius: 22, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: glide('opacity, border-color, box-shadow', 0.35) };
const edgeOf = ({ who, state }) => (state === 'takes' ? TONES[who].ink : state === 'yours' ? soft(TONES[who].ink, 42) : tint('white', 12));
const glowOf = ({ who, state }) => (state === 'takes' ? `0 0 34px ${soft(TONES[who].ink, 35)}` : 'none');

/** One agent and the stock it wants. Until it has named one, the card only says that it still looks. */
function Want({ want, coach, calm, size, drawn, on }) {
  const { who, symbol, name, plan, line, more, state } = want, { name: tone, ink, title } = TONES[who];
  return (
    <section aria-label={symbol ? `${title} wants ${symbol}` : title} style={{ ...CARD, ...size.card, border: `1.5px solid ${edgeOf(want)}`, background: `linear-gradient(170deg, ${wash(tone, 16)} 0%, ${C.panel} 58%)`, boxShadow: glowOf(want), opacity: state === 'waits' ? 0.42 : state === 'quiet' ? 0.62 : 1 }}>
      {drawn && (who === 'shadow' ? <Figure size={96} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: -14, top: -14 }} /> : <Figure coach={coach} size={92} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 0, top: -8 }} />)}
      <div style={{ ...type(13, 16, 700), color: ink }}>{title}</div>
      {symbol ? <Name symbol={symbol} name={name} size={size.symbol} ink={ink} onSee={() => on.see(symbol)} style={{ margin: '-2px -12px 0' }} /> : <div style={{ margin: '6px 0 4px', ...type(18, 23, 800, -0.02) }}>{name}</div>}
      <div style={type(...size.line)}>{line}</div><div style={{ ...type(12.5, 17), color: C.ink2 }}>{more}</div>
      {symbol && <><div style={{ marginTop: 'auto', paddingTop: 6 }}><PlanLine plan={plan} size={13} /></div><Take want={want} onDraft={on.draft} style={{ ...size.take, marginTop: 9 }} /></>}
    </section>
  );
}

/** What each of the two says, one under the other. */
export const Says = ({ shadow, coach, size: [size, line] = [13, 17] }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr)', gap: '5px 8px', ...type(size, line) }}>
    <span style={{ fontWeight: 700, color: C.shadow }}>Shadow</span><span>{shadow}</span><span style={{ fontWeight: 700, color: C.coach }}>Coach</span><span>{coach}</span>
  </div>
);

/** What both want: two cards, or one when it is the same stock. */
export default function Wants({ wants, coach, calm, docked = false, on, style }) {
  const { shadow, coach: gold, agree } = wants, size = SIZE[docked ? 'docked' : 'phone'];
  if (!agree) return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, ...style }}><Want want={shadow} calm={calm} size={size} drawn={!docked} on={on} /><Want want={gold} coach={coach} calm={calm} size={size} drawn={!docked} on={on} /></div>;
  const { symbol, name, plan, state } = shadow, quiet = state === 'quiet';
  return (
    <div style={style}>
      <section aria-label={`Both want ${symbol}`} style={{ ...CARD, ...size.card, border: `1.5px solid ${edgeOf(shadow)}`, background: BOTH, boxShadow: glowOf(shadow), opacity: quiet ? 0.62 : 1 }}>
        {!docked && <><Figure coach={coach} size={112} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 2, top: -12 }} /><Figure size={112} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 88, top: -12 }} /></>}
        <div style={type(13, 16, 700)}>They agree</div>
        <Name symbol={symbol} name={name} size={size.both} ink={C.ink} onSee={() => on.see(symbol)} style={{ alignSelf: 'flex-start', margin: '-2px -12px 4px' }} />
        <Says shadow={shadow.line} coach={gold.line} size={size.line} />
        <div style={{ marginTop: 'auto', paddingTop: 8 }}><PlanLine plan={plan} size={15} height={7} gap={12} /></div>
        <Take want={shadow} onDraft={on.draft} style={{ ...size.take, marginTop: 10 }} />
      </section>
    </div>
  );
}
