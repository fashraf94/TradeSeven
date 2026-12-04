// src/components/Research/ChartRead/ChartReadCards.jsx
//
// The Chart view's read — THE STRIP'S CARDS (build prompt of 3 Dec 2026, ST-2, ST-3, ST-8, ST-11; round 7 B, C). One
// card per step of the strip: the read, a rule, the patterns not read. Every word is the strip model's (strip.js), which
// takes every word from chartReadCopy.js; this file holds none.
//   ReadCard     eyebrow and date, the change chip, the glyph and the lead, the complication, the footnotes
//   RuleCard     "{n} of {total} · {group}", the result's glyph and the mark numbers, the rule's name, its two sides with
//                their labels, one plain line — its definition, or the record's "Not met" line when it was not met
//   NotReadCard  outside an uptrend: "Entry patterns · not read" and why that is not a fail (ST-3)
// On the Battle chart (ST-11) a card is plain text: no mark numbers, nothing lit.

import React from 'react';
import { ST, MONO, tint } from '../Sheet/sheetTheme.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { Glyph } from './ChartReadBand.jsx';

const eyebrow = (color) => ({ fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color, lineHeight: '13px' });
const mono = (size, color, lh = 1.4) => ({ fontFamily: MONO, fontSize: size, color, lineHeight: lh });
/** The card's box (round 7's r7Card): it fills its cell, so every card of the strip is as tall as the tallest. */
export const CARD_BOX = Object.freeze({ boxSizing: 'border-box', height: '100%', background: ST.surface, borderRadius: 12, padding: '8px 12px 10px', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 });
export const RESULT_GLYPH = Object.freeze({ pass: ['✓', ST.green], fail: ['✗', ST.ink2], unknown: ['–', ST.ink3], quiet: ['·', ST.ink3] });

/** A mark's number in a small square (round 6 R6N); filled when lit. */
export function MarkNumber({ n, lit }) {
  return (
    <span data-mark-number={n} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 15, height: 15, borderRadius: 3, border: `1px solid ${ST.ink}`, fontFamily: MONO, fontSize: 9.5, fontWeight: 700, lineHeight: 1, color: lit ? ST.bg : ST.ink, background: lit ? ST.ink : 'transparent', flexShrink: 0, boxSizing: 'border-box' }}>{n}</span>
  );
}

/** FX-4 / ST-8: on 1W with SMA on, a card that cites marks 1 – 3 says where they went. */
function WeeklyNote({ show }) {
  return show ? <span data-strip-weekly-note style={mono(10.5, ST.ink3)}>{C.weeklyAveragesNote}</span> : null;
}

export function ReadCard({ card, weeklyNote = false }) {
  return (
    <div data-strip-card-kind="read" style={CARD_BOX}>
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0 8px', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span style={eyebrow(ST.ink2)}>{card.eyebrow}</span>
        {card.asOf && <span data-chart-read-asof style={mono(10, ST.ink2, '13px')}>{card.asOf}</span>}
      </span>
      {card.change && <span data-chart-read-change style={{ alignSelf: 'flex-start', ...mono(11, ST.ink), fontWeight: 600, border: `1px solid ${ST.hair}`, borderRadius: 6, padding: '1px 7px' }}>{card.change}</span>}
      <span style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <Glyph kind={card.glyph} />
        <span data-chart-read-lead style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: 1.35, color: ST.ink, overflowWrap: 'break-word' }}>
          {card.lead && <b style={{ fontWeight: 700 }}>{card.lead}</b>}{card.rest}
        </span>
      </span>
      {card.second && <span data-chart-read-second style={{ fontSize: 12.5, lineHeight: 1.35, color: ST.ink2, paddingLeft: 17 }}>{card.second}</span>}
      {card.notes.map((n) => <span key={n} data-chart-read-note style={{ ...mono(10.5, ST.ink3), paddingLeft: 17 }}>{n}</span>)}
      <WeeklyNote show={weeklyNote} />
    </div>
  );
}

export function RuleCard({ card, battle = false, weeklyNote = false }) {
  const [glyph, color] = RESULT_GLYPH[card.result] || RESULT_GLYPH.unknown;
  const quiet = card.result === 'quiet';
  return (
    <div data-strip-card-kind="rule" data-check-result={card.result} style={CARD_BOX}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '2px 8px', flexWrap: 'wrap', minHeight: 15 }}>
        <span data-strip-card-place style={eyebrow(ST.ink2)}>{card.place}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <span role="img" aria-label={C.resultWords[card.result] ?? C.resultWords.unknown} style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, lineHeight: '15px', color }}>{glyph}</span>
          {/* ST-11: on the Battle chart no mark numbers (the Battle chart draws no marks). */}
          {!battle && card.marks.map((n) => <MarkNumber key={n} n={n} lit />)}
        </span>
      </span>
      <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: quiet ? ST.ink2 : ST.ink }}>{card.name}</span>
      <span style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 10 }}>
        {card.sides.map(([v, k]) => (
          <span key={`${k}${v}`} style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <b data-strip-side-value style={{ ...mono(13, quiet ? ST.ink2 : ST.ink, '17px'), fontWeight: 700 }}>{v}</b>
            <span style={{ ...mono(10.5, ST.ink2, '14px'), overflowWrap: 'break-word' }}>{k}</span>
          </span>
        ))}
      </span>
      {card.notMet
        ? <span data-strip-not-met style={{ fontSize: 12, lineHeight: 1.35, color: ST.ink }}>{card.notMet}</span>
        : <span style={{ fontSize: 12, lineHeight: 1.35, color: ST.ink2 }}>{card.def}</span>}
      <WeeklyNote show={weeklyNote} />
    </div>
  );
}

export function NotReadCard({ card }) {
  return (
    <div data-strip-card-kind="notRead" style={{ ...CARD_BOX, background: tint(ST.ink, 4) }}>
      <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: ST.ink2 }}>{card.title}</span>
      <span style={{ fontSize: 12.5, lineHeight: 1.4, color: ST.ink2 }}>{card.body}</span>
    </div>
  );
}
