// src/components/CommandCenter/sections/GuideParts.jsx
//
// The onboarding guide — THE STRIP over the tab, and the small parts its screens share: a figure, a page's head, one card that is typed in,
// and the parts that come in one after another.
//   - THE STRIP names the five parts; those behind the player are checked, the one they are at is marked. Where the words do not fit, the
//     numbers stand with "Step 2 of 5", on a phone without the lines between them. "Skip the guide" is over at once, and for good in this browser.
//   - ONE AFTER ANOTHER (`useArrival`): a part comes in when the one before it has come to rest, so nothing here is timed; a tap brings all
//     of them. With reduced motion everything is there at once.
// No effect, timer, listener or observer.

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import AgentForm from '../../AgentForm/AgentForm';
import { getAgentGrowth } from '../../AgentForm/agentGrowth';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { C, HAIR_2, MONO, PHONE_TARGET, tint } from '../hub/hubStyle';
import { HubLink, Icon } from '../HubParts';

/**
 * The at-rule of the guide's screens that are laid out by the width they have, not the window's. Its name stands in two parts: Tailwind reads this text
 * for its own class names, the name in one piece is one of them, and the app's stylesheet would have a rule more with the guide's switch off too.
 */
export const CONTAINER = `@${'container'}`;

/** The same strip sits in a phone, a tablet and the desktop's column. */
const STRIP_CSS = `[data-hub-guide-strip] { container-type: inline-size; }
[data-hub-guide-strip-top] { display: flex; align-items: center; gap: 12px; min-height: 32px; } [data-hub-guide-strip-top] > ol { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; }
${CONTAINER} (max-width: 879px) { [data-hub-guide-part-name] { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); } [data-hub-guide-part]:not(:last-child) { flex: 1; } }
${CONTAINER} (min-width: 880px) { [data-hub-guide-step] { display: none; } }
${CONTAINER} (max-width: 459px) { [data-hub-guide-strip-top] { flex-wrap: wrap; gap: 0 8px; } [data-hub-guide-strip-top] > ol { flex: none; gap: 5px; } [data-hub-guide-part]:not(:last-child) { flex: none; } [data-hub-guide-part-line] { display: none; } [data-hub-guide-step] { flex: 1; } }`;

function Part({ n, name, at }) {
  const done = n < at;
  const here = n === at;
  const ring = done || here ? C.teal : C.ink3;
  return (
    <li aria-current={here ? 'step' : undefined} data-hub-guide-part={done ? 'done' : here ? 'here' : 'ahead'} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, fontSize: 13, fontWeight: here ? 700 : 500, whiteSpace: 'nowrap', color: here ? C.ink : C.ink2 }}>
      <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 11, fontWeight: 700, lineHeight: 1, border: `1.5px solid ${ring}`, background: done ? C.teal : 'transparent', color: done ? C.bg : here ? C.teal : C.ink2, boxShadow: here ? `0 0 0 4px ${tint('teal', 0.14)}` : 'none' }}>
        {done ? <Icon name="check" size={12} weight={3} /> : n}
      </span>
      <span data-hub-guide-part-name="">{name}</span>
      {n < GUIDE.strip.parts.length ? <span aria-hidden="true" data-hub-guide-part-line="" style={{ flex: '1 1 14px', minWidth: 6, maxWidth: 46, height: 1, background: HAIR_2 }} /> : null}
    </li>
  );
}

/**
 * @param {number} p.part        the part the player is at, from 1
 * @param {string|null} p.line   what to do now, or null
 * @param {string|null} [p.keeps]  with no line: the one whose place is kept, unseen and unread, so what stands under the strip does not move
 * @param {function} [p.onSkip]  the guide is over; none at its end, where the line's own button finishes it
 * @param {object} [p.children]  the line's own button
 */
export function GuideStrip({ part, line, keeps = null, onSkip = null, children = null }) {
  const { parts, step, skip } = GUIDE.strip;
  return (
    <section tabIndex={-1} aria-label={step(part, parts.length)} data-hub-guide-strip={part} style={{ minWidth: 0, borderRadius: 16, border: `1px solid ${tint('teal', 0.22)}`, background: `linear-gradient(100deg, ${tint('teal', 0.08)}, ${tint('gold', 0.05)}), ${C.surface}` }}>
      <style>{STRIP_CSS}</style>
      <div style={{ padding: '9px 14px 12px' }}>
        <div data-hub-guide-strip-top="">
          <ol>
            {parts.map((name, i) => <Part key={name} n={i + 1} name={name} at={part} />)}
          </ol>
          <span aria-hidden="true" data-hub-guide-step="" style={{ fontSize: 13, color: C.ink2, whiteSpace: 'nowrap' }}>{step(part, parts.length)}</span>
          {onSkip ? <HubLink onPress={onSkip} size={13} style={{ color: C.ink2, whiteSpace: 'nowrap', flexShrink: 0 }}>{skip}</HubLink> : null}
        </div>
        {/* Always in the page, so the next line is heard when it takes the place of the one before. */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px 18px' }}>
          <p role="status" data-hub-guide-line="" style={{ margin: line || keeps ? '7px 0 0' : 0, flex: '1 1 260px', minWidth: 0, fontSize: 15.5, fontWeight: 600, lineHeight: 1.4, letterSpacing: '-0.008em', color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{line ?? (keeps ? <span aria-hidden="true" data-hub-guide-line-kept="" style={{ visibility: 'hidden' }}>{keeps}</span> : null)}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

/** One of the two agents: the research agent bare, the archetype in its set. `alive` moves as the app's figures do; the others are drawn once. */
export function GuideFigure({ size, archetype = null, alive = false, paused = false, reducedMotion }) {
  const { coreStage, armorStage } = getAgentGrowth(null);
  const rate = alive ? 'half' : 'still';
  return (
    <span aria-hidden="true" data-hub-guide-figure={archetype ?? 'agent'} style={{ display: 'block', width: size, height: size, flexShrink: 0 }}>
      <AgentForm key={archetype ?? 'agent'} archetype={archetype ?? undefined} mood="idle" coreStage={coreStage} armorStage={armorStage} allegiance="player" size={size} reducedMotion={reducedMotion} bloom="css" batched clip rate={rate} paused={!alive || paused} />
    </span>
  );
}

/** A screen of the guide begins on its heading: `tabIndex` lets it take the focus the screen before it had. */
export function GuideHead({ title, lead = null, center = false, arrive = undefined, id = undefined, size = 22 }) {
  return (
    <header style={{ textAlign: center ? 'center' : 'left', minWidth: 0 }}>
      <h2 ref={arrive} id={id} tabIndex={-1} data-hub-guide-head="" style={{ margin: 0, fontSize: size, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.022em', color: C.ink, textWrap: 'balance', outline: 'none' }}>{title}</h2>
      {lead ? <p style={{ margin: '6px 0 0', fontSize: 14.5, lineHeight: 1.5, color: C.ink2, textWrap: 'balance' }}>{lead}</p> : null}
    </header>
  );
}

/** A part that can go while the focus is in it: the panel, which stays, takes it. Read as the part goes, while it is still there. */
export const handsOn = (el) => () => {
  if (el.contains(document.activeElement)) el.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
};

/** Where a player types. 16 px, so a phone does not zoom into it. */
export const fieldStyle = (over = null) => ({
  appearance: 'none', font: 'inherit', fontSize: 16, lineHeight: 1.4, width: '100%', minWidth: 0, minHeight: PHONE_TARGET + 6, padding: '9px 13px', borderRadius: 12,
  background: C.bg, border: `1px solid ${HAIR_2}`, color: C.ink, resize: 'none', ...over,
});

/** The first is there as the screen opens; each other waits for the one before it. */
export function useArrival(count, reducedMotion) {
  const [arrived, setArrived] = useState(1);
  const upTo = reducedMotion ? count : arrived;
  return { upTo, reducedMotion, all: () => setArrived(count), next: (i) => { if (i === upTo) setArrived((n) => Math.min(count, Math.max(n, i + 1))); } };
}

/** Part `at` (from 1) of an arrival. It is in the page from the start, and can be read and used: only its drawing waits. */
export function Arrive({ at, arrival, as = 'div', y = 16, children, ...rest }) {
  const Box = motion[as];
  const here = at <= arrival.upTo;
  return (
    <Box
      {...rest}
      initial={arrival.reducedMotion ? false : { opacity: 0, y }}
      animate={here ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={motionToken('smooth', { reducedMotion: arrival.reducedMotion })}
      onAnimationComplete={here ? () => arrival.next(at) : undefined}
      data-hub-guide-arrives={here ? 'here' : 'waits'}
    >
      {children}
    </Box>
  );
}
