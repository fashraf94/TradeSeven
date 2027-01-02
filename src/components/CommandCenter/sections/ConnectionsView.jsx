// src/components/CommandCenter/sections/ConnectionsView.jsx
//
// Connections — THE TAB'S SCREENS: a place to start, or the walk with its map and its box. It does not know that it is a tab: it is handed the places,
// the ref that keeps the player's walk, and what to call when a place or a company is taken.
//   - THE FORM goes by the width it has itself: the box beside the map, under it, or a phone's (hub/connectionsSlots.js formOf).
//   - THE FIRST SCREEN shows one group of places at a time (hub/connectionsModel.js KINDS). Their names stand in a row over the pictures; on a phone one
//     name stands there with an arrow on each side, and a swipe does what they do. A group slides in from the side it comes from. All have one height.
//   - THE WALK SO FAR stands over the map: every place on the way, each to go back to, and "All places", which ends it. It slides where it does not
//     fit, and stands at its end after each step; on a phone "All places" stays at its edge. A place that takes the focus by the keys comes wholly into it.
//   - THE WALK IS KEPT in the ref as it changes, so another tab and back finds it as it was. Nothing of it is stored or sent.
//   - THE FOCUS. A stop that is pressed keeps it, on a phone too, and so does a group's name. "Back to chips" and Escape give it back to the stop. After a
//     step the box's heading has it, and after "All places" the heading of the first screen. An arrow that goes with its press hands it to the other one.
//     A press on words or on the map's ground gives it to these screens as a whole, so Escape still closes the stop that is open.
//   - THE PAGE. After a step (a place picked, a walk on, a step back) the walk goes to the top of the window where it, or the heading of the box, is not
//     in view: the map and the heading stand under it then. Where both are in view nothing moves. A stop opened on a phone brings the walk to the top each
//     time, so the two pictures and what is said about them stand under it. "All places" brings the heading of the first screen into view.
// Each press draws the new screen at once (flushSync), and then gives the focus, the scroll and the picture's way to what is there.
// No effect, timer, listener or observer: the width is hub/useHubWidth.js's.

import React, { useCallback, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion } from 'framer-motion';
import { cssVar } from '../../../theme/cssTokens';
import { motionToken } from '../../../theme/motion';
import { CONNECTIONS_COPY as COPY } from '../hub/connectionsCopy';
import { AT_FIRST, close, endWay, kindsOf, middleOf, openRowOf, placeOf, press, rowsOf, shownKindOf, toKind, turnTo, walkTo } from '../hub/connectionsModel';
import { BOX_WIDTH, formOf, isOutOfSight, shelfOf } from '../hub/connectionsSlots';
import { C, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { useHubWidth } from '../hub/useHubWidth';
import { Label } from '../HubParts';
import ConnectionsBox from './ConnectionsBox';
import ConnectionsMap, { Turns, useSwipe } from './ConnectionsMap';
import PlacePicture from './PlacePicture';

/** What is under a mouse, and a stop's focus ring, which stands outside its glow. */
const stateCss = () => `[data-hub-connections-stop]:focus-visible { outline-offset: 5px; }
@media (hover: hover) {
  [data-hub-connections-kind][aria-pressed="false"]:hover { background: ${tint('scrim', 0.05)} !important; color: ${C.ink} !important; }
  [data-hub-connections-to]:hover { background: ${tint('scrim', 0.05)} !important; color: ${C.ink} !important; }
  [data-hub-connections-company]:hover, [data-hub-connections-direction]:hover { background: ${tint('scrim', 0.06)} !important; }
}`;

/** What is under a mouse, by the name its parts take it. */
const NEAR = 'near';
/** The way from one place to the next. */
const dots = () => `repeating-linear-gradient(90deg, ${C.teal} 0 4px, transparent 4px 8px)`;
const bare = { appearance: 'none', font: 'inherit', border: 'none', background: 'transparent', cursor: 'pointer' };

/** The ring of a picture to start from, and the one with a glow that comes up over it under a mouse. */
const START_RING = () => `inset 0 0 0 2px ${tint('teal', 0.5)}`;
const NEAR_RING = () => `inset 0 0 0 2px ${C.teal}, 0 0 30px ${tint('teal', 0.28)}`;
/** How far a group slides in, in px, and how long each of its places waits for the one before it, in seconds. */
const SLIDE_PX = 56;
const EACH_WAITS = 0.04;

/**
 * One group's places. A group that does not show lies under the one that does, unseen, unheard and out of reach, with the room of its pictures and its
 * names: the tallest gives all of them its height, and nothing jumps from one to the next.
 */
function Kind({ kind: { id: kindId, places }, isHeld, id, width, form: { isBeside, isPhone }, side, onPick, reducedMotion }) {
  const many = places.length;
  const { inARow, picture, name } = shelfOf(width, many);
  const isWrapped = inARow < many;
  const comes = side !== 0 && !reducedMotion;
  const runOf = (i) => ({ ...motionToken('smooth', { reducedMotion }), delay: comes ? (side > 0 ? i : many - 1 - i) * EACH_WAITS : 0 });
  const room = isPhone
    ? { display: 'grid', gridTemplateColumns: `repeat(${inARow}, minmax(0, 1fr))`, alignContent: 'start', gap: '10px 6px', padding: '16px 10px' }
    : { display: 'flex', flexWrap: isWrapped ? 'wrap' : 'nowrap', justifyContent: 'center', alignContent: 'flex-start', gap: isWrapped ? '16px 8px' : 8, padding: isBeside ? '30px 20px 34px' : '26px 12px 30px' };
  const look = {
    ...bare, flex: isWrapped ? `0 1 calc(${100 / inARow}% - 8px)` : '0 1 196px', minWidth: 0, minHeight: isPhone ? 126 : PHONE_TARGET, padding: isPhone ? '4px 2px' : '8px 2px', borderRadius: 16,
    display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'center', alignContent: 'start', gap: isPhone ? 9 : 13, color: C.ink, textAlign: 'center',
  };
  const called = (place) => <Label size={name} weight={600} style={{ lineHeight: 1.25, overflowWrap: 'anywhere' }}>{place.name}</Label>;
  if (isHeld) {
    return (
      <div aria-hidden="true" data-hub-connections-kind-held={kindId} style={{ ...room, gridArea: '1 / 1', visibility: 'hidden', pointerEvents: 'none' }}>
        {places.map((place) => <span key={place.id} style={look}><span style={{ width: picture, height: picture }} />{called(place)}</span>)}
      </div>
    );
  }
  return (
    <div role="group" aria-labelledby={`${id}-kind`} data-hub-connections-kind-places={kindId} style={{ ...room, gridArea: '1 / 1' }}>
      {places.map((place, i) => (
        <motion.button
          key={place.id} type="button" whileHover={NEAR} onClick={(event) => onPick(place.id, event.currentTarget)} data-hub-connections-from={place.id}
          initial={comes ? { opacity: 0, x: side * SLIDE_PX } : false} animate={{ opacity: 1, x: 0 }} transition={runOf(i)} style={look}
        >
          <motion.span variants={{ [NEAR]: { scale: 1.04 } }} transition={motionToken('snappy', { reducedMotion })} style={{ display: 'block', position: 'relative' }}>
            <PlacePicture id={place.picture} size={picture} ring={START_RING()} />
            <motion.span aria-hidden="true" data-hub-connections-near="" variants={{ [NEAR]: { opacity: 1 } }} transition={motionToken('fade', { reducedMotion })} style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: NEAR_RING(), opacity: 0 }} />
          </motion.span>
          {called(place)}
        </motion.button>
      ))}
    </div>
  );
}

/** The groups' names in a row, the open one pressed. */
function KindNames({ ids, shown, id, onKind }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, padding: '16px 16px 0' }}>
      {ids.map((kind) => {
        const isShown = kind === shown;
        return (
          <button
            key={kind} type="button" id={isShown ? `${id}-kind` : undefined} aria-pressed={isShown} onClick={(event) => onKind(kind, event.currentTarget)} data-hub-connections-kind={kind}
            style={{ ...bare, minHeight: PHONE_TARGET, padding: '9px 17px', borderRadius: 99, whiteSpace: 'nowrap', color: isShown ? C.ink : C.ink2, background: isShown ? tint('teal', 0.13) : 'transparent', boxShadow: isShown ? `inset 0 0 0 1.5px ${tint('teal', 0.5)}` : 'none' }}
          >
            <Label size={14.5} weight={600}>{COPY.kinds[kind]}</Label>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The first screen: the places a player can start from, one group at a time.
 * @param {number} p.side      where a group comes in from: 1 the right, going on, -1 the left, going back, and 0 when it just stands there
 * @param {function} p.onKind  another group by its name, its side, and the button that was pressed
 */
function First({ places, walk, form, width, id, side, onPick, onKind, reducedMotion }) {
  const { isPhone } = form;
  const kinds = kindsOf(places);
  const ids = kinds.map((kind) => kind.id);
  const shown = shownKindOf(walk, kinds)?.id ?? null;
  const at = ids.indexOf(shown);
  const open = (to, button = null) => onKind(to, Math.sign(ids.indexOf(to) - at), button);
  const swipe = useSwipe((by) => { const to = ids[at + by]; if (to) open(to); });
  return (
    <div data-hub-connections-first="">
      <h2 tabIndex={-1} data-hub-connections-title="" style={{ margin: 0, fontSize: 21, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.01em', color: C.ink, outline: 'none' }}>{COPY.start.title}</h2>
      <p style={{ margin: `3px 0 ${isPhone ? 12 : 18}px`, fontSize: 14.5, lineHeight: 1.5, color: C.ink2 }}>{COPY.start.lead}</p>
      {shown === null ? null : (
        <div style={{ border: `1px solid ${HAIR_2}`, borderRadius: isPhone ? 18 : 20, overflow: 'hidden', background: `radial-gradient(520px 250px at 50% 62%, ${tint('teal', 0.09)}, transparent 74%), ${C.surface}` }}>
          {isPhone ? <Turns groups={ids} names={COPY.kinds} shown={shown} id={`${id}-kind`} onTurn={open} isOver /> : <KindNames ids={ids} shown={shown} id={id} onKind={open} />}
          <div data-hub-connections-kinds="" {...(isPhone ? swipe : null)} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', touchAction: isPhone ? 'pan-y pinch-zoom' : undefined }}>
            {kinds.map((kind) => <Kind key={`${kind.id} ${kind.id === shown}`} kind={kind} isHeld={kind.id !== shown} id={id} width={width} form={form} side={side} onPick={onPick} reducedMotion={reducedMotion} />)}
          </div>
        </div>
      )}
    </div>
  );
}

/** The walk so far. `bleed` is how far the row may reach into what stands beside it, so that it slides from edge to edge on a phone. */
function Way({ places, walk, form, bleed, above, width, onPlace, onAll }) {
  const { isPhone } = form;
  const side = bleed > 0 ? 12 : 0;
  // At its end after each step, and when the row has another width.
  const toEnd = useCallback((el) => { if (el) el.scrollLeft = el.scrollWidth; }, [walk.way.length, width]); // eslint-disable-line react-hooks/exhaustive-deps
  // A browser leaves a button that is partly in view where it is, were it by a few pixels. On a phone "All places" lies over the row's end and is always in
  // view. A finger's press slides nothing.
  const onFocus = ({ currentTarget: row, target }) => {
    const all = row.lastElementChild;
    if ((isPhone && target === all) || !target.matches(':focus-visible')) return;
    const [its, left] = [target.getBoundingClientRect(), row.getBoundingClientRect().left + 4];
    const right = isPhone ? all.getBoundingClientRect().left : row.getBoundingClientRect().right - 4;
    if (its.left < left) row.scrollLeft -= left - its.left;
    else if (its.right > right) row.scrollLeft += Math.min(its.right - right, its.left - left);
  };
  const look = { ...bare, flex: 'none', minHeight: PHONE_TARGET, display: 'flex', alignItems: 'center', gap: 9, padding: '3px 10px 3px 3px', borderRadius: 99, whiteSpace: 'nowrap' };
  const size = isPhone ? 13.5 : 14;
  return (
    <nav
      ref={toEnd} onFocus={onFocus} aria-label={COPY.spoken.way} data-hub-connections-way=""
      style={{ display: 'flex', alignItems: 'center', minHeight: 48, margin: `0 ${-bleed}px ${isPhone ? 4 : 8}px`, padding: `0 ${side}px`, overflowX: 'auto', overscrollBehaviorX: 'contain', scrollbarWidth: 'none', scrollMarginTop: above }}
    >
      {walk.way.map((id, i) => {
        const place = placeOf(places, id);
        const isHere = i === walk.way.length - 1 && walk.open === null;
        return (
          <React.Fragment key={id}>
            {i > 0 ? <span aria-hidden="true" style={{ flex: 'none', width: isPhone ? 16 : 26, height: 2, marginRight: 4, opacity: 0.7, background: dots() }} /> : null}
            <button type="button" aria-current={isHere ? 'true' : undefined} onClick={(event) => onPlace(id, event.currentTarget)} data-hub-connections-to={id} data-hub-inset-focus="" style={{ ...look, color: isHere ? C.ink : C.ink2 }}>
              <PlacePicture id={place.picture} size={isPhone ? 34 : 36} /><Label size={size} weight={600}>{place.name}</Label>
            </button>
          </React.Fragment>
        );
      })}
      <button
        type="button" onClick={onAll} data-hub-connections-all="" data-hub-inset-focus=""
        style={{ ...look, marginLeft: 'auto', color: C.teal, ...(isPhone
          ? { position: 'sticky', right: -side, marginRight: -side, padding: `3px ${side + 2}px 3px 26px`, borderRadius: 0, background: `linear-gradient(90deg, transparent, ${cssVar('bg-app')} 18px)` }
          : { padding: '3px 4px 3px 14px' }) }}
      >
        <Label size={size} weight={600}>{COPY.allPlaces}</Label>
      </button>
    </nav>
  );
}

/** How far a picture is from where it goes, and how large it is against it. */
function travelOf(from, to) {
  if (!to.width) return null;
  return { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 2 - to.top - to.height / 2, scale: from.width / to.width };
}

/**
 * What shows of the page around `el`, in px down the window: what it scrolls in, as far as the window goes, without what lies over its edges, which its
 * scroll-padding keeps clear: on a phone the row of sections and the app's own row at the foot.
 */
function sightAround(el) {
  let at = el.parentElement;
  while (at !== null && !/auto|scroll/.test(getComputedStyle(at).overflowY)) at = at.parentElement;
  if (at === null) return { top: 0, bottom: window.innerHeight };
  const [box, { scrollPaddingTop, scrollPaddingBottom }] = [at.getBoundingClientRect(), getComputedStyle(at)];
  return { top: Math.max(0, box.top) + (parseFloat(scrollPaddingTop) || 0), bottom: Math.min(window.innerHeight, box.bottom) - (parseFloat(scrollPaddingBottom) || 0) };
}

/**
 * @param {object[]} p.places      the data's places (src/data)
 * @param {{ current: object|null }} p.kept  where the walk is kept (hub/connectionsModel.js)
 * @param {function} p.onDirection  a place taken as the player's direction
 * @param {function} p.onCompany    a smaller company taken
 * @param {number} p.bleed         px the walk's row may reach out on each side
 * @param {number} p.above         px left free over the walk when it goes to the top
 */
export default function ConnectionsView({ places, kept, onDirection, onCompany, bleed = 0, above = 0, reducedMotion }) {
  const root = useRef(null);
  const width = useHubWidth(root);
  const id = useId();
  // `pops`: the stops come out of the middle, after a step and as the tab is opened; `travel`: where the picture in the middle comes from; `side`: where a
  // group of the first screen comes in from. It is not kept, so a tab that is opened again just shows the group.
  const [now, setNow] = useState(() => ({ walk: kept.current ?? AT_FIRST, pops: true, travel: null, side: 0 }));
  const { walk, pops, travel, side } = now;
  const form = formOf(width ?? 0);
  const place = placeOf(places, middleOf(walk));
  const rows = place ? rowsOf(places, place.id) : [];

  const part = (name) => root.current.querySelector(`[data-hub-connections-${name}]`);
  const go = (next, more) => {
    kept.current = next;
    flushSync(() => setNow((was) => ({ ...was, walk: next, pops: false, side: 0, ...more })));
  };
  /** The walk to the top of the window. */
  const toTop = () => part('way').scrollIntoView?.({ block: 'start', behavior: reducedMotion ? 'instant' : 'smooth' });
  /** To a place, its picture from the one that was pressed. */
  const walkOn = (to, from) => {
    const start = from.querySelector('[data-hub-place-picture]').getBoundingClientRect();
    go(walkTo(walk, to), { pops: true, travel: null });
    const heading = part('heading');
    heading.focus({ preventScroll: true });
    // The box's words come up a few px as they fade in: what holds them is where the heading will stand.
    if (isOutOfSight(sightAround(part('way')), part('way').getBoundingClientRect().top, part('said').getBoundingClientRect().top + heading.offsetHeight)) toTop();
    if (!reducedMotion) setNow((was) => ({ ...was, travel: travelOf(start, part('middle').getBoundingClientRect()) }));
  };
  /** The open stop closes, and has the focus. */
  const back = () => {
    const to = walk.open;
    go(close(walk));
    part(`stop="${to}"`).focus();
  };
  const onStop = (row) => ({ currentTarget }) => {
    // Some browsers give a button no focus when it is pressed.
    currentTarget.focus({ preventScroll: true });
    const next = press(walk, row);
    go(next);
    if (form.isPhone && next.open !== null) toTop();
  };
  const onPlace = (to, from) => { if (to === middleOf(walk)) go(close(walk)); else walkOn(to, from); };
  const onTurn = (group, arrow = null) => {
    go(turnTo(walk, group), { pops: true });
    if (arrow && !arrow.isConnected) part('turn')?.focus({ preventScroll: true });
  };
  const onKind = (kind, by, button) => {
    button?.focus({ preventScroll: true });
    if (by === 0) return;
    go(toKind(walk, kind), { side: by });
    if (button && !button.isConnected) part('kind')?.focus({ preventScroll: true });
  };
  const onAll = () => {
    go(endWay(walk));
    const title = part('title');
    title.focus({ preventScroll: true });
    title.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
  };
  const onKeyDown = (event) => { if (event.key === 'Escape' && walk.open !== null) back(); };

  return (
    <div ref={root} tabIndex={-1} onKeyDown={onKeyDown} data-hub-connections={form.isPhone ? 'phone' : form.isBeside ? 'beside' : 'under'} style={{ minWidth: 0, outline: 'none' }}>
      <style data-hub-connections-css="">{stateCss()}</style>
      {width === null ? null : place === null ? <First places={places} walk={walk} form={form} width={width} id={id} side={side} onPick={walkOn} onKind={onKind} reducedMotion={reducedMotion} /> : (
        <>
          <Way places={places} walk={walk} form={form} bleed={bleed} above={above} width={width} onPlace={onPlace} onAll={onAll} />
          <div style={{ display: 'grid', gridTemplateColumns: form.isBeside ? `minmax(0, 1fr) ${BOX_WIDTH}px` : 'minmax(0, 1fr)', border: `1px solid ${HAIR_2}`, borderRadius: form.isPhone ? 18 : 20, overflow: 'hidden', background: C.surface }}>
            <ConnectionsMap places={places} place={place} rows={rows} walk={walk} isPhone={form.isPhone} width={form.map} id={id} pops={pops} travel={travel} onStop={onStop} onTurn={onTurn} reducedMotion={reducedMotion} />
            <ConnectionsBox places={places} place={place} rows={rows} row={openRowOf(walk, rows)} form={form} onBack={back} onWalk={() => walkOn(walk.open, part(`stop="${walk.open}"`))} onDirection={onDirection} onCompany={onCompany} reducedMotion={reducedMotion} />
          </div>
        </>
      )}
    </div>
  );
}
