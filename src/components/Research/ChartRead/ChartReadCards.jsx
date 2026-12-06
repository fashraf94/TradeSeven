// src/components/Research/ChartRead/ChartReadCards.jsx
//
// The Chart view's read — THE STRIP'S CARDS (build prompt of 3 Dec 2026, ST-2, ST-3, ST-8, ST-11; round 7 B, C). One
// card per step of the strip: the read, a rule, the patterns not read. Every word is the strip model's (strip.js), which
// takes every word from chartReadCopy.js; this file holds none.
//   ReadCard     eyebrow and date, the change chip, the glyph and the lead, the complication, the footnotes
//   RuleCard     "{n} of {total} · {group}", the result's glyph and the mark numbers, the rule's name, its two sides with
//                their labels, one plain line — its definition, or the record's "Not met" line when it was not met
//   NotReadCard  outside an uptrend: "Entry patterns · not read" and why that is not a fail (ST-3)
//   LevelsCard   the setup's levels (LV-4 – LV-8): the stop and the target with the marks they cite, the reward against
//                the risk, "Below 1:1 at this close.", the line from today's price, the footer — or LV-6's, or LV-7's one line;
//                from LEVELS_TWO_COL_MIN wide the stop and the target side by side (FA-8)
// On the Battle chart (ST-11) a card is plain text: no mark numbers, nothing lit.

import React from 'react';
import { ST, MONO, tint } from '../Sheet/sheetTheme.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { Glyph } from './ChartReadBand.jsx';

const eyebrow = (color) => ({ fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color, lineHeight: '13px' });
const mono = (size, color, lh = 1.4) => ({ fontFamily: MONO, fontSize: size, color, lineHeight: lh });
/**
 * The card's box (round 7's r7Card). NR-2 (build prompt of 5 Dec 2026): laid out on its own content — no card stretches to
 * its cell (the strip's cell is as tall as its tallest card, NR-1), and the padding is round 7's.
 */
export const CARD_BOX = Object.freeze({ boxSizing: 'border-box', background: ST.surface, borderRadius: 12, padding: '8px 12px 10px', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 });
/**
 * NR-2: below this window width (px) the Read card's one header line drops the eyebrow's letter spacing and half a pixel of
 * size, so its longest form ("Daily · unadjusted · Wed Dec 30 close", 37 characters) stays one line in the widest mono face
 * a phone draws (SF Mono / Menlo, 0.6 em) — at 320 px the card holds 208 px of text; the eyebrow's own spacing needs 253.
 */
export const READ_HEADER_FULL_MIN = 375;
const HEADER_TIGHT = Object.freeze({ fontSize: 9, letterSpacing: 0 });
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

/** `tight` (NR-2): the window is narrower than READ_HEADER_FULL_MIN — the header's tight form. */
export function ReadCard({ card, weeklyNote = false, tight = false }) {
  return (
    <div data-strip-card-kind="read" style={CARD_BOX}>
      {/* NR-2: one header line; FX-3's behind line, in its own words, on a line of its own only while it applies. */}
      <span data-chart-read-header style={tight ? { ...eyebrow(ST.ink2), ...HEADER_TIGHT } : eyebrow(ST.ink2)}>{card.header}</span>
      {card.behind && <span data-chart-read-asof style={mono(10, ST.ink2, '13px')}>{card.behind}</span>}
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

/**
 * LV-4: one level — its word (in its plan line's colour), its price and the mark it cites, its risk or reward under it.
 * `column` (FA-8): one of two side by side — the word over the price; else a row, the word beside it.
 */
function LevelRow({ level, tone, battle, column = false }) {
  const word = <span data-levels-word style={{ ...eyebrow(tone === 'stop' ? ST.red : ST.green), fontSize: 10 }}>{level.word}</span>;
  return (
    <span data-levels-row={tone} style={column
      ? { display: 'flex', flexDirection: 'column', minWidth: 0 }
      : { display: 'grid', gridTemplateColumns: '54px minmax(0, 1fr)', columnGap: 8, alignItems: 'baseline' }}>
      {word}
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 6px' }}>
          <b data-levels-price style={{ ...mono(13.5, ST.ink, '18px'), fontWeight: 700 }}>{level.price}</b>
          {/* ST-11: on the Battle chart no mark numbers, so no cite at all ("below" alone would point at nothing). */}
          {!battle && level.cite != null && (
            <span data-levels-cite={level.cite} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, ...mono(10.5, ST.ink2, '15px') }}>
              <span>{level.side}</span><MarkNumber n={level.cite} lit />
            </span>
          )}
        </span>
        <span data-levels-cost style={{ ...mono(10.5, ST.ink2, '14px'), overflowWrap: 'break-word' }}>{level.cost}</span>
      </span>
    </span>
  );
}

/**
 * The setup's levels (build prompt of 3 Dec 2026, LV-4 – LV-8; R7-1): the strip's last card, and on a wide screen the card
 * under the chart (LV-10). Every word is levelsCard.js's (from chartReadCopy.js). No button (LV-11). Laid out in rows that
 * wrap inside the card, so nothing overlaps or is cut at 390 or 320 (LV-8).
 * `twoCol` (FA-8, founder Q-9): the window is LEVELS_TWO_COL_MIN wide or more — with a target, the stop and the target side
 * by side (each with its price, cite and risk or reward), then the ratio, LV-5's line and the footer; LV-6 and LV-7 keep
 * their own shapes.
 */
export function LevelsCard({ card, battle = false, twoCol = false }) {
  if (card.state === 'unavailable') {
    return (
      <div data-strip-card-kind="levels" data-levels-state="unavailable" style={CARD_BOX}>
        <span data-levels-line style={{ fontSize: 12.5, lineHeight: 1.4, color: ST.ink2 }}>{card.line}</span>
      </div>
    );
  }
  // "Below 1:1 at this close." — LT-1 (founder Q-1, 5 Dec 2026): beside the ratio, in its row, in the note's smaller type
  // (the read card's notes': mono 10.5 at their line, 1.4), so where the row cannot hold all three (390: about 305 px
  // needed, 275 there) it wraps under the ratio on a note's line, not the ratio's 18 px. Still a reading of the number,
  // never a warning (LV-4): in ink 2, the cites' ink, never a tone.
  const ratioStyle = { ...mono(13.5, ST.ink, '18px'), fontWeight: 700 };
  const belowOneStyle = mono(10.5, ST.ink2);
  const pair = twoCol && !!card.target;
  return (
    // FA-8: side by side the card keeps the rule cards' own gap (CARD_BOX's 4); stacked, its own 6. LT-1: "Below 1:1 at this
    // close." rides in the ratio's row at every width (wrapping under it, no gap of its own).
    <div data-strip-card-kind="levels" data-levels-state={card.state} data-levels-cols={pair ? '2' : '1'} style={{ ...CARD_BOX, gap: pair ? 4 : 6 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0 8px', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span data-levels-title style={eyebrow(ST.ink2)}>{card.title}</span>
        <span data-levels-asof style={mono(10, ST.ink2, '13px')}>{card.asOf}</span>
      </span>
      {pair ? (
        <span data-levels-pair style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 10 }}>
          <LevelRow level={card.stop} tone="stop" battle={battle} column />
          <LevelRow level={card.target} tone="target" battle={battle} column />
        </span>
      ) : (<>
        <LevelRow level={card.stop} tone="stop" battle={battle} />
        {card.target
          ? <LevelRow level={card.target} tone="target" battle={battle} />
          : <span data-levels-prior-high style={{ fontSize: 12.5, lineHeight: 1.35, color: ST.ink }}>{card.priorHigh}</span>}
      </>)}
      {card.ratio != null && (
        <span data-levels-ratio-row style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 8px' }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.35, color: ST.ink }}>{card.ratioWord}</span>
          <span data-levels-ratio style={ratioStyle}>{card.ratio}</span>
          {card.belowOne && <span data-levels-below-one style={belowOneStyle}>{card.belowOne}</span>}
        </span>
      )}
      {card.today && <span data-levels-today style={{ fontSize: 12, lineHeight: 1.35, color: ST.ink }}>{card.today}</span>}
      {/* FA-1 (on a battle mount, whose plan it is not) — LT-1: in the footer's row and type, on the footer's line where it
          fits, else wrapping under it. */}
      <span data-levels-foot-row style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 6px' }}>
        <span data-levels-foot style={{ ...mono(10, ST.ink3, '13px'), overflowWrap: 'break-word', minWidth: 0 }}>{card.foot}</span>
        {card.agentLine && <span data-levels-agent style={{ ...mono(10, ST.ink2, '13px'), overflowWrap: 'break-word', minWidth: 0 }}>{card.agentLine}</span>}
      </span>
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
