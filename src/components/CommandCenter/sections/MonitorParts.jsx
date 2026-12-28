// src/components/CommandCenter/sections/MonitorParts.jsx
//
// Monitoring in tabs — THE SMALL PARTS its screens share: the marks, a slide's box with its heading and its reading box, a button, a word that
// stands over a drawing, and a light that runs along a wire.
//   - A drawing's lines are stretched to the room that is left; its words, dots and buttons stand over it at their place, never stretched.
//   - The reading box says what the chosen thing says, and is read aloud when that changes.
//   - A light runs by the app's own motion token, waits, and runs again; with reduced motion there is none.
// No effect, timer, listener or observer.

import React from 'react';
import { motion } from 'framer-motion';
import { cssVar } from '../../../theme/cssTokens';
import { motionToken } from '../../../theme/motion';
import { C, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { HubButton } from '../HubParts';

/**
 * The at-rule for what is laid out by the room it has. Its name stands in two parts, as in GuideParts.jsx: Tailwind reads this text for its own class
 * names, the name in one piece is one of them, and the app's stylesheet would have a rule more with the switch off too.
 */
export const CONTAINER = `@${'container'}`;

/** Given to a control's ref, which React calls once as it comes: it takes the focus. */
export const arriveHere = (el) => el?.focus({ preventScroll: true });

/** The company's own color, on its mark, its line and its report. */
export const companyColor = () => cssVar('blue');

/** The marks of the approved drawing, on a field of 24, drawn in the text's own color. */
const MARKS = /* @__PURE__ */ Object.freeze({
  plan: 'M4 18V6m0 12h16M8 14l4-4 3 3 5-6',
  calendar: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4',
  dig: 'M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM20 20l-4.6-4.6',
  notes: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  followed: 'M6 21V4h11l-2.5 4L17 12H6',
  open: 'M9 9.5a3 3 0 1 1 5 2.2c-1.2 1-2 1.5-2 3M12 18.2v.1',
  ended: 'M7 7l10 10M17 7L7 17',
  back: 'M15 5l-7 7 7 7',
  on: 'M9 5l7 7-7 7',
});

export function Mark({ name, size = 17, weight = 2.1, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0, ...style }}>
      <path d={MARKS[name]} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Where a plan stands, as a dot: filled in its color, or hollow while nothing was checked yet. */
export function StateDot({ state, style }) {
  const fill = { holds: C.pos, strained: cssVar('amber'), broken: C.neg, over: C.ink3, unsure: C.ink3 }[state] ?? null;
  return <span aria-hidden="true" data-hub-monitor-dot={state} style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: fill ?? 'transparent', border: fill ? 'none' : `1.5px solid ${C.ink3}`, ...style }} />;
}

/** Paragraphs as one running text; what stands in front of one is in bold. After one that does not end as a sentence does, the next begins a line. */
export function Said({ lines }) {
  return lines.map(({ lead, text }, i) => (
    <React.Fragment key={i}>
      {i === 0 ? null : /[.?!"]$/.test(lines[i - 1].text) ? ' ' : <br />}
      {lead ? <strong style={{ color: C.ink, fontWeight: 600 }}>{lead}</strong> : null}
      {lead ? ' ' : null}
      {text}
    </React.Fragment>
  ));
}

/** What the server sends beside the archetype's word, each as it came: that nothing is done on it, and what else has to be known. A line is never drawn without them. */
export function Labels({ labels, isSmall = false }) {
  return labels.map((label) => <span key={label} data-hub-monitor-label="" style={{ display: 'inline-block', padding: isSmall ? '0 5px' : '1px 7px', borderRadius: 6, border: `1px solid ${HAIR_2}`, fontSize: isSmall ? 11 : 11.5, fontWeight: 600, lineHeight: 1.4, color: C.ink2 }}>{label}</span>);
}

const saidStyle = (form) => ({ margin: 0, minWidth: 0, fontSize: form.isPhone ? 13.5 : 14, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere', outline: 'none' });

/**
 * One slide: its heading, its picture in the room that is left (never under `least` pixels), and what stands under it. `holds` is the longest text it
 * can say, with the room of what stands under that text: the slide is made tall enough for it from the start, so the row keeps its height while the
 * picture gives way to a longer text and comes back after it.
 */
export function Slide({ form, title, beside = null, least, picture, holds = null, children }) {
  const box = { gridArea: '1 / 1', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: form.isPhone ? 9 : 10, padding: form.isPhone ? '13px 14px 10px' : '16px 24px 12px' };
  const heading = { margin: 0, minWidth: 0, fontSize: form.isPhone ? 16 : 18, fontWeight: 600, lineHeight: 1.35, letterSpacing: '-0.01em', color: C.ink, textWrap: 'balance', overflowWrap: 'anywhere' };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', height: '100%' }}>
      <div style={{ ...box, gridTemplateRows: `auto minmax(${least}px, 1fr) auto` }}>
        <div style={{ display: 'flex', flexWrap: form.isPhone ? 'wrap' : 'nowrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: form.isPhone ? '6px 8px' : 14, minWidth: 0 }}>
          <h4 data-hub-monitor-title="" style={heading}>{title}</h4>
          {beside}
        </div>
        <div data-hub-monitor-picture="" style={{ position: 'relative', minWidth: 0, minHeight: 0 }}>{picture}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>{children}</div>
      </div>
      {holds ? (
        <div aria-hidden="true" data-hub-monitor-holds="" style={{ ...box, gridTemplateRows: `auto ${least}px auto`, alignContent: 'start', visibility: 'hidden', pointerEvents: 'none' }}>
          <span style={{ ...heading, minHeight: beside ? 34 : 0 }}>{title}</span>
          <span />
          <span style={{ ...saidStyle(form), padding: form.isPhone ? `9px 12px ${9 + holds.under}px` : `10px 14px ${10 + holds.under}px` }}><Said lines={holds.lines} /></span>
        </div>
      ) : null}
    </div>
  );
}

/** A text this long leaves no room for its buttons beside it. */
const LONG = 220;
const lengthOf = (lines) => lines.reduce((sum, { lead, text }) => sum + text.length + (lead?.length ?? 0), 0);
/** The longest of the things a box can say. */
export const longestOf = (all) => all.reduce((most, lines) => (lengthOf(lines) > lengthOf(most) ? lines : most), []);
/** Do the buttons stand under the text? On a phone always; on a wide row where one of the things the box can say is long, and then for all of them. */
export const standsUnder = (form, all) => form.isPhone || lengthOf(longestOf(all)) > LONG;
/**
 * The box under a picture. `lines` are the paragraphs it says now and `all` what else it can say on this slide: they hold its room, so nothing moves
 * when the player asks for another (not when the slide holds it itself: `isHeld`). `isStill` keeps a change to itself (a day under a moving mouse).
 * What can be pressed stands beside the text or under it, and then at the slide's foot, where a longer text does not move it. `keeps` is the room
 * the buttons had, for a line that stands in their place.
 */
export function Reading({ form, lines, all = [], isHeld = false, isStill = false, arrive = undefined, saidId = undefined, keeps = 0, children = null, ...rest }) {
  const isUnder = children !== null && standsUnder(form, [lines, ...all]);
  const text = { ...saidStyle(form), gridArea: '1 / 1' };
  return (
    <div {...rest} data-hub-monitor-reading="" style={{ display: 'flex', flexWrap: isUnder ? 'wrap' : 'nowrap', alignItems: 'center', gap: isUnder ? 8 : 12, minHeight: Math.max(form.isPhone ? 58 : 44, keeps), minWidth: 0, padding: form.isPhone ? '9px 12px' : '10px 14px', borderRadius: 12, background: tint('scrim', 0.04) }}>
      <div style={{ display: 'grid', alignItems: 'center', flex: isUnder ? '1 0 100%' : '1 1 0', minWidth: 0 }}>
        <p ref={arrive} id={saidId} tabIndex={arrive ? -1 : undefined} aria-live={isStill ? 'off' : 'polite'} data-hub-monitor-said="" style={text}><Said lines={lines} /></p>
        {isHeld ? null : all.map((one, i) => <p key={i} aria-hidden="true" style={{ ...text, visibility: 'hidden' }}><Said lines={one} /></p>)}
      </div>
      {children}
    </div>
  );
}

const stay = () => {};
/** A button of the open row. The first one is filled; `isWaiting` keeps it, and the focus on it, while its answer is out. */
export function Act({ form, word, onPress, isFirst = false, isWaiting = false, style, ...rest }) {
  return (
    <HubButton
      kind="secondary"
      small={form.isPhone}
      onPress={isWaiting ? stay : onPress}
      aria-disabled={isWaiting ? true : undefined}
      aria-busy={isWaiting ? true : undefined}
      style={{ minHeight: form.isPhone ? PHONE_TARGET : 40, padding: form.isPhone ? '5px 8px' : '8px 16px', borderRadius: 11, flex: form.isPhone ? '1 1 0' : 'none', minWidth: 0, whiteSpace: form.isPhone ? 'normal' : 'nowrap', textAlign: 'center', lineHeight: 1.2, ...(isFirst ? { background: C.teal, color: C.bg, border: '1px solid transparent' } : null), ...(isWaiting ? { opacity: 0.6 } : null), ...style }}
      {...rest}
    >
      {word}
    </HubButton>
  );
}

const part = (v, of) => `${(v / of) * 100}%`;

/** A drawing that fills its box: its lines are stretched to it and keep their own weight. */
export function Drawing({ width, height, children, ...rest }) {
  return <svg {...rest} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>{children}</svg>;
}
/** A line of a drawing. With `isDot` it is one round dot as wide as the line: a dot is a line of no length, so it is never stretched. */
export function Line({ d, color, width = 2, dash, ...rest }) {
  return <path {...rest} d={d} fill="none" strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ stroke: color }} />;
}
/** A round dot at a place of a drawing. */
export const Dot = ({ x, y, r, color, edge = null }) => (
  <>
    {edge ? <Line d={`M${x} ${y}h.01`} color={edge} width={r * 2 + 4} /> : null}
    <Line d={`M${x} ${y}h.01`} color={color} width={r * 2} />
  </>
);

/**
 * A word over a drawing: at `x` of its width and `y` of its height, moved down by `by` pixels; its top stands there, or its foot when it `isAbove`.
 * Its middle stands on `x`, or it begins there (`isAfter`) or ends there (`isBefore`). `most` is the pixels it may take before it goes on to
 * another line.
 */
export function Over({ drawing, x, y, by = 0, isAfter = false, isBefore = false, isAbove = false, most, children, style, ...rest }) {
  const across = isBefore ? { right: part(drawing.width - x, drawing.width) } : { left: part(x, drawing.width) };
  const moved = `translate(${isAfter || isBefore ? '0' : '-50%'}, ${isAbove ? '-100%' : '0'})`;
  return <span {...rest} style={{ position: 'absolute', top: `calc(${part(y, drawing.height)} + ${by}px)`, ...across, transform: moved, maxWidth: most, width: 'max-content', textAlign: isAfter ? 'left' : isBefore ? 'right' : 'center', fontSize: 12, lineHeight: '16px', fontWeight: 500, color: C.ink2, pointerEvents: 'none', ...style }}>{children}</span>;
}

/** A small light that runs along `points`, once every few seconds, by the app's own token. */
export function Light({ points, color, r = 2.6, reducedMotion }) {
  if (reducedMotion) return null;
  const run = { ...motionToken('smooth', { reducedMotion }), repeat: Infinity, repeatDelay: 1.6 };
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return <motion.circle data-hub-monitor-light="" r={r} initial={{ cx: xs[0], cy: ys[0], opacity: 0 }} animate={{ cx: xs, cy: ys, opacity: [0, 1, 1, 1, 1, 1, 1, 1, 0] }} transition={run} style={{ fill: color }} />;
}
