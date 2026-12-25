// src/components/CommandCenter/sections/GuidePoints.jsx
//
// The onboarding guide, part 4 — THE POINTERS ON A PLAN'S PAGE (F2 to F7 of the approved words): a short card under the part of the page it is
// about, a ring round that part, and a shade over the rest. Which one stands, with which words, is sections/GuidedPage.jsx's to say; this draws it.
//   - THE CARD IS DRAWN INSIDE THE PAGE, under the part itself, so nothing is measured and it goes where the part goes.
//   - IT NEVER REDRAWS THE PAGE. The part keeps its place in the page whether or not a pointer stands at it, so a control that is being
//     pressed, a player that is open and a text that is read stay what they are.
//   - IT BLOCKS NOTHING. The page can be used under the shade, and the hub's sheets and the app's own bars lie over it.
//   - It comes into view as it comes, gliding, or at once with reduced motion.
// Every part asks for the page's pointers itself; on a page that has none it draws the part and nothing else.
// No effect, timer, listener or observer.

import React, { use, useId } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { GuidePointsContext } from '../hub/guideContext';
import { POINTS } from '../hub/guideModel';
import { C, PHONE_TARGET, tint } from '../hub/hubStyle';
import { HubButton, Label, useHubComposition } from '../HubParts';

/** Over the page's own parts, under the hub's strip and sheets (hub/hubStyle.js HUB_LAYERS). */
const LAYER = 8;
/** How far the ring stands off its part, over it, beside it and under it: on a card's own edge; round a line, between the lines over and under it; round a control, with air. */
const RINGS = /* @__PURE__ */ Object.freeze({ card: [3, 3, 3], line: [0, 9, 3], control: [10, 9, 10] });

/** Where the walk is: a dot for each pointer the page has. */
function Dots({ of, at }) {
  return Array.from({ length: of }, (_, i) => <span key={i} aria-hidden="true" data-hub-guide-point-dot={i <= at ? 'on' : 'off'} style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: C.bg, opacity: i <= at ? 0.85 : 0.22 }} />);
}

/**
 * The card. Light on the dark page. On the phone it is as wide as the page, or as the card its part is; on a wide page it lies against the
 * part's near edge, or (`end`) its far one, for a part at the page's right.
 */
function PointCard({ card, ring, end }) {
  const id = useId();
  const phone = useHubComposition() === 'phone';
  const wide = phone ? ring === RINGS.card ? { left: 0, right: 0 } : { left: 0, width: 'min(362px, 100vw - 28px)' } : { [end ? 'right' : 'left']: 0, width: 340 };
  const { at, title, text, place, of, onNext, onClose, arrive, reducedMotion } = card;
  return (
    <motion.div
      ref={arrive}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      data-hub-guide-point={at}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionToken('snappy', { reducedMotion })}
      style={{
        position: 'absolute', top: `calc(100% + ${ring[2] + 11}px)`, ...wide, boxSizing: 'border-box', padding: '15px 17px 12px',
        // Its part stays on the screen with it when the page glides up to the two of them.
        scrollMarginTop: 170, scrollMarginBottom: 14,
        borderRadius: 16, background: C.ink, color: C.bg, boxShadow: `0 20px 60px ${tint('shadow', 0.6)}`, outline: 'none',
      }}
    >
      <h3 id={`${id}-title`} style={{ margin: 0, fontSize: 16.5, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.012em', overflowWrap: 'anywhere' }}>{title}</h3>
      <p id={`${id}-text`} style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.48, opacity: 0.84, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{text}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 10 }}>
        <Dots of={of} at={place} />
        <button type="button" onClick={onClose} data-hub-guide-point-close="" style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', minHeight: PHONE_TARGET, marginLeft: 'auto', padding: '0 12px', border: 0, borderRadius: 10, background: 'transparent', color: C.bg }}>
          <Label size={14} weight={600}>{onNext ? GUIDE.points.skip : GUIDE.points.close}</Label>
        </button>
        {onNext ? (
          <button type="button" onClick={onNext} data-hub-guide-point-next="" style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', minHeight: PHONE_TARGET, padding: '0 16px', border: 0, borderRadius: 10, background: C.bg, color: C.ink }}>
            <Label size={14} weight={700}>{GUIDE.points.next}</Label>
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}

/**
 * A part of the page a pointer can stand at, by the pointer's name: a card, unless it is a line of text or a control.
 * While a pointer stands at a line, the part is only as wide as its words, and so is the ring. Nothing of the page moves for it.
 */
export function Pointed({ at, line = false, control = false, end = false, children }) {
  const card = use(GuidePointsContext)?.card ?? null;
  const here = card?.at === at;
  const ring = line ? RINGS.line : control ? RINGS.control : RINGS.card;
  const tone = at === POINTS.PATTERN ? C.gold : C.teal;
  return (
    <div data-hub-guide-place-of={at} data-hub-guide-pointed={here ? '' : undefined} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, ...(here ? { position: 'relative', zIndex: LAYER } : null), ...(here && line ? { width: 'fit-content', maxWidth: '100%' } : null) }}>
      {here ? (
        <motion.span
          aria-hidden="true"
          data-hub-guide-shade=""
          initial={card.reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={motionToken('fade', { reducedMotion: card.reducedMotion })}
          style={{ position: 'absolute', inset: ring.map((by) => `-${by}px`).join(' '), zIndex: -1, borderRadius: line ? 12 : 19, pointerEvents: 'none', background: C.bg, boxShadow: `0 0 0 2px ${tone}, 0 0 0 9999px ${tint('shadow', 0.62)}` }}
        />
      ) : null}
      {children}
      {here ? <PointCard card={card} ring={ring} end={end} /> : null}
    </div>
  );
}

/**
 * The server's line under a chart. With a pattern that plays the pointer stands at the player instead, and this is the line alone. With none it
 * stands here, at the line and the way to see what the archetype waits for: at both, so that its card never lies on the button.
 */
export function PatternLine({ plays, children }) {
  const onExample = use(GuidePointsContext)?.onExample ?? null;
  if (plays) return children;
  return (
    <Pointed at={POINTS.PATTERN}>
      {children}
      {onExample ? <div style={{ marginTop: 12 }}><HubButton onPress={onExample} data-hub-guide-play-example="">{GUIDE.example.play}</HubButton></div> : null}
    </Pointed>
  );
}

/** On the page only while the pattern's player is open, and draws nothing: its coming and its going are what the page is told by. */
export function PlayerOpen() {
  const watch = use(GuidePointsContext)?.watch ?? null;
  return <span ref={watch} hidden data-hub-guide-player-open="" />;
}
