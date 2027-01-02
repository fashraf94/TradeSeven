// src/components/Flagship/huddle/RecordPart.jsx
//
// THE HUDDLE, RECORD: what each of the three brought to the week's score, how
// the plans ended and how each pattern did, who was right when the two agents
// split, and what to study next.

import React from 'react';
import { C, DIGITS_TIGHT, PAID, digits, glide, soft, tint, type, wash } from '../gameStyle';
import { Button } from '../parts/Buttons';
import { DirectionMark, Tile } from '../parts/Direction';
import { Figure, YouMark } from '../parts/Figure';
import { recordModel } from '../model/recordModel';
import PatternRecord from './PatternRecord';

const H2 = { margin: 0, ...type(16, 21, 700, -0.01) };
const INKS = { shadow: C.shadow, coach: C.coach, you: C.you, rest: C.ink3, bank: C.bank, out: C.out, ink2: C.ink2 };

const Who = ({ who, coach }) => (who === 'shadow' ? <Figure size={52} label="Shadow" style={{ margin: -3 }} /> : who === 'coach' ? <Figure coach={coach} size={48} label="Your coach" style={{ margin: -1 }} /> : who === 'you' ? <YouMark size={36} />
  : <span aria-hidden="true" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `2px solid ${tint('white', 22)}`, color: C.ink2, ...type(13, 16, 700) }}>5</span>);

/** One part of the score: who, what it is, a bar and the points. */
const Part = ({ part: { who, text, points, lost, share }, coach }) => (
  <li style={{ display: 'grid', gridTemplateColumns: '46px minmax(0, 1fr) 58px', alignItems: 'center', gap: '0 10px', minHeight: 52 }}>
    <span style={{ display: 'flex', justifyContent: 'center' }}><Who who={who} coach={coach} /></span>
    <span><span style={{ display: 'block', ...type(14, 18, 600) }}>{text}</span><span aria-hidden="true" style={{ display: 'block', height: 6, marginTop: 6, borderRadius: 3, background: tint('white', 8) }}><span style={{ display: 'block', width: `${share}%`, height: 6, borderRadius: 3, background: INKS[who], transition: glide('width', 0.6) }} /></span></span>
    <span style={{ ...DIGITS_TIGHT, ...type(20, 24, 800, -0.02), textAlign: 'right', color: lost ? C.out : C.ink }}>{points}</span>
  </li>
);

const Three = ({ children }) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>{children}</div>;
const Count = ({ name, ink, count, of, below, belowInk }) => (
  <div style={{ minWidth: 0, padding: '10px 0 11px', borderRadius: 18, background: C.card, textAlign: 'center' }}>
    <div style={{ ...type(13, 16, 700), color: ink }}>{name}</div>
    <div style={{ marginTop: 4, ...type(24, 27, 800, -0.03) }}>{count}{of !== undefined && <span style={{ ...type(14, 27, 600), letterSpacing: 0, color: C.ink3 }}> of {of}</span>}</div>
    {below && <div style={{ ...type(13, 16, 600), color: belowInk }}>{below}</div>}
  </div>
);

/** @param {Object} on see(symbol), study(symbol) */
export default function RecordPart({ facts, calm, on }) {
  const { parts, plans, patterns, splits, study, direction } = recordModel(facts), coach = facts.coach.id;
  return (
    <>
      <h2 style={{ margin: '16px 2px 10px', ...type(24, 29, 800, -0.03) }}>What each of you added</h2>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>{parts.map((part) => <Part key={part.who} part={part} coach={coach} />)}</ul>
      {plans && <section aria-label="How the plans did"><h2 style={{ ...H2, margin: '20px 2px 8px' }}>How the plans did</h2><Three>{plans.map((p) => <Count key={p.id} name={p.name} ink={INKS[p.ink]} count={p.count} below={p.points} belowInk={p.lost ? C.out : C.ink} />)}</Three><PatternRecord facts={facts} patterns={patterns} calm={calm} onSee={on.see} /></section>}
      <section aria-label="Who is right when they split">
        <h2 style={{ ...H2, margin: '20px 2px 8px' }}>Who is right when they split</h2>
        <Three>{splits.counts.map((x) => <Count key={x.who} name={x.name} ink={INKS[x.who]} count={x.right} of={x.of} />)}</Three>
        <div style={{ marginTop: 8 }}>
          {splits.rows.map((x) => (
            <button key={x.key} type="button" onClick={() => on.see(x.symbol)} style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 44, padding: '0 2px', border: 0, borderBottom: `1px solid ${tint('white', 7)}`, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
              <span style={{ flex: 'none', width: 46, ...digits(12, 16, 500), color: C.ink3 }}>{x.when}</span><span style={{ flex: 1, minWidth: 0, padding: '5px 8px 5px 0', ...type(13.5, 18) }}>{x.text}</span><span style={{ ...type(14.5, 20, 700), color: PAID[x.way] }}>{x.worth}</span>
            </button>
          ))}
        </div>
      </section>
      {study && (
        <section aria-label="Study this next" style={{ marginTop: 16, padding: 14, borderRadius: 20, border: `1.5px solid ${soft(C.teal, 34)}`, background: `linear-gradient(140deg, ${wash('teal', 17)} 0%, ${C.panel} 64%)` }}>
          <h2 style={H2}>Study this next</h2><div style={{ marginTop: 3, ...type(13.5, 18), color: C.ink2 }}>{study.text}</div>
          <Button kind="ghost" onPress={() => on.study(study.symbol)} style={{ marginTop: 10, borderColor: soft(C.teal, 55), color: C.teal }}>Dig deeper on {study.symbol}</Button>
        </section>
      )}
      {direction && (
        <section aria-label="Your direction" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, padding: 14, borderRadius: 20, border: `1.5px solid ${soft(C.you, 34)}`, background: `linear-gradient(140deg, ${wash('purple', 25)} 0%, ${C.panel} 64%)` }}>
          <Tile size={44}><DirectionMark id={direction.id} size={25} style={{ color: C.ink }} /></Tile><div style={{ minWidth: 0 }}><h2 style={H2}>{direction.name}</h2><div style={{ marginTop: 2, ...type(13.5, 18), color: C.ink2 }}>{direction.text}</div></div>
        </section>
      )}
    </>
  );
}
