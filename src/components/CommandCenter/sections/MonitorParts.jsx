// src/components/CommandCenter/sections/MonitorParts.jsx
//
// Monitoring in tabs — THE SMALL PARTS its screens share: the marks, a slide's box with its heading and its reading box, a button, a word that
// stands over a drawing, a light that runs along a wire, and the rule that a double tap is one tap.
//   - A drawing's lines are stretched to the room that is left; its words, dots and buttons stand over it at their place, never stretched.
//   - The reading box says what the chosen thing says, and is read aloud when that changes.
//   - A light runs by the app's own motion token, waits, and runs again; with reduced motion there is none.
// No effect, timer, listener or observer.

import React from 'react';
import { motion } from 'framer-motion';
import { cssVar } from '../../../theme/cssTokens';
import { motionToken } from '../../../theme/motion';
import { formatHubMarketDate } from '../hub/activityDates';
import { C, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { HubButton } from '../HubParts';

/**
 * The at-rule for what is laid out by the room it has. Its name stands in two parts, as in GuideParts.jsx: Tailwind reads this text for its own class
 * names, the name in one piece is one of them, and the app's stylesheet would have a rule more with the switch off too.
 */
export const CONTAINER = `@${'container'}`;

/** Given to a control's ref, which React calls once as it comes: it takes the focus. */
export const arriveHere = (el) => el?.focus({ preventScroll: true });
/** The same, for what also comes with its whole slide: it takes the focus from that slide or from nowhere, never from what the player went on to. */
export function arriveIfHere(el) {
  const slide = el?.closest('[data-hub-monitor-slide]');
  if (slide && (slide.contains(document.activeElement) || document.activeElement === document.body)) arriveHere(el);
}
/** The same, for what stands in the place of the button that was pressed: only while the focus is nowhere, because it went with that button. */
export const arriveFromNowhere = (el) => { if (document.activeElement === document.body) arriveHere(el); };

/** On a phone a small control is pressed beyond its edge too, as far as nothing else is pressed there: so many px to each side, over it and under it. The control is its containing block. */
export const Reach = ({ side = 0, under = 0, over = under }) => <span aria-hidden="true" data-hub-monitor-reach="" style={{ position: 'absolute', inset: `${-over}px ${-side}px ${-under}px` }} />;

/** The company's own color, on its mark, its line and its report. */
export const companyColor = () => cssVar('blue');
/** The violet of what the player did, light enough for a small word on this ground. */
export const youColor = () => `color-mix(in srgb, ${cssVar('purple')} 55%, ${C.ink})`;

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
  cross: 'M7 7l10 10M17 7L7 17',
  back: 'M15 5l-7 7 7 7',
  on: 'M9 5l7 7-7 7',
  company: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3',
  around: 'M3.5 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M15.5 8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M8.3 8h7.2M7.3 9.2l3.4 6.6M16.8 10.2l-3.4 5.6',
  economy: 'M4 9l8-5 8 5zM6 11v6M10 11v6M14 11v6M18 11v6M4 20h16',
  closed: 'M6 6l12 12M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
});

export function Mark({ name, size = 17, weight = 2.1, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0, ...style }}>
      <path d={MARKS[name]} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Play and pause, filled. */
export function Sign({ name, size }) {
  const d = { play: 'M8 5l11 7-11 7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z' }[name];
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}><path d={d} fill="currentColor" /></svg>;
}

/** Where a plan stands, as a dot: filled in its color, or hollow while nothing was checked yet. */
export function StateDot({ state, style }) {
  const fill = { holds: C.pos, strained: cssVar('amber'), broken: C.neg, over: C.ink3, unsure: C.ink3 }[state] ?? null;
  return <span aria-hidden="true" data-hub-monitor-dot={state} style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: fill ?? 'transparent', border: fill ? 'none' : `1.5px solid ${C.ink3}`, ...style }} />;
}

/** The dot between two facts stays with the fact before it: no row of a text begins with one. */
export const keepDots = (text) => text && text.replaceAll(' · ', '\u00a0· ');

/** Paragraphs as one running text; what stands in front of one is in bold. After one that does not end as a sentence does, the next begins a line. */
export function Said({ lines }) {
  const isDone = ({ lead, text }) => /[.?!"]$/.test(text || lead);
  return lines.map(({ lead, text }, i) => (
    <React.Fragment key={i}>
      {i === 0 ? null : isDone(lines[i - 1]) ? ' ' : <br />}
      {lead ? <strong style={{ color: C.ink, fontWeight: 600 }}>{lead}</strong> : null}
      {lead && text ? ' ' : null}
      {keepDots(text)}
    </React.Fragment>
  ));
}

/** What the server sends beside the archetype's word, each as it came: that nothing is done on it, and what else has to be known. A line is never drawn without them. */
export function Labels({ labels, isSmall = false, mark = '' }) {
  return labels.map((label) => <span key={label} data-hub-monitor-label={mark} style={{ display: 'inline-block', padding: isSmall ? '0 5px' : '1px 7px', borderRadius: 6, border: `1px solid ${HAIR_2}`, fontSize: isSmall ? 11 : 11.5, fontWeight: 600, lineHeight: 1.4, color: C.ink2 }}>{label}</span>);
}

const saidStyle = (form) => ({ margin: 0, minWidth: 0, fontSize: form.isPhone ? 13.5 : 14, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere', outline: 'none' });

const sizeOf = (form) => (form.isPhone ? 16 : 18);
const headingStyle = (size) => ({ margin: 0, minWidth: 0, fontSize: size, fontWeight: 600, lineHeight: 1.35, letterSpacing: '-0.01em', color: C.ink, textWrap: 'balance', overflowWrap: 'anywhere' });
/**
 * One slide: its heading, its picture in the room that is left (never under `least` pixels, or, with null, under what the words in it need), and
 * what stands under it, if anything does. `above` stands over the heading, smaller, and `labels` by it. `holds` keeps its height, so the row never moves:
 * `{ title, head, room, lines, under }`, the heading and the least height of the row it stands in, the words that keep the picture's least room,
 * the longest text it can say and the room of what stands under that text. The picture gives way to a longer text and comes back after it; and what
 * opens in this slide's place holds the same.
 */
export function Slide({ form, above = null, title, labels = null, size = sizeOf(form), beside = null, least, picture, holds = null, children = null }) {
  const box = { gridArea: '1 / 1', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: form.isPhone ? 9 : 10, padding: form.isPhone ? '13px 14px 10px' : '16px 24px 12px' };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', height: '100%' }}>
      <div style={{ ...box, gridTemplateRows: `auto minmax(${least === null ? 'min-content' : `${least}px`}, 1fr)${children === null ? '' : ' auto'}` }}>
        <div style={{ display: 'flex', flexWrap: form.isPhone ? 'wrap' : 'nowrap', alignItems: labels ? 'center' : 'flex-start', justifyContent: 'space-between', gap: form.isPhone ? '6px 8px' : 14, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '3px 8px', minWidth: 0, flex: labels ? '1 1 0' : undefined }}>
            {above ? <p data-hub-monitor-above="" style={{ flex: '1 0 100%', margin: 0, minWidth: 0, fontSize: form.isPhone ? 13 : 14, lineHeight: 1.4, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{above}</p> : null}
            <h4 data-hub-monitor-title="" style={headingStyle(size)}>{title}</h4>
            {labels ? <Labels labels={labels} isSmall={form.isPhone} /> : null}
          </div>
          {beside}
        </div>
        <div data-hub-monitor-picture="" style={{ position: 'relative', minWidth: 0, minHeight: 0 }}>{picture}</div>
        {children === null ? null : <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>{children}</div>}
      </div>
      {holds ? (
        <div aria-hidden="true" data-hub-monitor-holds="" style={{ ...box, alignContent: 'start', visibility: 'hidden', pointerEvents: 'none' }}>
          <span style={{ ...headingStyle(sizeOf(form)), minHeight: holds.head }}>{holds.title}</span>
          <div>{holds.room}</div>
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
/** A drawing in its own shape, as large as the room lets it be, so nothing in it is ever stretched. What stands over it takes its place by shares of it. */
export function Fitted({ width, height, children }) {
  return (
    <div style={{ position: 'absolute', inset: 0, containerType: 'size' }}>
      <div style={{ position: 'absolute', inset: 0, margin: 'auto', width: `min(100cqw, calc(100cqh * ${width / height}))`, aspectRatio: `${width} / ${height}` }}>{children}</div>
    </div>
  );
}
/** What a slide says in its picture's place when there is none to draw. */
export const Alone = ({ children }) => <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: C.ink2 }}>{children}</p>;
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

/** The day of the follow and a line that waits: what stands where there is no price to draw. */
export function DayAlone({ day, form }) {
  const [width, height] = [form.picture, form.isPhone ? 224 : 246];
  const [from, y] = [form.isPhone ? 30 : 60, height / 2];
  return (
    <>
      <Drawing width={width} height={height}>
        <Line d={`M${from} ${y}H${width - (form.isPhone ? 20 : 50)}`} color={tint('scrim', 0.2)} width={2} dash="3 7" />
        <Dot x={from} y={y} r={7} color={companyColor()} />
      </Drawing>
      {day ? <Over drawing={{ width, height }} x={from - 7} y={y} by={14} isAfter>{formatHubMarketDate(day)}</Over> : null}
    </>
  );
}

/** A small light that runs along `points`, once every few seconds, by the app's own token. `delay`: when it sets out first, where there are several. */
export function Light({ points, color, r = 2.6, delay = 0, reducedMotion }) {
  if (reducedMotion) return null;
  const run = { ...motionToken('smooth', { reducedMotion }), delay, repeat: Infinity, repeatDelay: 1.6 };
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return <motion.circle data-hub-monitor-light="" r={r} initial={{ cx: xs[0], cy: ys[0], opacity: 0 }} animate={{ cx: xs, cy: ys, opacity: [0, 1, 1, 1, 1, 1, 1, 1, 0] }} transition={run} style={{ fill: color }} />;
}

// A DOUBLE TAP IS ONE TAP, for a button whose press takes its own screen away. The second half of the tap then comes down on whatever stands there now,
// which the player never chose. So a press by a finger or a mouse this soon after one on such a button, at the same spot and on something else, does
// nothing. A press from the keyboard is never held back.
//   - A GUARD REMEMBERS THE LAST PRESS ON ONE OF ITS OWN BUTTONS, and on no other: a press anywhere else is as it was. What holds it says how far the
//     second half is looked for, so it has to hold every place that can come under the finger.
//   - THE FOCUS MOVES AS A PRESS GOES DOWN, before its click, and over a button that is off a browser tells of the pointer alone. So a guard that is given
//     `pointerdown` and `mousedown` too leaves the focus where the first half put it. It judges a press as it goes down, and the click goes the same way.
//   - Monitoring has one for its ways into Plans (HubPlansScope.jsx). Connections has one of its own (ConnectionsTab.jsx).

/** Two presses this close, in milliseconds and in pixels of the glass, are one (as useHubPlans.js SAME_TAP_MS has it for a start). */
const SAME_TAP_MS = 500;
const SAME_SPOT_PX = 40;

/** Where on the glass a press was. Two fingers can zoom a page in, and then one spot has other numbers in the window each time the page has moved under it. */
function spotOf({ clientX, clientY }) {
  const { offsetLeft = 0, offsetTop = 0, scale = 1 } = window.visualViewport ?? {};
  return [(clientX - offsetLeft) * scale, (clientY - offsetTop) * scale];
}

/** A guard for the buttons that `own` finds: the handler for the clicks of what holds it, and for what goes down before them where the focus is to stay. */
export function oneTapOn(own) {
  /** The last of its buttons that a finger or a mouse pressed: which, when and where. */
  let pressed = null;
  /** Whether the press that is down now is a second half: its click is held too, however late it comes. */
  let isHeld = false;
  return (event) => {
    const { type, detail, timeStamp } = event;
    // `detail` counts the presses: none in a key's click. None in a pointer going down either, but no key makes one.
    if (detail === 0 && type !== 'pointerdown') return;
    const on = event.target.closest('button, a');
    const [x, y] = spotOf(event);
    const isSecondHalf = pressed !== null && on !== pressed.on && timeStamp - pressed.at < SAME_TAP_MS && Math.hypot(x - pressed.x, y - pressed.y) < SAME_SPOT_PX;
    if (type === 'pointerdown') isHeld = isSecondHalf;
    if (isHeld || isSecondHalf) {
      event.preventDefault();
      event.stopPropagation();
    } else if (type === 'click') {
      // Only a click is a press on the button. What goes down may yet be a scroll, or be let go beside it.
      pressed = on?.closest(own) ? { on, at: timeStamp, x, y } : null;
    }
    // The click ends a press. The next one may be a screen reader's, which can click with no pointer going down first.
    if (type === 'click') isHeld = false;
  };
}
