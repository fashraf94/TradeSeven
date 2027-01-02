// src/components/Flagship/huddle/PlansPart.jsx
//
// THE HUDDLE, PLANS: all seven plans of the day, one dial for all of them, what
// the player told the team to do while they are away, and next week's loadout.

import React from 'react';
import { ChevronRight } from 'lucide-react';
import { C, DIGITS_TIGHT, ONE_LINE, digits, soft, tint, type, wash } from '../gameStyle';
import { Button, Choices, Link } from '../parts/Buttons';
import { DirectionMark, Tile } from '../parts/Direction';
import { Figure } from '../parts/Figure';
import OurPlay from '../parts/OurPlay';
import { Boldness, PlanLine, StylePicker } from '../parts/PlanParts';
import { endsLabel } from '../model/planModel';
import { commas } from '../words';
import { sevenModel } from '../model/sevenModel';

const H2 = { margin: 0, ...type(16, 21, 700, -0.01) };
const SMALL = { ...type(13.5, 18), color: C.ink2 };
const TIMES = (place) => (place < 2 ? C.gold : place < 4 ? C.ink2 : C.ink3);

/** Points in their color: green when they were made, red when they were lost, and plain at zero. */
const inkFor = (way) => (way > 0 ? C.bank : way < 0 ? C.out : C.ink);

/** What the seven make together: one sum when they are done, else what they make if they work and if they fail. */
const Totals = ({ totals }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${totals.length}, minmax(0, 1fr))`, gap: 8, marginTop: 10 }}>
    {totals.map(({ id, label, points, way }) => (
      <div key={id} style={{ padding: '9px 13px 10px', borderRadius: 16, background: id === 'all' ? tint('white', 6) : tint(way > 0 ? 'pos' : 'neg', 10) }}>
        <div style={{ ...type(12.5, 16), color: C.ink2 }}>{label}</div><div style={{ ...DIGITS_TIGHT, ...type(25, 29, 800, -0.035), color: inkFor(way) }}>{points}</div>
      </div>
    ))}
  </div>
);

function PlanRow({ row, onSee }) {
  const { symbol, place, times, plan, pattern, done, made, out, text } = row;
  return (
    <button type="button" onClick={onSee} aria-label={`${symbol}, ${times}, ${commas(plan.label, pattern)}: ${done ? text : endsLabel(plan)}. See the plan`}
      style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr) 15px 12px', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '0 2px', border: 0, borderTop: `1px solid ${tint('white', 7)}`, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
      <span><span style={{ display: 'block', ...type(16, 19, 700) }}>{symbol}</span><span style={{ display: 'block', ...type(11.5, 14, 700), color: TIMES(place) }}>{times}</span></span>
      <span style={{ minWidth: 0 }}>{done ? <span style={{ display: 'block', ...type(14, 18, 700), color: inkFor(out ? -1 : made) }}>{text}</span> : <PlanLine plan={plan} size={12.5} height={6} gap={9} />}{pattern && <span style={{ display: 'block', marginTop: 1, ...type(12, 15), color: C.ink2, ...ONE_LINE }}>{pattern}</span>}</span>
      <Boldness level={plan.bold} height={13} /><ChevronRight aria-hidden="true" size={13} strokeWidth={2.8} style={{ color: C.ink3 }} />
    </button>
  );
}

const SIDES = { shadow: { color: C.shadow, onColor: C.onTeal }, coach: { color: C.coach, onColor: C.onGold } };
function Orders({ orders, onSet }) {
  return (
    <section aria-label="Standing orders" style={{ marginTop: 26 }}>
      <h2 style={{ ...H2, ...type(18, 23, 700, -0.01), padding: '0 2px' }}>Standing orders</h2>
      <div style={{ ...SMALL, padding: '0 2px', fontSize: 14 }}>Say it once. They follow it all week.</div>
      {orders.map(({ id, text, options, value }) => (
        <div key={id} style={{ marginTop: 14 }}>
          <div style={{ padding: '0 2px', ...type(14.5, 19, 600) }}>{text}</div>
          <Choices label={text} value={value} onPick={(pick) => onSet(id, pick)} height={44} size={13.5} radius={15} on={C.you} onInk={C.onYou} options={options.map((o) => ({ ...o, ...SIDES[o.who] }))} style={{ marginTop: 7 }} />
        </div>
      ))}
    </section>
  );
}

/** When the team needs the player this week. A full dot is behind them. */
function Needs({ needs }) {
  return (
    <section aria-label="When they need you this week" style={{ marginTop: 24 }}>
      <h2 style={{ ...H2, padding: '0 2px 6px' }}>When they need you this week</h2>
      {needs.map(({ id, when, text, who, done }) => (
        <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 46, padding: '0 2px', borderTop: `1px solid ${tint('white', 7)}` }}>
          <span aria-hidden="true" style={{ flex: 'none', width: 13, height: 13, borderRadius: '50%', border: `2.5px solid ${done ? C.teal : C.gold}`, background: done ? C.teal : 'transparent' }} />
          <span style={{ flex: 'none', width: 74, ...digits(12.5, 16, 500), color: C.ink3 }}>{when}</span>
          <span style={{ flex: 1, minWidth: 0, ...type(14, 18, 600), color: done ? C.ink3 : C.ink }}>{text}</span><span style={{ flex: 'none', ...type(12.5, 16), color: C.ink2 }}>{who}</span>
        </div>
      ))}
    </section>
  );
}

const Equip = ({ title, name, ink, edge, ground, onPress, children }) => (
  <button type="button" onClick={onPress} aria-label={`${title} for next week: ${name}. Change it`} style={{ minWidth: 0, height: 78, display: 'flex', alignItems: 'center', gap: 9, padding: '0 10px', borderRadius: 20, border: `1.5px solid ${edge}`, background: `linear-gradient(120deg, ${ground} 0%, ${C.panel} 70%)`, textAlign: 'left', overflow: 'hidden', cursor: 'pointer' }}>
    {children}<span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(12, 15, 600), color: ink }}>{title}</span><span style={{ display: 'block', marginTop: 2, ...type(14, 17, 700) }}>{name}</span></span>
  </button>
);

/** @param {Object} on see(symbol), every(style), every() for the coach's own plans, play(symbol, style), order(id, value), edit('coach'|'direction'), toNow() */
export default function PlansPart({ facts, on }) {
  const { title, totals, rows, dial, argued, hint, orders, needs, next } = sevenModel(facts);
  return (
    <>
      <h2 style={{ margin: '16px 2px 0', ...type(22, 27, 800, -0.03) }}>{title}</h2>
      <Totals totals={totals} />
      {dial && <div style={{ marginTop: 14 }}><div style={{ padding: '0 2px', ...type(14.5, 19, 600) }}>Play all seven</div><div style={{ marginTop: 7 }}><StylePicker value={dial.value} onPick={on.every} height={44} label="How bold all seven plans are" /></div><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 18, margin: '6px 2px 0', ...SMALL, fontSize: 12.5 }}><span>{dial.line}</span>{dial.back && <Link size={12.5} onPress={() => on.every()} style={{ marginRight: -10 }}>{dial.back}</Link>}</div></div>}
      {argued && <div style={{ marginTop: 14 }}><div style={{ padding: '0 2px', ...SMALL }}>{argued.text}</div><Button kind="ghost" onPress={on.toNow} style={{ marginTop: 8, borderColor: tint('gold', 60) }}>{argued.button}</Button></div>}
      {hint && (
        <div style={{ marginTop: 14, padding: '11px 10px 10px', borderRadius: 18, border: `1.5px solid ${soft(C.you, 34)}`, background: `linear-gradient(140deg, ${wash('purple', 20)} 0%, ${C.panel} 70%)` }}>
          <div style={{ padding: '0 2px', ...type(14.5, 19, 700) }}>{hint.text}</div>
          {hint.ours.map((play) => <OurPlay key={play.symbol} play={play} coach={facts.coach.id} onSee={() => on.see(play.symbol)} onPlay={() => on.play(play.symbol, play.to)} />)}
        </div>
      )}
      <div style={{ marginTop: 12 }}>{rows.map((row) => <PlanRow key={row.symbol} row={row} onSee={() => on.see(row.symbol)} />)}</div>
      <Orders orders={orders} onSet={on.order} />
      <Needs needs={needs} />
      <h2 style={{ ...H2, margin: '22px 2px 8px' }}>Next week's loadout</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        <Equip title="Coach" name={next.coach.name} ink={C.coach} edge={soft(C.coach, 42)} ground={wash('gold', 16)} onPress={() => on.edit('coach')}><Figure coach={next.coach.id} size={68} style={{ margin: '0 -8px 0 -14px' }} /></Equip>
        <Equip title="Direction" name={next.direction.name} ink={C.you} edge={soft(C.you, 42)} ground={wash('purple', 24)} onPress={() => on.edit('direction')}><Tile size={44}><DirectionMark id={next.direction.id} size={25} style={{ color: C.ink }} /></Tile></Equip>
      </div>
    </>
  );
}
