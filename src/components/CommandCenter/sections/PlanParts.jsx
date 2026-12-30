// src/components/CommandCenter/sections/PlanParts.jsx
//
// The Plans tab, session 2 — THE SMALL PARTS its box, its run, its board and a plan's page share: a plain line, the card of one with something
// under it, the pill a direction is picked with, the focus a part hands on as it goes (the guide's screens take that from here too), words for a
// screen reader alone, a plan's level in words, and the ring.
//
// THE RING (the founder's ruling of 22 Dec 2026): two halves that never meet. The left is the research, its three parts lit by the level;
// the right is the archetype's. A plan with no archetype has no right half at all: the drawing closes up to the left half's own width.
// Nothing is ever written inside it, and it is never drawn without the level's words and counts beside it (they say it to a screen reader,
// so the ring itself is hidden from one).
// No effect, timer, listener or observer.

import React from 'react';
import { HUB_COPY, PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { ringLitOf } from '../hub/planBoardModel';

/** The card a plain line stands in, for a line that has something under it (RunPanel.jsx). */
export const lineCardStyle = (over = null) => ({ borderRadius: 14, border: `1px solid ${HAIR}`, background: C.surface, padding: '16px 16px 17px', fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere', ...over });

/** One plain line on the tab. */
export function PlansLine({ children, ...rest }) {
  return <div {...rest} style={lineCardStyle()}>{children}</div>;
}

/** What a direction is picked with: an offered one (DirectionBox.jsx), or a company the last run found (RunPanel.jsx). */
export function pillStyle({ picked = false, off = false }) {
  const edge = picked ? C.teal : HAIR_2;
  return {
    appearance: 'none', font: 'inherit', cursor: off ? 'not-allowed' : 'pointer', minHeight: PHONE_TARGET, padding: '4px 14px', borderRadius: 22, textAlign: 'left',
    background: picked ? tint('teal', 0.1) : 'transparent', border: `1px solid ${edge}`, color: picked ? C.ink : C.ink2,
  };
}

/** A part that can go while the focus is in it: the panel, which stays, takes it. Read as the part goes, while it is still there. */
export const handsOn = (el) => () => {
  if (el.contains(document.activeElement)) el.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
};

/** Words only a screen reader is given. */
export function Unseen({ children }) {
  return <span style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{children}</span>;
}

/** The player's own words, or the direction a plan came from, in quotes. Text only; none sent, none drawn. */
export const quoted = (words) => (words ? `"${words}"` : null);

/** Facts on one line, each only when the server sent it. */
export const joined = (...facts) => facts.filter(Boolean).join(HUB_COPY.sep);
/** What follows a name on its line, or nothing. */
export const after = (fact) => (fact ? `${HUB_COPY.sep}${fact}` : null);

/** A run's box and the row it becomes are one thing to the motion library. None with reduced motion: nothing travels. */
export const planLayoutId = (id, reducedMotion) => (reducedMotion ? undefined : `hub-plan-${id}`);
export const planLayoutOf = (reducedMotion) => {
  if (reducedMotion) return false;
  return 'position';
};

/** The level with its counts, or that it is not known yet; and the archetype's own words when the plan has them. Spans: it sits in a button too. */
export function EvidenceWords({ row }) {
  const { evidence, archetype } = row;
  return (
    <span data-hub-plan-evidence="" style={{ display: 'block', fontSize: 12.5, lineHeight: 1.45, color: C.ink2, overflowWrap: 'anywhere', textWrap: 'pretty' }}>
      {evidence ? <><strong style={{ color: C.ink, fontWeight: 600 }}>{evidence.words}</strong>{after(evidence.counts)}</> : PLANS.board.notKnown}
      {archetype ? <span style={{ display: 'block' }}><strong style={{ color: C.gold, fontWeight: 600 }}>{archetype.name}</strong>{after(archetype.words)}</span> : null}
    </span>
  );
}

/** An arc of the ring, in degrees clockwise from the top. */
function arcOf(size, stroke, from, to) {
  const middle = size / 2;
  const r = middle - stroke / 2 - 1;
  const at = (deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(middle + r * Math.cos(a)).toFixed(2)} ${(middle + r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(from)}A${r} ${r} 0 0 1 ${at(to)}`;
}

/** Three parts on the left, from the foot to the top; the archetype's half on the right, only when the row has one. */
export function PlanRing({ evidence, archetype = null, size = 48 }) {
  const stroke = size > 80 ? 8 : 5;
  const lit = ringLitOf(evidence);
  const width = archetype ? size : size / 2;
  const part = (from, to, color) => <path key={from} d={arcOf(size, stroke, from, to)} fill="none" strokeWidth={stroke} style={{ stroke: color }} />;
  return (
    <svg data-hub-plan-ring={archetype ? 'two' : 'one'} data-hub-plan-ring-lit={lit} width={width} height={size} viewBox={`0 0 ${width} ${size}`} aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      {[0, 1, 2].map((i) => part(190 + i * 56, 238 + i * 56, i < lit ? C.teal : tint('scrim', 0.14)))}
      {archetype ? part(10, 170, C.gold) : null}
    </svg>
  );
}
