// src/components/Flagship/LineupTab.jsx
//
// THE LINEUP: seven places in three sizes, a Star twice as large as it pays.
// Each agent names one Star and the player has the last word: pick up a stock,
// then the one it trades places with. Every card carries its plan.

import React from 'react';
import { Lock } from 'lucide-react';
import { C, ONE_LINE, fits, glide, soft, symbolFits, tint, type } from './gameStyle';
import { Choices, Link } from './parts/Buttons';
import { BothSay, Figure, YouMark } from './parts/Figure';
import { PlanLine } from './parts/PlanParts';
import { useLowWindow } from './parts/useMedia';
import { lineupModel } from './model/lineupModel';
import { endsLabel } from './model/planModel';
import { commas } from './words';

const EDGE = { Star: tint('gold', 45), Core: tint('white', 22), Support: tint('white', 13) };
const TIMES = { Star: C.gold, Core: C.ink2, Support: C.ink3 };
const STAR_OF = { shadow: ["Shadow's Star", C.shadow], coach: ["Coach's Star", C.coach], you: ['Your Star', C.you] };
/**
 * How everything is set, by screen. A Star: its corners, its side and top and foot padding, whose Star it is, its name, what
 * it pays, its note, the line of plan, and the figures with how far they stand over the edge. The smaller cards the same.
 */
const SIZE = {
  phone: {
    rows: '192px 100px 92px', gap: 8, title: [22, 26], line: [13.5, 18], days: { width: 109 }, lock: 13,
    Star: { radius: 22, pad: 13, top: 11, foot: 12, words: [13, 17], name: [33, 35, 800, -0.03], room: '50vw - 76px', times: [15, 17], note: [fits(13), 17], under: 7, plan: [13, 6, 8], shadow: [156, -22, -8], coach: [146, -2, -2], you: [54, 16, 36] },
    Core: { radius: 20, pad: 13, name: [23, 27, 800, -0.02], room: '50vw - 81px', times: 13.5, note: [fits(13), 17], under: 7, plan: [12.5, 6, 7] },
    Support: { radius: 19, pad: 11, name: [18, 22, 700, -0.01], room: '33.33vw - 60px', times: 12.5, note: [fits(12.5), 17], under: 7, plan: [11.5, 5, 5] },
  },
  docked: {
    rows: 'minmax(192px, 2fr) minmax(98px, 1fr) minmax(90px, .88fr)', gap: 12, title: [26, 31], line: [15, 20], days: { width: 136, height: 40, size: 14.5 }, lock: 15,
    Star: { radius: 26, pad: 17, top: 14, foot: 14, words: [15, 20], name: [42, 44, 800, -0.03], times: [20, 22], note: [15, 20], under: 8, plan: [15, 7, 11], shadow: [250, -40], coach: [236, -10], you: [84, 26] },
    Core: { radius: 23, pad: 17, name: [28, 32, 800, -0.03], times: 17, note: [14.5, 19], under: 7, plan: [14, 7, 9] },
    Support: { radius: 21, pad: 14, name: [21, 25, 800, -0.02], times: 15, note: [13.5, 18], under: 6, plan: [13, 6, 7] },
  },
  roomy: {
    rows: 'minmax(192px, 2fr) minmax(98px, 1fr) minmax(90px, .88fr)', gap: 12, title: [28, 33], line: [15, 20], days: { width: 136, height: 40, size: 14.5 }, lock: 15,
    Star: { radius: 28, pad: 20, top: 17, foot: 16, words: [16, 21], name: [54, 54, 800, -0.03], times: [24, 26], note: [16, 21], under: 9, plan: [17, 9, 13], shadow: [330, -14], coach: [324, 2], you: [108, 44] },
    Core: { radius: 25, pad: 20, name: [35, 38, 800, -0.03], times: 19, note: [15, 20], under: 7, plan: [15, 7, 11] },
    Support: { radius: 24, pad: 18, name: [26, 30, 800, -0.02], times: 17, note: [14.5, 19], under: 6, plan: [14, 6, 9] },
  },
};
const GROUND = { Core: C.card, Support: C.panel };
/** A stock's symbol on its card. A phone has only so much room beside what its place multiplies. */
const named = ({ name: [size, ...rest], room }, symbol) => type(room ? symbolFits(size, symbol, room) : size, ...rest);
/** In a low window the figures on the Stars are drawn smaller. */
const LOW_FIGURE = 0.72;
const edgeOf = ({ lifted, target, tapped, role }) => (lifted ? C.ink : target ? soft(C.you, 75) : tapped ? tint('white', 55) : EDGE[role]);
/** Everything the card shows. Once a plan is over its note says what it made. */
const label = ({ symbol, role, note, plan, lifted, target }) => commas(symbol, role, note, !plan.done && endsLabel(plan), lifted ? 'picked up' : target && 'trade places with it');

/** Where a figure stands on a Star: at a place of its own, or in the middle of a card whose height follows the window. */
const standing = ([size, right, top]) => ({ position: 'absolute', right, ...(top === undefined ? { top: '50%', marginTop: -size / 2 } : { top }) });

function StarCard({ card, size, low, coach, onTap }) {
  const { symbol, note, times, plan, star, tapped } = card, [words, ink] = STAR_OF[star], { radius, pad, top, foot } = size, fit = ([wide, right, at]) => (low && at === undefined ? [Math.round(wide * LOW_FIGURE), right] : [wide, right, at]), at = fit(size[star]);
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={tapped} aria-label={`${label(card)}. ${words}`}
      style={{ position: 'relative', minWidth: 0, padding: 0, borderRadius: radius, border: `2px solid ${edgeOf(card)}`, background: `linear-gradient(165deg, ${C.starTop} 0%, ${C.card} 62%)`, textAlign: 'left', overflow: 'hidden', cursor: 'pointer', transition: glide('border-color', 0.2) }}>
      {star === 'you' ? <YouMark size={at[0]} style={standing(at)} /> : <Figure key={star} coach={star === 'coach' ? coach : null} size={at[0]} style={standing(at)} />}
      <span style={{ position: 'absolute', left: pad, top, ...type(...size.words, 700), color: ink }}>{words}</span>
      <span style={{ position: 'absolute', left: pad, right: pad - 1, bottom: foot }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: '0.24em', ...named(size, symbol) }}>
          <span style={{ textShadow: `0 2px 16px ${C.shade}` }}>{symbol}</span>
          <span style={{ ...type(...size.times, 800), letterSpacing: 0, color: C.gold }}>{times}</span>
        </span>
        <span style={{ display: 'block', height: size.note[1], margin: `2px 0 ${size.under}px`, ...type(...size.note), color: C.ink2, textShadow: `0 2px 12px ${C.shade}`, ...ONE_LINE }}>{note}</span>
        <PlanLine plan={plan} size={size.plan[0]} height={size.plan[1]} gap={size.plan[2]} />
      </span>
    </button>
  );
}

function Card({ card, size, onTap }) {
  const { symbol, role, note, times, plan, tapped } = card, { radius, pad, under } = size;
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={tapped} aria-label={label(card)}
      style={{ minWidth: 0, padding: `0 ${pad}px`, borderRadius: radius, border: `2px solid ${edgeOf(card)}`, background: GROUND[role], textAlign: 'left', cursor: 'pointer', transition: glide('border-color', 0.2) }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={named(size, symbol)}>{symbol}</span><span style={{ ...type(size.times, 17, 800), color: TIMES[role] }}>{times}</span>
      </span>
      <span style={{ display: 'block', height: size.note[1], margin: `2px 0 ${under}px`, ...type(...size.note), color: role === 'Core' ? C.ink2 : C.ink3, ...ONE_LINE }}>{note}</span>
      <PlanLine plan={plan} size={size.plan[0]} height={size.plan[1]} gap={size.plan[2]} />
    </button>
  );
}

const Row = ({ count, gap, children }) => <div style={{ display: 'grid', gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, gap }}>{children}</div>;

/** @param {'phone'|'docked'|'roomy'} [screen] on a wide screen the cards fill the page, and what both agents say stands in the Huddle */
export default function LineupTab({ facts, ui, tapped, screen = 'phone', onTap, onUndo, onDay }) {
  const { cards, canTrade, changed, lifted, title, line, lock, days, dayOn, says } = lineupModel(facts, ui), size = SIZE[screen], phone = screen === 'phone', low = useLowWindow(), { gap } = size;
  const tap = (card) => () => onTap(card, canTrade), small = (card) => <Card key={card.symbol} card={card} size={size[card.role]} onTap={tap(card)} />;
  const shut = <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: phone ? 6 : 8, height: 26, ...type(size.lock, 17, 600), color: C.ink2 }}><Lock aria-hidden="true" size={size.lock + 1} strokeWidth={2.6} color="currentColor" style={{ color: C.gold }} />{lock}</div>;
  const which = days && <Choices label="Which day" options={days} value={dayOn} onPick={onDay} height={size.days.height} size={size.days.size} style={{ flex: 'none', width: size.days.width }} />;
  const heading = <h1 style={{ margin: 0, ...type(...size.title, 800, -0.03) }}>{title}</h1>, what = <div style={{ display: 'flex', alignItems: 'center', marginTop: 1, ...type(...size.line), color: lifted || changed ? C.you : C.ink2 }}>{line}{changed && <Link onPress={onUndo} size={size.line[0]}>Undo</Link>}</div>;
  return (
    <div style={phone ? { padding: '13px 16px 0' } : { flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 28px 24px' }}>
      {phone
        ? <><div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, minHeight: 26 }}>{heading}{which || shut}</div>{what}</>
        : <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, minHeight: 54 }}><div style={{ minWidth: 0 }}>{heading}{what}</div><div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 18 }}>{shut}{which}</div></div>}
      <div style={{ flex: phone ? 'none' : 1, display: 'grid', gridTemplateRows: size.rows, gap, marginTop: phone ? 10 : 12 }}>
        <Row count={2} gap={gap}>{cards.slice(0, 2).map((card) => <StarCard key={card.symbol} card={card} size={size.Star} low={low} coach={facts.coach.id} onTap={tap(card)} />)}</Row>
        <Row count={2} gap={gap}>{cards.slice(2, 4).map(small)}</Row>
        <Row count={3} gap={gap}>{cards.slice(4).map(small)}</Row>
      </div>
      {phone && !tapped && <BothSay coach={facts.coach.id} shadow={says.shadow} coachSays={says.coach} style={{ marginTop: 12, padding: '0 4px' }} />}
    </div>
  );
}
