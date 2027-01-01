// src/components/Flagship/LineupTab.jsx
//
// THE LINEUP: seven places in three sizes, a Star twice as large as it pays.
// Each agent names one Star and the player has the last word: pick up a stock,
// then the one it trades places with. Every card carries its plan.

import React from 'react';
import { Lock } from 'lucide-react';
import { C, ONE_LINE, fits, glide, soft, tint, type } from './gameStyle';
import { Choices, Link } from './parts/Buttons';
import { BothSay, Figure, YouMark } from './parts/Figure';
import { PlanLine } from './parts/PlanParts';
import { lineupModel } from './model/lineupModel';

const EDGE = { Star: tint('gold', 45), Core: tint('white', 22), Support: tint('white', 13) };
const TIMES = { Star: C.gold, Core: C.ink2, Support: C.ink3 };
const STAR_OF = { shadow: ["Shadow's Star", C.shadow], coach: ["Coach's Star", C.coach], you: ['Your Star', C.you] };
/** How each size of card is set: height, radius, side padding, the name's size, the line of plan. */
const CARD = {
  Core: { height: 100, radius: 20, pad: 13, name: [23, 27, 800, -0.02], times: 13.5, note: 13, plan: [12.5, 6, 7], ground: C.card },
  Support: { height: 92, radius: 19, pad: 11, name: [18, 22, 700, -0.01], times: 12.5, note: 12.5, plan: [11.5, 5, 5], ground: C.panel },
};
const edgeOf = ({ lifted, target, tapped, role }) => (lifted ? C.ink : target ? soft(C.you, 75) : tapped ? tint('white', 55) : EDGE[role]);
const label = ({ symbol, role, note, lifted, target }) => `${symbol}, ${role}, ${note}${lifted ? ', picked up' : target ? ', trade places with it' : ''}`;

function StarCard({ card, coach, onTap }) {
  const { symbol, note, times, plan, star, lifted } = card, [words, ink] = STAR_OF[star];
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={lifted} aria-label={`${label(card)}. ${words}`}
      style={{ position: 'relative', height: 192, padding: 0, borderRadius: 22, border: `2px solid ${edgeOf(card)}`, background: `linear-gradient(165deg, ${C.starTop} 0%, ${C.card} 62%)`, textAlign: 'left', overflow: 'hidden', cursor: 'pointer', transition: glide('border-color', 0.2) }}>
      {star === 'shadow' && <Figure size={156} style={{ position: 'absolute', right: -22, top: -8 }} />}
      {star === 'coach' && <Figure coach={coach} size={146} style={{ position: 'absolute', right: -2, top: -2 }} />}
      {star === 'you' && <YouMark size={54} style={{ position: 'absolute', right: 16, top: 36 }} />}
      <span style={{ position: 'absolute', left: 13, top: 11, ...type(13, 17, 700), color: ink }}>{words}</span>
      <span style={{ position: 'absolute', left: 13, right: 12, bottom: 12 }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ ...type(33, 35, 800, -0.03), textShadow: `0 2px 16px ${C.shade}` }}>{symbol}</span>
          <span style={{ ...type(15, 17, 800), color: C.gold }}>{times}</span>
        </span>
        <span style={{ display: 'block', height: 17, margin: '2px 0 7px', ...type(fits(13), 17), color: C.ink2, ...ONE_LINE }}>{note}</span>
        <PlanLine plan={plan} size={13} />
      </span>
    </button>
  );
}

function Card({ card, onTap }) {
  const { symbol, role, note, times, plan, lifted } = card, { height, radius, pad, name, times: timesSize, note: noteSize, plan: [size, tall, gap], ground } = CARD[role];
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={lifted} aria-label={label(card)}
      style={{ minWidth: 0, height, padding: `0 ${pad}px`, borderRadius: radius, border: `2px solid ${edgeOf(card)}`, background: ground, textAlign: 'left', cursor: 'pointer', transition: glide('border-color', 0.2) }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={type(...name)}>{symbol}</span><span style={{ ...type(timesSize, 17, 800), color: TIMES[role] }}>{times}</span>
      </span>
      <span style={{ display: 'block', height: 17, margin: '2px 0 7px', ...type(fits(noteSize), 17), color: role === 'Core' ? C.ink2 : C.ink3, ...ONE_LINE }}>{note}</span>
      <PlanLine plan={plan} size={size} height={tall} gap={gap} />
    </button>
  );
}

const Row = ({ count, children, first }) => <div style={{ display: 'grid', gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, gap: 8, marginTop: first ? 10 : 8 }}>{children}</div>;

export default function LineupTab({ facts, ui, tapped, onTap, onUndo, onDay }) {
  const { cards, canTrade, changed, lifted, title, line, lock, days, dayOn, says } = lineupModel(facts, ui);
  const tap = (card) => () => onTap(card, canTrade);
  return (
    <div style={{ padding: '13px 16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, minHeight: 26 }}>
        <h1 style={{ margin: 0, ...type(22, 26, 800, -0.03) }}>{title}</h1>
        {days ? <Choices label="Which day" options={days} value={dayOn} onPick={onDay} style={{ flex: 'none', width: 109 }} />
          : <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 6, height: 26, ...type(13, 17, 600), color: C.ink2 }}><Lock aria-hidden="true" size={14} strokeWidth={2.6} color="currentColor" style={{ color: C.gold }} />{lock}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', marginTop: 1, ...type(13.5, 18), color: lifted || changed ? C.you : C.ink2 }}>{line}{changed && <Link onPress={onUndo}>Undo</Link>}</div>
      <Row count={2} first>{cards.slice(0, 2).map((card) => <StarCard key={card.symbol} card={card} coach={facts.coach.id} onTap={tap(card)} />)}</Row>
      <Row count={2}>{cards.slice(2, 4).map((card) => <Card key={card.symbol} card={card} onTap={tap(card)} />)}</Row>
      <Row count={3}>{cards.slice(4).map((card) => <Card key={card.symbol} card={card} onTap={tap(card)} />)}</Row>
      {!tapped && <BothSay coach={facts.coach.id} shadow={says.shadow} coachSays={says.coach} style={{ marginTop: 12, padding: '0 4px' }} />}
    </div>
  );
}
