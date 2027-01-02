// src/components/Flagship/page/WhyPart.jsx
//
// WHY THE PLAN IS THE WAY IT IS: the pattern it rests on, the reason beside each
// of its two prices, what a safe plan watches, and the pattern to play. All of
// it can be looked back on: every line names the price and the day it is from.

import React from 'react';
import { C, EYEBROW, WAY, digits, type } from '../gameStyle';
import { Link } from '../parts/Buttons';
import PatternPlay from '../parts/PatternPlay';
import { Boldness } from '../parts/PlanParts';
import { Heading } from '../parts/Voice';

/** One of the two prices: how it compares with the usual one of its kind, why it is there, and how often the stock went that far lately. */
const Price = ({ name, ink, reason: { price, line, width, seen } }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr)', gap: '0 12px', padding: '10px 0', borderTop: `1px solid ${C.line}` }}>
    <div><div style={{ ...EYEBROW, color: ink }}>{name}</div><div style={{ marginTop: 2, ...digits(15, 20, 700, -0.02), whiteSpace: 'nowrap' }}>{price ?? 'The close'}</div>{width && <div style={{ ...type(11.5, 15, 600), color: C.gold }}>{width}</div>}</div>
    <div style={{ minWidth: 0 }}><div style={type(14, 19)}>{line}</div>{seen && <div style={{ marginTop: 2, ...type(12.5, 17), color: C.ink2 }}>{seen}</div>}</div>
  </div>
);

/** One of the two funds a safe plan watches: the way it has come, with the price at which the plan leaves. */
const Fund = ({ fund: { symbol, name, leaves, now, way, turned, line } }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr) 116px', alignItems: 'center', gap: 12, minHeight: 46 }}>
    <div style={{ minWidth: 0 }}><div style={type(14, 18, 700)}>{symbol}</div><div style={{ ...type(11.5, 14), color: C.ink2 }}>{name}</div></div>
    {line ? (
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: 30, overflow: 'visible' }}>
        {line.at !== null && <path d={`M0 ${line.at}H100`} fill="none" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" style={{ stroke: C.out }} />}
        <path d={line.path} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: turned ? C.out : C.ink }} />
      </svg>
    ) : <span />}
    <div style={{ textAlign: 'right' }}>{now && <div style={{ ...digits(13, 17), color: WAY[way] }}>{now}</div>}<div style={{ ...digits(11, 15, 500), color: turned ? C.out : C.ink2 }}>{leaves}</div></div>
  </div>
);

const Words = ({ children }) => <div style={{ marginTop: 3, ...type(13.5, 19), color: C.ink2 }}>{children}</div>;

/**
 * @param {Object} o.why        reasonsOf's answer
 * @param {Object|null} o.replay replayOf's answer for the plan's own pattern
 * @param {number} o.bold       how bold the plan is
 * @param {Function} o.onAll    to all the patterns of the chart
 */
export default function WhyPart({ why: { pattern, none, also, out, bank, watch }, replay, bold, symbol, name, planDay, calm, onAll }) {
  const rest = pattern ? also : none.others, all = rest && <Words>{rest} <Link size={13.5} onPress={onAll} style={{ margin: '-13px -10px' }}>See {pattern ? 'them all' : 'its patterns'}</Link></Words>;
  return (
    <section aria-label="Why this plan" style={{ marginTop: 22 }}>
      <Heading ink={C.gold} side={pattern?.by}>{pattern ? 'The pattern' : 'Why this plan'}</Heading>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '7px 0 0', ...type(18, 23, 700, -0.01) }}>{pattern && <Boldness level={bold} height={13} />}{pattern ? pattern.name : none.title}</h3>
      <div style={{ marginTop: 3, ...type(14.5, 20) }}>{pattern ? pattern.saw : none.line}</div>
      {pattern && <Words>{pattern.why}</Words>}
      {!pattern && all}
      <div style={{ marginTop: 11, borderBottom: `1px solid ${C.line}` }}><Price name="Get out" ink={C.out} reason={out} /><Price name="Bank" ink={C.bank} reason={bank} /></div>
      {watch && (
        <div style={{ marginTop: 11 }}>
          <Heading ink={C.teal}>What it watches</Heading>
          <div style={{ margin: '3px 0 4px', ...type(14, 19) }}>{watch.line}</div>
          {watch.funds.map((fund) => <Fund key={fund.symbol} fund={fund} />)}
        </div>
      )}
      {replay && <div style={{ marginTop: 13 }}><PatternPlay key={`${symbol}:${replay.pattern}:${planDay}`} picture={replay} symbol={symbol} name={name} calm={calm} /></div>}
      {pattern && all && <div style={{ marginTop: 8 }}>{all}</div>}
    </section>
  );
}
