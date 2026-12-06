// src/components/Research/ChartRead/ChartReadStrip.jsx
//
// The Chart view's read — THE RULE STRIP ON A PHONE (build prompt of 3 Dec 2026, ST-1 – ST-8, ST-11, ST-12; CL-1, CL-2;
// round 7 B). Under the chart, which keeps one height: the group tabs, then one card at a time. A horizontal swipe on the
// card, or a tap on either edge, moves one card; a tab jumps to its group's first card (ST-5, ST-4). Each edge is a tap
// target 44 px wide at least and names the card it moves to; the first card has no left edge, the last no right one.
// Reduced motion: the card changes without sliding (BUILD_RULES §11 'smooth' otherwise).
//
// Every card is laid in one grid cell (only the shown one visible; the others hidden, inert and out of the
// accessibility tree), so the strip is as tall as its tallest card and never changes height when the card changes
// (ST-1). The swipe is the card's own pointer events with `touch-action: pan-y` — the page still scrolls vertically, and a
// swipe here never reaches the chart (ST-6). Every word is the model's (strip.js → chartReadCopy.js).

import React, { useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';
import { ST, MONO } from '../Sheet/sheetTheme.js';
import { motionToken } from '../../../theme/motion.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { tabOfCard } from './strip.js';
import { WEEKLY_AVERAGES_HIDE } from './chartProps.js';
import { ReadCard, RuleCard, NotReadCard, LevelsCard } from './ChartReadCards.jsx';

/** ST-5: a horizontal move at least this long (and longer than it is tall) is a swipe. */
export const SWIPE_MIN_PX = 40;
/** ST-5: an edge's tap target. */
export const EDGE_PX = 44;
// `outline: revert` after `all: unset`: the browser's own focus ring comes back on :focus-visible (review RS2-8).
const bare = { all: 'unset', boxSizing: 'border-box', outline: 'revert' };

function Chevron({ dir }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <path d={dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Edge({ dir, card, onStep }) {
  // No neighbour: the edge's room is kept, so the card's cell is one width on every card and never re-wraps (review RS2-4).
  if (!card) return <span aria-hidden="true" style={{ flex: `0 0 ${EDGE_PX}px` }} />;
  return (
    <button type="button" data-strip-edge={dir < 0 ? 'prev' : 'next'} aria-label={dir < 0 ? C.edgePrevious(card.name) : C.edgeNext(card.name)} onClick={(e) => onStep(e.currentTarget === document.activeElement)}
      style={{ ...bare, cursor: 'pointer', flex: `0 0 ${EDGE_PX}px`, minHeight: 44, display: 'flex', justifyContent: dir < 0 ? 'flex-start' : 'flex-end', color: ST.ink2 }}>
      <span style={{ width: 36, borderRadius: dir < 0 ? '0 12px 12px 0' : '12px 0 0 12px', background: ST.surface, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 10, gap: 4 }}>
        <Chevron dir={dir} />
        <span data-strip-edge-tag style={{ fontFamily: MONO, fontSize: 9, lineHeight: '11px', color: ST.ink2, textAlign: 'center', overflowWrap: 'anywhere' }}>{card.tag}</span>
      </span>
    </button>
  );
}

/** ST-8 / FX-4: a card that cites marks 1 – 3 carries the weekly note on 1W with SMA on (never on the Battle chart). */
const citesHidden = (card) => (card.lit || []).some((n) => WEEKLY_AVERAGES_HIDE.includes(n));

function Card({ card, battle, weeklyHide, levelsTwoCol, headerTight = false }) {
  // ST-8 / FX-4: on 1W with SMA on, a card that cites marks 1 – 3 says where they went.
  const weeklyNote = weeklyHide && !battle && citesHidden(card);
  if (card.kind === 'read') return <ReadCard card={card} weeklyNote={weeklyNote} tight={headerTight} />;
  if (card.kind === 'rule') return <RuleCard card={card} battle={battle} weeklyNote={weeklyNote} />;
  if (card.kind === 'notRead') return <NotReadCard card={card} />;
  // LV-4: the setup's levels, the strip's last card where it exists (the modal appends it, levelsCard.js withLevels).
  if (card.kind === 'levels') return <LevelsCard card={card} battle={battle} twoCol={levelsTwoCol} />;
  return null;
}

/**
 * NR-1 (build prompt of 5 Dec 2026): every state the strip can show in this open, each card at its tallest — the weekly
 * note on where 1W with SMA on would add it, and on a battle mount the other chart's cards (`others`: the Battle chart's
 * plain text, or 1D's with its numbers and notes) — laid hidden in the cards' one cell, so the cell is as tall as the
 * tallest card of any state, from the first frame, and no swipe, tab, pill or timeframe later makes it grow. The levels
 * card's line from today's price (LV-5) in each sentence a live price can give it this open (`todaySizes`:
 * levelsCard.js levelsTodaySizes), wherever the card has a target — its line shown now or not yet (review RT1-2: the
 * session's open, or the header's price coming in after the read, adds the line mid-open). Pure.
 * @returns {Array<{ key: string, card: object, battle: boolean, weeklyHide: boolean }>}
 */
export function sizersOf(cards, { battle = false, weeklyHide = false, others = null, todaySizes = null } = {}) {
  const out = [];
  const sizes = Array.isArray(todaySizes) ? todaySizes : [];
  const todays = (c, prefix, b, w) => {
    if (c.kind !== 'levels' || c.state !== 'full') return;
    sizes.forEach((t, i) => { if (t !== c.today) out.push({ key: `${prefix}t${i}:${c.key}`, card: { ...c, today: t }, battle: b, weeklyHide: w }); });
  };
  // The weekly note on 1W with SMA on (never on the Battle chart): where it is not shown now, a copy with it.
  if (!battle && !weeklyHide) for (const c of cards) if (citesHidden(c)) out.push({ key: `w:${c.key}`, card: c, battle: false, weeklyHide: true });
  for (const c of cards) todays(c, '', battle, weeklyHide);
  for (const o of Array.isArray(others?.cards) ? others.cards : []) {
    const b = others.battle === true;
    out.push({ key: `o:${o.key}`, card: o, battle: b, weeklyHide: false });
    if (!b && citesHidden(o)) out.push({ key: `ow:${o.key}`, card: o, battle: false, weeklyHide: true });
    todays(o, 'o', b, false);
  }
  return out;
}

/**
 * @param {{ strip: { cards: object[], tabs: object[] }, index: number, onIndex: (i: number) => void, battle?: boolean,
 *   weeklyHide?: boolean, reducedMotion?: boolean, style?: object }} p
 *   `battle`: the Battle chart shows (ST-11) — cards are plain text; edges and swipe still step. `weeklyHide`: 1W with SMA
 *   on (marks 1 – 3 not drawn). `style`: the strip's box. `ref`: the strip's section (the modal reads where it is, for the
 *   back bar, ST-10, and NR-1 its height). `levelsTwoCol`: the window is wide enough for the levels card's stop and target
 *   side by side (FA-8). `headerTight`: the window is narrower than READ_HEADER_FULL_MIN (NR-2). `others`: on a battle
 *   mount, the other chart's strip — { cards, battle } — sized for, never shown (NR-1). `todaySizes`: the levels card's
 *   line from today's price in each sentence it can take this open (NR-1), sized for, never shown.
 */
export default function ChartReadStrip({ strip, index, onIndex, battle = false, weeklyHide = false, levelsTwoCol = false, headerTight = false, others = null, todaySizes = null, reducedMotion = false, style = undefined, ref = undefined }) {
  const { cards, tabs } = strip;
  const sizers = sizersOf(cards, { battle, weeklyHide, others, todaySizes });
  const at = Math.min(Math.max(0, index), cards.length - 1);
  const shownRef = useRef(null);
  const lastRef = useRef(at);
  useLayoutEffect(() => {
    const from = lastRef.current;
    lastRef.current = at;
    if (from === at || reducedMotion || !shownRef.current) return undefined;
    let controls = null;
    try {
      controls = animate(shownRef.current, { x: [at > from ? 24 : -24, 0], opacity: [0.5, 1] }, motionToken('smooth', { reducedMotion }));
    } catch { controls = null; }
    return () => { if (controls && typeof controls.stop === 'function') controls.stop(); };
  }, [at, reducedMotion]);

  const go = (i) => { if (i >= 0 && i < cards.length && i !== at) onIndex(i); };
  // A focused edge that goes (the first or the last card) hands the focus to the edge that stays (review RS2-7).
  const handoffRef = useRef(null);
  useLayoutEffect(() => {
    const d = handoffRef.current;
    handoffRef.current = null;
    const section = shownRef.current?.closest('[data-chart-read-strip]');
    if (d == null || !section || section.querySelector(`[data-strip-edge="${d < 0 ? 'prev' : 'next'}"]`)) return;
    section.querySelector(`[data-strip-edge="${d < 0 ? 'next' : 'prev'}"]`)?.focus();
  }, [at]);
  // ST-4: the tab just tapped is the one marked — outside an uptrend the three pattern tabs share the not-read card, so
  // the card alone cannot say which (review RS1-6). An edge or a swipe forgets it; the card's own tab is marked then.
  const [picked, setPicked] = useState(null);
  const step = (i) => { setPicked(null); go(i); };
  const swipe = useRef(null);
  const onPointerDown = (e) => { swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return;
    step(dx < 0 ? at + 1 : at - 1);
  };
  const onPointerCancel = () => { swipe.current = null; };
  const pickedTab = picked ? tabs.find((t) => t.key === picked) : null;
  const tabKey = pickedTab && pickedTab.index === at ? picked : tabOfCard(strip, at);

  return (
    <section ref={ref} aria-label={C.stripLabel} data-chart-read-strip="" data-strip-index={at} style={{ display: 'flex', flexDirection: 'column', ...(style || {}) }}>
      <div role="tablist" aria-label={C.tabsLabel} data-strip-tabs style={{ flexShrink: 0, display: 'flex', padding: '0 4px', borderBottom: `1px solid ${ST.hair}` }}>
        {tabs.map((t) => {
          const on = t.key === tabKey;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} data-strip-tab={t.key} {...(t.dim ? { 'data-strip-tab-dim': '' } : {})} onClick={() => { setPicked(t.key); go(t.index); }}
              style={{ ...bare, cursor: 'pointer', flex: '1 1 auto', minWidth: 44, minHeight: 44, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 2px', boxShadow: on ? `inset 0 -2px 0 ${ST.teal}` : 'none' }}>
              <span style={{ fontSize: 11.5, fontWeight: on ? 700 : 600, lineHeight: '15px', color: t.dim ? ST.ink3 : on ? ST.ink : ST.ink2, whiteSpace: 'nowrap' }}>{t.label}</span>
              {t.sub && <span data-strip-tab-sub style={{ fontFamily: MONO, fontSize: 9.5, lineHeight: '13px', color: t.dim ? ST.ink3 : ST.ink2, whiteSpace: 'nowrap' }}>{t.sub}</span>}
            </button>
          );
        })}
      </div>
      {/* NR-1: the track is as tall as its cell — the tallest card of every state — and never stretches past it. */}
      <div data-strip-track style={{ display: 'flex', alignItems: 'stretch', padding: '8px 0' }}>
        <Edge dir={-1} card={cards[at - 1]} onStep={(focused) => { if (focused) handoffRef.current = -1; step(at - 1); }} />
        <div data-strip-cards onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
          style={{ flex: 1, minWidth: 0, display: 'grid', touchAction: 'pan-y' }}>
          {cards.map((c, i) => {
            const shown = i === at;
            return (
              <div key={c.key} ref={shown ? shownRef : undefined} data-strip-card={c.key} {...(shown ? { 'data-strip-shown': '' } : { 'aria-hidden': true, inert: true })}
                style={{ gridArea: '1 / 1', minWidth: 0, visibility: shown ? 'visible' : 'hidden' }}>
                <Card card={c} battle={battle} weeklyHide={weeklyHide} levelsTwoCol={levelsTwoCol} headerTight={headerTight} />
              </div>
            );
          })}
          {/* NR-1: the other states' cards at their tallest, hidden, inert and out of the accessibility tree — they size the
              cell, nothing else. */}
          {sizers.map((z) => (
            <div key={z.key} data-strip-sizer={z.key} aria-hidden inert style={{ gridArea: '1 / 1', minWidth: 0, visibility: 'hidden', pointerEvents: 'none' }}>
              <Card card={z.card} battle={z.battle} weeklyHide={z.weeklyHide} levelsTwoCol={levelsTwoCol} headerTight={headerTight} />
            </div>
          ))}
        </div>
        <Edge dir={1} card={cards[at + 1]} onStep={(focused) => { if (focused) handoffRef.current = 1; step(at + 1); }} />
      </div>
    </section>
  );
}

/** ST-9: the plot's top line at rest (chartRead.js todayTopLineOf's model), drawn in the OHLC row's place. */
export function TopLine({ top }) {
  return (
    <>
      <span style={{ letterSpacing: '0.04em' }}>{top.lead}</span>
      <b style={{ color: ST.ink, fontWeight: 700 }}>{top.price}</b>
      {top.time && <span>{`· ${top.time}`}</span>}
      {top.clauses.map((c) => (
        <span key={`${c.side}${c.marks.join('')}`} data-top-line-clause={c.marks.join('')} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <span>{`· ${c.side}`}</span>
          {c.marks.map((n) => <TopLineMark key={n} n={n} />)}
        </span>
      ))}
    </>
  );
}

function TopLineMark({ n }) {
  return <span data-mark-number={n} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 13, height: 13, borderRadius: 3, boxSizing: 'border-box', border: `1px solid ${ST.ink}`, fontFamily: MONO, fontSize: 8.5, fontWeight: 700, lineHeight: 1, color: ST.bg, background: ST.ink }}>{n}</span>;
}
