// src/components/Flagship/huddle/PatternRecord.jsx
//
// THE RECORD BY PATTERN: how the plans on each chart pattern ended and what
// they made. A pattern opens on its plans, and each of them plays again on the
// chart as it stood that morning.

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Play } from 'lucide-react';
import { C, PAID, digits, soft, tint, type } from '../gameStyle';
import { Link } from '../parts/Buttons';
import PatternPlay from '../parts/PatternPlay';
import { Boldness } from '../parts/PlanParts';
import { replayOf } from '../model/replayModel';

const ROW = { display: 'grid', alignItems: 'center', width: '100%', padding: 0, border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' };
const Points = ({ way, size = 16, children }) => <span style={{ ...type(size, 20, 700), textAlign: 'right', color: PAID[way] }}>{children}</span>;

/** One plan of a pattern: its day, how it ended and what it made. One without a pattern has nothing to play, so it opens its stock. */
const Plan = ({ plan: { key, symbol, when, text, points, way, pattern }, onPress }) => {
  const Icon = pattern ? Play : ChevronRight;
  return (
    <button type="button" data-plan={key} onClick={onPress} aria-label={`${pattern ? 'Play' : 'See'} ${symbol}, ${when}. ${text}: ${points}`} style={{ ...ROW, gridTemplateColumns: '28px 34px 54px minmax(0, 1fr) auto', gap: 6, minHeight: 44, borderTop: `1px solid ${tint('white', 7)}` }}>
      <span aria-hidden="true" style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `1.5px solid ${pattern ? C.gold : 'transparent'}`, background: pattern ? soft(C.gold, 14) : 'transparent', color: pattern ? C.gold : C.ink2 }}><Icon size={pattern ? 10 : 17} fill={pattern ? 'currentColor' : 'none'} strokeWidth={pattern ? 1.5 : 2.4} style={{ marginLeft: pattern ? 1.5 : 0 }} /></span>
      <span style={{ ...digits(12, 16, 500), color: C.ink2 }}>{when}</span><span style={type(14.5, 19, 700)}>{symbol}</span><span style={{ minWidth: 0, padding: '5px 0', ...type(13, 17), color: C.ink2 }}>{text}</span><Points way={way} size={14.5}>{points}</Points>
    </button>
  );
};

/** What stands over a plan that plays again: whose it was, and how it ended. */
const Head = ({ did, plan: { symbol, day, text, points, way }, onBack }) => (
  <>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 9px', paddingTop: 10 }}><h4 style={{ margin: 0, ...type(16, 21, 700, -0.01) }}>{symbol} on {day}</h4><Link onPress={onBack} style={{ margin: '-13px -10px -13px auto' }}>Back to the list</Link></div>
    <div style={{ margin: '2px 0 11px', ...type(13.5, 19), color: C.ink2 }}>{did.style} plan on {did.name}. {text}: <span style={{ fontWeight: 700, color: PAID[way] }}>{points}</span></div>
  </>
);

/**
 * @param {Object} o
 * @param {Array} o.patterns recordModel's answer
 * @param {Function} o.onSee to the page of a stock
 */
export default function PatternRecord({ facts, patterns, calm, onSee }) {
  const [open, setOpen] = useState(null), [playing, play] = useState(null), box = useRef(null), from = useRef(null);
  /** The list comes back with the keyboard on the plan that played. */
  const back = () => { from.current = playing; play(null); };
  useEffect(() => { if (playing || !from.current) return; box.current.querySelector(`[data-plan="${from.current}"]`)?.focus({ preventScroll: true }); from.current = null; }, [playing]);
  return (
    <section ref={box} aria-label="How each pattern did">
      <h3 style={{ margin: '16px 2px 0', ...type(14.5, 19, 700) }}>By pattern</h3>
      <div style={{ margin: '1px 2px 6px', ...type(13, 18), color: C.ink2 }}>Open one to play its plans again, on the chart as it stood that morning.</div>
      {patterns.map((did) => {
        const { id, name, style, bold, line, points, way, plans } = did, on = open === id, plan = on && plans.find(({ key }) => key === playing), picture = plan && replayOf(facts, { symbol: plan.symbol, pattern: id, planDay: plan.planDay, start: plan.start }), Arrow = on ? ChevronDown : ChevronRight;
        return (
          <div key={id} style={{ borderTop: `1px solid ${tint('white', 12)}` }}>
            <button type="button" aria-expanded={on} onClick={() => { setOpen(on ? null : id); play(null); }} aria-label={`${[name, style].filter(Boolean).join(', ')}. ${line}: ${points}`} style={{ ...ROW, gridTemplateColumns: '16px minmax(0, 1fr) auto 18px', gap: 9, minHeight: 54 }}>
              {bold === null ? <span /> : <Boldness level={bold} height={14} color={C.ink2} />}
              <span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(15, 20, 700) }}>{name}</span><span style={{ display: 'block', ...type(12.5, 17), color: C.ink2 }}>{line}</span></span>
              <Points way={way}>{points}</Points><Arrow aria-hidden="true" size={17} strokeWidth={2.4} style={{ color: C.ink2 }} />
            </button>
            {on && <div style={{ paddingBottom: 12 }}>{picture
              ? <PatternPlay key={plan.key} picture={picture} symbol={plan.symbol} name={plan.name} calm={calm} starts head={<Head did={did} plan={plan} onBack={back} />} close="Back to the list" onClose={back} />
              : plans.map((p) => <Plan key={p.key} plan={p} onPress={() => (p.pattern ? play(p.key) : onSee(p.symbol))} />)}</div>}
          </div>
        );
      })}
    </section>
  );
}
