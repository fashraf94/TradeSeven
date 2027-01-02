// src/components/CommandCenter/sections/ConnectionsMap.jsx
//
// Connections — THE MAP: a place in the middle, what is tied to it around it, and a line to each. hub/connectionsSlots.js says where everything
// stands, and hub/connectionsModel.js what there is.
//   - WIDE: the three groups at once, each with its words, and a long name in the middle on two lines. ON A PHONE one at a time: the row under the map
//     names it, its arrows are named by the group they lead to, and a swipe does what they do. An arrow that leads nowhere is no button. The first
//     screen's groups turn by the same row and the same swipe (`Turns`, `useSwipe`; ConnectionsView.jsx).
//   - A STOP is a button, pressed while it is open. Its line is lit then and everything else steps back. On a phone only the two pictures and the
//     line between them are left, and the stop that was pressed is the same button as before, so the focus stays on it.
//   - A TICK marks a place that has been in the middle.
//   - MOTION: after a step the picture travels from where it was pressed to the middle (`travel`), and the stops come out of the middle one after
//     another (`pops`), as those of another group do. Opening or closing a stop does neither: its own picture only grows a little. A small light
//     runs along each line, and along the lit one alone while a stop is open. With reduced motion nothing travels, comes out or runs.
// No effect, timer, listener or observer.

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { cssVar } from '../../../theme/cssTokens';
import { motionToken } from '../../../theme/motion';
import { CONNECTIONS_COPY as COPY } from '../hub/connectionsCopy';
import { GROUPS, groupsIn, openRowOf, placeOf, shownGroupOf } from '../hub/connectionsModel';
import { lineOf, mapHeightOf, MAP_HEIGHTS, pairOf, pathOf, pointsOn, slotsOf } from '../hub/connectionsSlots';
import { C, HAIR, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { Light, Mark } from './MonitorParts';
import PlacePicture from './PlacePicture';
import { Unseen } from './PlanParts';

/** What is under a mouse, by the name its parts take it. */
const NEAR = 'near';

const MIDDLE_RING = () => `inset 0 0 0 2px ${C.teal}, 0 0 0 7px ${tint('teal', 0.08)}, 0 0 44px ${tint('teal', 0.24)}`;
const PAIR_RING = () => `inset 0 0 0 2px ${C.teal}`;
const STOP_RING = () => `inset 0 0 0 2px ${tint('teal', 0.62)}`;
const OPEN_RING = () => `inset 0 0 0 2.5px ${C.teal}, 0 0 0 6px ${tint('teal', 0.16)}, 0 0 26px ${tint('teal', 0.4)}`;

/** The light behind the middle. */
const groundOf = ({ isPhone, isPair, isLow }) => {
  const [size, at, alpha] = isPair ? ['260px 130px', '50% 45%', 0.12] : isPhone ? ['230px 190px', '50% 20%', 0.14] : ['330px 240px', isLow ? '50% 46%' : '50% 36%', 0.13];
  return `radial-gradient(${size} at ${at}, ${tint('teal', alpha)}, transparent 72%)`;
};

/** What fades in after a step, and that it waits until the picture is there. */
const fadesIn = (isNew, reducedMotion) => ({ initial: isNew && !reducedMotion ? { opacity: 0 } : false, animate: { opacity: 1 } });
const afterIt = (isNew, reducedMotion) => ({ ...motionToken('smooth', { reducedMotion }), delay: isNew && !reducedMotion ? 0.3 : 0 });

/** When the lights of a line set out, in seconds: each line has a moment of its own, so they never all run at once, and the lit one has two, by turns. */
const lightsOf = (isLit, i) => (isLit ? [0, 0.95] : [(i * 0.7) % 1.9]);

function Lines({ drawn, open, width, pops, reducedMotion }) {
  return (
    <motion.svg aria-hidden="true" {...fadesIn(pops, reducedMotion)} transition={afterIt(pops, reducedMotion)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
      {drawn.map(({ row, line }, i) => {
        const isLit = row.to === open;
        return (
          <g key={row.to} data-hub-connections-line={row.to}>
            <motion.path d={pathOf(line)} fill="none" strokeWidth={isLit ? 2.4 : 1.8} initial={false} animate={{ opacity: isLit ? 1 : open ? 0.14 : 0.34 }} transition={motionToken('fade', { reducedMotion })} style={{ stroke: C.teal }} />
            {isLit || !open ? (
              <g opacity={isLit ? 1 : 0.55}>
                {lightsOf(isLit, i).map((delay) => <Light key={`${isLit} ${width} ${delay}`} points={pointsOn(line)} color={cssVar('agent-teal-core')} r={isLit ? 3.2 : 2.2} delay={delay} reducedMotion={reducedMotion} />)}
              </g>
            ) : null}
          </g>
        );
      })}
    </motion.svg>
  );
}

/** The place in the middle and its name. `travel` is where its picture comes from: how far off, and how large it was there. */
function Middle({ place, slots: { cx, cy, R, isLong }, isPhone, isPair, travel, reducedMotion }) {
  const name = isPair
    ? { width: 124, fontSize: 13.5, fontWeight: 600, lineHeight: 1.25, textAlign: 'center', textWrap: 'balance' }
    : { fontSize: isPhone ? 15 : 16, fontWeight: 700, textShadow: `0 0 8px ${C.surface}, 0 0 4px ${C.surface}`, ...(isLong ? { width: 132, lineHeight: 1.2, textAlign: 'center', textWrap: 'balance' } : { whiteSpace: 'nowrap', lineHeight: 1.5 }) };
  return (
    <motion.div
      data-hub-connections-middle={place.id} initial={travel ?? false} animate={{ x: 0, y: 0, scale: 1 }} transition={motionToken('smooth', { reducedMotion })}
      style={{ position: 'absolute', zIndex: 2, left: cx - R, top: cy - R, width: R * 2, height: R * 2 }}
    >
      <PlacePicture id={place.picture} size="100%" ring={isPair ? PAIR_RING() : MIDDLE_RING()} />
      <span style={{ position: 'absolute', left: '50%', top: 'calc(100% + 9px)', transform: 'translateX(-50%)', color: C.ink, ...name }}>{place.name}</span>
    </motion.div>
  );
}

/** Where a stop's name stands: beside it on a wide map's two sides, and under it everywhere else. */
function nameAt(group, isPhone, isPair) {
  if (!isPhone && group !== 'goesWith') return { width: 118, top: '50%', transform: 'translateY(-50%)', ...(group === 'needs' ? { right: 'calc(100% + 11px)', textAlign: 'right' } : { left: 'calc(100% + 11px)', textAlign: 'left' }) };
  return { width: isPair ? 124 : isPhone ? 140 : 118, left: '50%', top: `calc(100% + ${isPair ? 9 : 7}px)`, transform: 'translateX(-50%)', textAlign: 'center' };
}

const Tick = () => (
  <span aria-hidden="true" data-hub-connections-tick="" style={{ position: 'absolute', right: -5, top: -5, width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center', background: C.teal, color: C.bg, boxShadow: `0 0 0 2px ${C.surface}` }}>
    <Mark name="check" size={13} weight={2.4} />
  </span>
);

/** A place around the middle. `turn` is its turn to come out of the middle, or null when it just stands there. */
function Stop({ row, place, slots, isPhone, isPair, isOpen, isDim, isSeen, turn, onPress, reducedMotion }) {
  const [x, y] = slots.at[row.to];
  const { cx, cy, r } = slots;
  const comes = turn !== null && !reducedMotion;
  const run = { ...motionToken('snappy', { reducedMotion }), delay: comes ? 0.16 + turn * 0.038 : 0 };
  const look = motionToken('snappy', { reducedMotion });
  return (
    <motion.button
      type="button" aria-pressed={isOpen} onClick={onPress} data-hub-connections-stop={row.to} whileHover={NEAR}
      initial={comes ? { opacity: 0, scale: 0.3, x: cx - x, y: cy - y } : false} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }} transition={run}
      style={{ appearance: 'none', font: 'inherit', position: 'absolute', zIndex: 1, left: x - r, top: y - r, width: r * 2, height: r * 2, padding: 0, border: 'none', borderRadius: '50%', background: 'transparent', color: C.ink, cursor: 'pointer' }}
    >
      <motion.span initial={false} animate={{ scale: isOpen ? 1.06 : 1, opacity: isDim ? 0.6 : 1 }} variants={{ [NEAR]: { scale: 1.06, opacity: 1 } }} transition={look} style={{ display: 'block', width: '100%', height: '100%' }}>
        <PlacePicture id={place.picture} size="100%" ring={isOpen ? OPEN_RING() : STOP_RING()} />
      </motion.span>
      {isSeen ? <Tick /> : null}
      <span style={{ position: 'absolute', ...nameAt(row.group, isPhone, isPair) }}>
        <motion.span initial={false} animate={{ opacity: isDim ? 0.7 : 1 }} variants={{ [NEAR]: { opacity: 1 } }} transition={look} style={{ display: 'block', fontSize: 13.5, fontWeight: 600, lineHeight: 1.25, textWrap: 'balance' }}>{place.name}</motion.span>
      </span>
      {isSeen ? <Unseen>{` ${COPY.spoken.seen}`}</Unseen> : null}
    </motion.button>
  );
}

const round = () => ({ width: PHONE_TARGET, height: PHONE_TARGET, borderRadius: '50%', border: `1px solid ${HAIR_2}`, display: 'grid', placeItems: 'center', color: C.ink });

/**
 * A phone's groups in one row: the one that shows by its words, the others as dots, and an arrow to the one before and to the one after, each named by the
 * group it leads to. It stands under the map for the groups of stops, and over the first screen's places for theirs.
 * @param {string[]} p.groups  the groups that have something, in their order, and `shown` the one of them that shows
 * @param {object} p.names     their words, by the group
 * @param {function} p.onTurn  another group, and the arrow that was pressed
 * @param {boolean} p.isOver   over the first screen's places
 */
export function Turns({ groups, names, shown, id, onTurn, isOver = false }) {
  const at = groups.indexOf(shown);
  const marked = (name, group) => ({ [`data-hub-connections-${name}`]: group });
  const arrow = (to, mark) => (to
    ? <button type="button" aria-label={names[to]} onClick={(event) => onTurn(to, event.currentTarget)} {...marked(isOver ? 'kind' : 'turn', to)} style={{ ...round(), appearance: 'none', font: 'inherit', padding: 0, background: 'transparent', cursor: 'pointer' }}><Mark name={mark} size={19} weight={2.2} /></button>
    : <span aria-hidden="true" style={{ ...round(), opacity: 0.28 }}><Mark name={mark} size={19} weight={2.2} /></span>);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `${PHONE_TARGET}px minmax(0, 1fr) ${PHONE_TARGET}px`, alignItems: 'center', ...(isOver ? { padding: '6px 10px', borderBottom: `1px solid ${HAIR}` } : { padding: '4px 10px 8px', borderTop: `1px solid ${HAIR}` }) }}>
      {arrow(groups[at - 1], 'back')}
      <p id={id} aria-live="polite" {...marked(isOver ? 'kind-shown' : 'group', shown)} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, fontSize: 14.5, fontWeight: 600, lineHeight: 1.3, color: C.ink, textAlign: 'center' }}>
        {groups.map((group) => (group === shown
          ? <span key={group}>{names[group]}</span>
          : <span key={group} aria-hidden="true" style={{ flex: 'none', width: 7, height: 7, borderRadius: '50%', background: tint('scrim', 0.22) }} />))}
      </p>
      {arrow(groups[at + 1], 'on')}
    </div>
  );
}

const SWIPE_PX = 50;

/** A swipe over a phone's map, or over the first screen's places: to the left goes on, to the right goes back. Two fingers are none, and one that goes down more than across scrolls. */
export function useSwipe(onSwipe) {
  const from = useRef(null);
  return {
    onTouchStart: ({ touches }) => { from.current = touches.length === 1 ? [touches[0].clientX, touches[0].clientY] : null; },
    onTouchEnd: ({ changedTouches: [touch] }) => {
      if (from.current === null) return;
      const [x, y] = [touch.clientX - from.current[0], touch.clientY - from.current[1]];
      from.current = null;
      if (Math.abs(x) > SWIPE_PX && Math.abs(x) > Math.abs(y) * 1.5) onSwipe(x < 0 ? 1 : -1);
    },
  };
}

const CAPTION_AT = /* @__PURE__ */ Object.freeze({
  needs: Object.freeze({ left: 20, top: 16 }),
  boughtBy: Object.freeze({ right: 20, top: 16 }),
  goesWith: Object.freeze({ left: 0, right: 0, bottom: 12, textAlign: 'center' }),
});

/**
 * @param {object[]} p.places   the data's places
 * @param {object} p.place      the one in the middle, and `rows` its rows (connectionsModel.js rowsOf)
 * @param {object} p.walk       the walk: which stop is open, the group a phone shows, what was seen
 * @param {number} p.width      the map's own width
 * @param {string} p.id         names its parts for one another
 * @param {boolean} p.pops      the stops come out of the middle
 * @param {object|null} p.travel  where the picture in the middle comes from
 * @param {function} p.onStop   a stop pressed, by its row
 * @param {function} p.onTurn   a phone's other group, by its name, and the arrow that was pressed
 */
export default function ConnectionsMap({ places, place, rows, walk, isPhone, width, id, pops, travel, onStop, onTurn, reducedMotion }) {
  const openRow = openRowOf(walk, rows);
  const open = openRow?.to ?? null;
  const isPair = isPhone && openRow !== null;
  const groups = groupsIn(rows);
  const shown = shownGroupOf(walk, rows);
  const swipe = useSwipe((by) => { const to = groups[groups.indexOf(shown) + by]; if (to) onTurn(to); });
  const drawn = isPair ? [openRow] : isPhone ? rows.filter((row) => row.group === shown) : rows;
  const slots = isPair ? pairOf({ width, row: openRow }) : slotsOf({ width, rows: drawn, isPhone, name: place.name });
  const lines = drawn.map((row) => ({ row, line: isPair ? slots.line : lineOf(row, slots, isPhone) }));
  return (
    <div style={{ minWidth: 0 }}>
      {/* Each place has a box of its own: with reduced motion the app gives every change of a style a very short transition (src/index.css), and one box
          for all would still have the last place's height as a step is measured. */}
      <div
        key={place.id} data-hub-connections-map={isPair ? 'pair' : slots.isLow ? 'low' : ''} {...(isPhone && !isPair ? swipe : null)}
        style={{ position: 'relative', height: isPair ? MAP_HEIGHTS.pair : mapHeightOf(rows, isPhone), background: groundOf({ isPhone, isPair, isLow: slots.isLow }), touchAction: isPhone ? 'pan-y pinch-zoom' : undefined }}
      >
        <Lines key={`${place.id} ${isPhone ? shown : ''}`} drawn={lines} open={open} width={width} pops={pops} reducedMotion={reducedMotion} />
        <Middle key={`${place.id} ${travel !== null}`} place={place} slots={slots} isPhone={isPhone} isPair={isPair} travel={travel} reducedMotion={reducedMotion} />
        {GROUPS.filter((group) => drawn.some((row) => row.group === group)).map((group) => (
          <div key={group} role="group" aria-labelledby={isPair ? undefined : isPhone ? `${id}-group` : `${id}-${group}`} aria-label={isPair ? COPY.groups[group] : undefined}>
            {isPhone ? null : <motion.p key={place.id} id={`${id}-${group}`} {...fadesIn(pops, reducedMotion)} transition={afterIt(pops, reducedMotion)} data-hub-connections-caption={group} style={{ position: 'absolute', margin: 0, ...CAPTION_AT[group], fontSize: 13, fontWeight: 600, lineHeight: 1.5, whiteSpace: 'nowrap', color: C.ink3 }}>{COPY.groups[group]}</motion.p>}
            {drawn.map((row, i) => (row.group === group ? (
              <Stop
                key={`${place.id} ${row.to}`} row={row} place={placeOf(places, row.to)} slots={slots} isPhone={isPhone} isPair={isPair}
                isOpen={row.to === open} isDim={open !== null && row.to !== open} isSeen={walk.seen.includes(row.to)} turn={pops ? i : null} onPress={onStop(row)} reducedMotion={reducedMotion}
              />
            ) : null))}
          </div>
        ))}
      </div>
      {isPhone && !isPair ? <Turns groups={groups} names={COPY.groups} shown={shown} id={`${id}-group`} onTurn={onTurn} /> : null}
    </div>
  );
}
