// src/components/Flagship/page/BombView.jsx
//
// A STOCK'S PAGE, BAGGERBOMB: the day climbs from its start toward the three
// bombs, or falls toward the busts, with the plan's two prices across it. The
// scale at the right carries every level, what it pays and its price. Under it
// the same day lying down, what has to happen, and every level in a list.

import React, { useState } from 'react';
import { C, EYEBROW, FONT, digits, glide, soft, tint, type, wash } from '../gameStyle';
import { marketTime, money, percent } from '../words';
import { PLOT, bombModel, levelList } from '../model/bombModel';

const TINY = digits(9.5, 12, 700, 0.07), LOUD = { textTransform: 'uppercase', whiteSpace: 'nowrap' };
const AXIS = { position: 'relative', ...digits(9.5, 22, 500, 0.07), color: C.ink3 };
/** The plot ends a little before the scale. */
const EDGE = 12, SCALE = 92;

const STROKE = { fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke', strokeLinecap: 'round', strokeLinejoin: 'round' };
/** Lines drawn in percent of the box they fill. */
const Lines = ({ children, style }) => <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', ...style }}>{children}</svg>;
/** The small marks of a scale, six to a normal day. */
const Ticks = ({ d, color, style }) => <Lines style={{ color, ...style }}><path d={d} {...STROKE} strokeLinecap="butt" strokeWidth="1" /></Lines>;

const Across = ({ y, children, style }) => <div style={{ position: 'absolute', left: 0, right: 0, top: `${y}%`, ...style }}>{children}</div>;

/** The plan's price across the plot, with what it is worth there. */
const PlanMark = ({ mark, ink, ground, above }) => (
  <Across y={mark.y}>
    <div style={{ height: 2, marginTop: -1, background: ink }} />
    <div style={{ position: 'absolute', right: EDGE, top: above ? -26 : 5, height: 21, padding: '0 9px', borderRadius: 11, border: `1.5px solid ${ink}`, background: ground, color: ink, ...digits(10, 18, 700, 0.04), ...LOUD }}>{mark.text}</div>
  </Across>
);

/** The price and the time under the finger. */
function Tip({ point }) {
  const late = point.left > 54;
  return (
    <div style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: `${point.left}%`, top: 0, bottom: 0, width: 1, background: tint('white', 50) }} />
      <div style={{ position: 'absolute', left: `${point.left}%`, top: `${point.y}%`, width: 11, height: 11, margin: '-5.5px 0 0 -5.5px', borderRadius: '50%', border: `2px solid ${C.panel}`, background: C.ink }} />
      <div style={{ position: 'absolute', zIndex: 3, left: `${point.left}%`, top: 0, marginLeft: late ? -10 : 10, transform: late ? 'translateX(-100%)' : undefined, padding: '6px 10px', borderRadius: 11, background: C.ink, color: C.onInk, fontFamily: FONT, ...type(12.5, 16), whiteSpace: 'nowrap', boxShadow: `0 8px 26px ${C.drop}` }}>
        <div style={{ fontWeight: 600, opacity: 0.68 }}>{marketTime(point.at)}</div><div style={{ fontWeight: 700 }}>{money(point.price)} {'\u00b7'} {percent(point.pct)}</div>
      </div>
    </div>
  );
}

function Plot({ model, ink }) {
  const { levels, zero, line, played, after, plan, check, start, last } = model, [touched, setTouched] = useState(null), point = touched === null ? null : line[Math.min(touched, line.length - 1)];
  const onPointer = (e) => { const { left, width } = e.currentTarget.getBoundingClientRect(); if (line.length && width) setTouched(Math.max(0, Math.min(line.length - 1, Math.round(((e.clientX - left) / width) * last)))); };
  return (
    <div onPointerMove={onPointer} onPointerDown={onPointer} onPointerLeave={() => setTouched(null)} style={{ position: 'relative', minHeight: 0, cursor: line.length ? 'crosshair' : 'default', touchAction: 'pan-y' }}>
      <div style={{ position: 'absolute', left: 0, right: EDGE, top: `${zero}%`, bottom: 0, background: tint('neg', 6) }} />
      {levels.map((l) => {
        const color = l.hit && l.up ? C.up : l.up ? C.gold : C.out;
        return (
          <Across key={l.at} y={l.y} style={{ opacity: l.faint ? 0.5 : 1 }}>
            <div style={{ height: 1.5, margin: `-0.75px ${EDGE}px 0 0`, background: `repeating-linear-gradient(90deg, ${color} 0 5px, transparent 5px 9px)` }} />
            <div style={{ position: 'absolute', left: 0, top: l.up ? -16 : 5, ...TINY, ...LOUD, color }}>{l.name} {'\u00b7'} {l.move}</div>
          </Across>
        );
      })}
      <Across y={zero}><div style={{ height: 1, background: C.ink2 }} /><div style={{ position: 'absolute', left: 0, top: -16, ...TINY, ...LOUD, fontWeight: 500, color: C.ink2 }}>Start {start}</div></Across>
      <Lines style={{ color: ink }}>{after && <path d={after} {...STROKE} strokeWidth="1.6" strokeDasharray="2 5" opacity="0.5" />}{played && <path d={played} {...STROKE} strokeWidth="2.2" />}</Lines>
      {plan && <PlanMark mark={plan.out} ink={C.out} ground={wash('neg', 14)} />}{plan?.bank && <PlanMark mark={plan.bank} ink={C.bank} ground={wash('pos', 14)} above />}
      {check && <div style={{ position: 'absolute', left: `${check.left}%`, top: `${check.y}%`, width: 9, height: 9, margin: '-4.5px 0 0 -4.5px', borderRadius: '50%', border: `2px solid ${C.gold}`, background: C.panel }} />}
      {point && <Tip point={point} />}
    </div>
  );
}

/** The upright scale: every level with its points and price, and the stock on it. */
function Scale({ model, ink }) {
  const { levels, zero, bead } = model, top = levels[0].y, bottom = levels[levels.length - 1].y, fill = bead?.down ? C.out : ink, says = { bank: C.bank, out: C.out }[bead?.ended] || ink;
  return (
    <div style={{ position: 'relative', minHeight: 0 }}>
      <div style={{ position: 'absolute', left: 6, top: `calc(${top}% - 6px)`, height: `calc(${bottom - top}% + 12px)`, width: 10, borderRadius: 5, border: `1px solid ${tint('white', 20)}`, background: C.panel }} />
      <Ticks d={model.ticks.up} color={tint('gold', 40)} style={{ left: 6, width: 10 }} /><Ticks d={model.ticks.down} color={tint('neg', 45)} style={{ left: 6, width: 10 }} />
      {bead && <div style={{ position: 'absolute', left: 7, top: `${Math.min(zero, bead.y)}%`, height: `${Math.abs(bead.y - zero)}%`, width: 8, background: fill, transition: glide('top, height') }} />}
      <div style={{ position: 'absolute', left: 1, top: `${zero}%`, width: 20, height: 3, marginTop: -1.5, borderRadius: 1.5, background: C.ink2 }} />
      {levels.map((l) => {
        const color = l.hit && l.up ? C.up : l.up ? C.gold : C.out, faint = l.faint ? 0.55 : 1;
        return (
          <div key={l.at} style={{ position: 'absolute', left: 0, top: `${l.y}%` }}>
            {l.next ? <span style={{ position: 'absolute', left: 0, top: -11, width: 22, height: 22, borderRadius: '50%', border: `2.5px solid ${color}`, background: C.panel }} /> : <span style={{ position: 'absolute', left: 0, top: -2, width: 22, height: 4, borderRadius: 2, background: color, opacity: faint }} />}
            <span style={{ position: 'absolute', left: 32, top: -9, ...digits(14, 17), color, opacity: faint }}>{l.text}</span>
            {!l.hidden && <span style={{ position: 'absolute', left: 32, top: 8, ...digits(9.5, 12, 500), color: C.ink3, whiteSpace: 'nowrap' }}>{l.price}</span>}
          </div>
        );
      })}
      {bead && (
        <>
          <div style={{ position: 'absolute', left: 11, top: `${bead.y}%`, width: 15, height: 15, margin: '-7.5px 0 0 -7.5px', borderRadius: '50%', background: C.white, boxShadow: `0 0 0 4px ${soft(fill, 20)}, 0 0 16px ${fill}`, transition: glide('top') }} />
          <div style={{ position: 'absolute', left: 32, top: `${bead.spot}%`, whiteSpace: 'nowrap', transition: glide('top') }}><div style={digits(12, 14, 700, -0.02)}>{bead.price}</div><div style={{ ...digits(9, 12), ...LOUD, color: says }}>{bead.text}</div></div>
        </>
      )}
    </div>
  );
}

/** The same day lying down: where it stands between the last bust and the last bomb. */
function Lying({ model, ink }) {
  const { levels, lyingZero, bead, plan } = model, at = (left) => ({ position: 'absolute', left: `${left}%` }), bar = (left, color) => <span style={{ ...at(left), top: 1, width: 4, height: 24, marginLeft: -2, borderRadius: 2, background: color }} />;
  return (
    <div aria-hidden="true">
      <div style={{ position: 'relative', height: 26, marginTop: 14 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 4, borderRadius: 2, background: tint('white', 10) }} />
        <Ticks d={model.ticks.lying} color={tint('white', 22)} style={{ top: 7, height: 12 }} />
        {bead && <div style={{ ...at(Math.min(lyingZero, bead.lying)), width: `${Math.abs(bead.lying - lyingZero)}%`, top: 11, height: 4, background: bead.down ? C.out : ink, transition: glide('left, width') }} />}
        {levels.map((l) => <span key={l.at} style={{ ...at(l.lying), top: 5.5, width: 15, height: 15, marginLeft: -7.5, borderRadius: '50%', border: `2px solid ${l.up ? C.gold : C.out}`, background: C.panel, opacity: 0.85 }} />)}
        {plan && bar(plan.out.lying, C.out)}{plan?.bank && bar(plan.bank.lying, C.bank)}
        <span style={{ ...at(lyingZero), top: 4, width: 3, height: 18, marginLeft: -1.5, borderRadius: 1.5, background: C.ink2 }} />
        {bead && <span style={{ ...at(bead.lying), top: 7, width: 12, height: 12, marginLeft: -6, borderRadius: '50%', background: C.white, boxShadow: `0 0 10px ${bead.down ? C.out : ink}`, transition: glide('left') }} />}
      </div>
      <div style={{ position: 'relative', height: 17, ...digits(12, 17) }}>{levels.map((l) => <span key={l.at} style={{ ...at(l.lying), transform: 'translateX(-50%)', color: l.up ? C.gold : C.out }}>{l.text}</span>)}</div>
    </div>
  );
}

/** A sign for the eye alone: a screen reader goes by the words. */
const Arrow = ({ children }) => <span aria-hidden="true">{children} </span>;
const LINE = { borderBottom: `1px solid ${tint('white', 8)}` };
const Name = ({ children, line }) => <div style={{ flex: 1, minWidth: 0 }}><div style={type(13.5, 18, 700)}>{children}</div><div style={{ ...digits(11, 15, 500), color: C.ink3 }}>{line}</div></div>;
function Row({ row }) {
  if (row.kind === 'level') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', ...LINE }}>
        <Name line={`${row.move} \u00b7 ${row.price}`}><span aria-hidden="true" style={{ marginRight: 7, fontSize: 12.5 }}>{row.emoji}</span>{row.name}</Name>
        <div style={{ textAlign: 'right' }}><div style={{ ...digits(14.5, 18), color: row.hit && row.up ? C.up : row.up ? C.gold : C.out }}>{row.text}</div><div style={{ height: 15, ...type(11.5, 15, 600), color: row.good ? C.up : row.tag === 'hit' ? C.out : C.ink2 }}>{row.tag}</div></div>
      </div>
    );
  }
  if (row.kind === 'out') return <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 -10px', padding: '8px 10px', borderRadius: 10, background: tint('neg', 11) }}><Name line={`${row.move} \u00b7 ${row.price}`}>{row.name}</Name><div style={{ ...digits(14.5, 18), color: C.out }}>{row.points}</div></div>;
  return <div style={{ padding: '8px 0', ...LINE, ...digits(12.5, 17, row.kind === 'now' ? 700 : 500), color: row.kind === 'now' ? C.teal : C.ink2 }}>{row.text}</div>;
}

export default function BombView({ facts, page }) {
  const model = bombModel(facts, page), ink = model.rival ? C.rival : C.teal, { check, toGo, started } = model;
  return (
    <div style={{ padding: '4px 16px 24px' }}>
      <div role="img" aria-label={`${model.title}. ${model.story}`} style={{ display: 'grid', gridTemplateColumns: `minmax(0, 1fr) ${SCALE}px`, gridTemplateRows: `22px ${PLOT}px 22px` }}>
        <div style={{ gridColumn: '1 / -1', ...digits(9.5, 22, 500, 0.09), ...LOUD, color: C.ink3 }}>{model.title}</div>
        <Plot model={model} ink={ink} /><Scale model={model} ink={ink} />
        <div style={AXIS}><span style={{ position: 'absolute', left: 0 }}>9:30</span>{check && <span style={{ position: 'absolute', left: `${check.left}%`, transform: 'translateX(-50%)', color: C.gold }}>{check.time}</span>}<span style={{ position: 'absolute', right: EDGE }}>{marketTime(facts.session.closeMs)}</span></div>
      </div>
      <div style={{ marginTop: 12, ...digits(12, 17, 500), color: C.ink2 }}>{model.from}</div>
      {toGo && <div style={{ marginTop: 4, ...digits(12, 17), color: C.gold }}><Arrow>{'\u2191'}</Arrow>{toGo.up}{toGo.down && <span style={{ marginLeft: 14, fontWeight: 500, color: C.ink3 }}><Arrow>{'\u2193'}</Arrow>{toGo.down}</span>}</div>}
      <Lying model={model} ink={ink} />
      <div style={{ ...EYEBROW, margin: '14px 0 4px', color: C.ink3 }}>{started && !toGo ? 'What happened' : 'What has to happen'}</div><div style={type(14, 20)}>{model.story}</div>
      <div style={{ ...EYEBROW, marginTop: 20, color: C.ink3 }}>All levels</div>
      {levelList(model).map((row) => <Row key={`${row.kind}${row.at ?? ''}`} row={row} />)}
    </div>
  );
}
