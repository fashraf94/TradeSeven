// src/components/CommandCenter/sections/Monitoring.jsx
//
// Monitoring in tabs — THE OPEN ROW: the head, the research agent with what it has on its mind, the four tabs, one slide at a time and the
// slides' names. It opens under the followed plan it belongs to (FollowedRows.jsx) and draws what the hook read for it (src/hooks/useHubPlans.js).
//   - THE WORDS AROUND THE AGENT each have a stored fact behind them. They light one after another, once; a press lights one and goes to the
//     tab, the slide and the day it belongs to.
//   - THE TABS open by a press or by the arrow keys, as the hub's own sections do. Each keeps the slide it opened on, or the one the player left it on.
//   - THE SLIDES move by a swipe (the browser's own), by a mouse drag, by the arrows, by the arrow keys and by their names, and left always
//     goes back. A slide out of view cannot be reached. A drag never presses what is under it. Of many slides the names around the open one stand.
//   - THE HEIGHT does not change while the player moves around in a tab: every line it can say has its room from the start. Another tab may need
//     more, and never takes any away.
//   - With reduced motion there is no tour, no light on a wire, and a slide changes at once.
// No effect, timer, listener or observer: the tour is on the plan page's one clock (hub/usePlanPlay.js).

import React, { use, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cssVar } from '../../../theme/cssTokens';
import { motionToken } from '../../../theme/motion';
import AgentForm from '../../AgentForm/AgentForm';
import { getAgentGrowth } from '../../AgentForm/agentGrowth';
import { HubAgentFormContext } from '../HubAgentForm';
import { bandAgentNameOf } from '../hub/bandModel';
import { rovingIndex } from '../hub/composition';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { agentOf, MONITOR_COPY as M } from '../hub/monitorCopy';
import { calendarOf, calendarSlidesOf, monthOf, shownAt, SHOWN } from '../hub/monitorCalendarModel';
import { digSlides } from '../hub/monitorDigModel';
import { formOf, mindPlacesOf, tourFrameAt, tourMomentOf, tourOf } from '../hub/monitorDrawings';
import { headOf, mindOf, tabsOf } from '../hub/monitorModel';
import { notesSlidesOf } from '../hub/monitorNotesModel';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';
import { pilotArchetypeOf } from '../hub/pilotBand';
import { stockOf } from '../hub/planBoardModel';
import usePlanPlay from '../hub/usePlanPlay';
import { Label, LoadingLine } from '../HubParts';
import MonitorCalendar from './MonitorCalendar';
import MonitorDig from './MonitorDig';
import MonitorNotes from './MonitorNotes';
import MonitorPlan from './MonitorPlan';
import { Act, companyColor, keepDots, Labels, Light, Mark, Reach, Said, StateDot } from './MonitorParts';
import { Unseen } from './PlanParts';

/** The height the open row has on each form before its panel is there: what it then has, or a little less (measured in a browser at six widths). */
const heightOf = (form) => (form.isNarrow ? 862 : form.isPhone ? 824 : 672);
/** The room a slide has at the least. */
const slideHeightOf = (form) => (form.isNarrow ? 460 : form.isPhone ? 440 : 380);

// ── the agent and its words ─────────────────────────────────────────────────

/** The research agent, bare: it moves as the app's figures do. */
function Figure({ size, reducedMotion }) {
  const { coreStage, armorStage } = getAgentGrowth(null);
  const rate = reducedMotion ? 'still' : 'half';
  return <AgentForm archetype={undefined} mood="idle" coreStage={coreStage} armorStage={armorStage} allegiance="player" size={size} reducedMotion={reducedMotion} bloom="css" batched clip rate={rate} paused={false} />;
}

/** Only the ring's own two pixels are left of a filled circle. */
const RING_MASK = () => `radial-gradient(farthest-side, transparent calc(100% - 2px), ${C.white} calc(100% - 1.5px))`;
const toneOf = (tone) => ({ open: cssVar('amber'), company: companyColor(), check: C.teal, around: C.copper, pattern: C.gold }[tone]);

/** One word. It hangs from its own side; the lit look comes and goes by the app's token, on a layer of its own. */
function Word({ word, place, form, isLit, onPress, reducedMotion }) {
  return (
    <button
      type="button" onClick={onPress} data-hub-monitor-word={word.id} data-hub-monitor-lit={isLit ? '' : undefined}
      style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'absolute', [place.side]: place.edge, top: place.y, transform: 'translateY(-50%)', maxWidth: place.most, padding: form.isNarrow ? '5px 6px' : form.isPhone ? '5px 9px' : '6px 11px', borderRadius: 99, border: `1px solid ${HAIR_2}`, background: C.surface, color: isLit ? C.ink : C.ink2 }}
    >
      <motion.span aria-hidden="true" initial={false} animate={{ opacity: isLit ? 1 : 0 }} transition={motionToken('fade', { reducedMotion })} style={{ position: 'absolute', inset: -1, borderRadius: 99, border: `1px solid ${tint('teal', 1)}`, background: tint('teal', 0.12), boxShadow: `0 0 18px ${tint('teal', 0.25)}` }} />
      <Label size={form.isNarrow ? 11.5 : form.isPhone ? 12 : 12.5} weight={600} style={{ position: 'relative', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.4 }}>
        <span aria-hidden="true" style={{ display: 'inline-block', width: form.isNarrow ? 6 : 7, height: form.isNarrow ? 6 : 7, borderRadius: '50%', marginRight: form.isNarrow ? 4 : 6, verticalAlign: 1, background: toneOf(word.tone) }} />
        {place.text}
      </Label>
      {form.isPhone ? <Reach under={9} /> : null}
    </button>
  );
}

/**
 * The words with their wires, and what the lit one says. The tour keeps its moment here, so the agent's own drawing (`children`) is not drawn
 * again with it.
 * @param {Array} p.words     mindOf(...)'s
 * @param {function} p.onGo   go to where a word belongs
 */
function Mind({ words, form, reducedMotion, onGo, children }) {
  const places = useMemo(() => mindPlacesOf(words, form), [words, form]);
  const [chosen, setChosen] = useState(0);
  const tour = useMemo(() => tourOf(words.length), [words.length]);
  const play = usePlanPlay(reducedMotion ? null : tour, { reducedMotion, frameAt: tourFrameAt, momentOf: tourMomentOf });
  // It starts as the row opens, once: the first press of its one button, from the moment the words are there.
  const starts = useCallback((el) => { if (el && tour && !reducedMotion) play.press(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lit = Math.min(play.open ? play.frame.lit : chosen, Math.max(0, words.length - 1));
  const press = (i) => () => { play.close(); setChosen(i); onGo(words[i].to); };
  const { width, height, middle, ring } = places;
  const size = form.agent;
  return (
    <div ref={starts} data-hub-monitor-mind="" style={{ minWidth: 0, width: form.isPhone ? 'auto' : width, paddingTop: form.isPhone ? 4 : 0 }}>
      <div style={{ position: 'relative', height }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'block', overflow: 'visible' }}>
          {places.words.map(({ id, path, points }, i) => (
            <g key={id}>
              <path d={path} fill="none" strokeWidth={1.2} style={{ stroke: tint('teal', 0.17) }} />
              {i === lit ? <path d={path} fill="none" strokeWidth={1.8} strokeDasharray="5 6" style={{ stroke: C.teal, filter: `drop-shadow(0 0 5px ${tint('teal', 0.8)})` }} /> : null}
              {i === lit ? <Light key={`${id}${width}`} points={points} color={C.white} reducedMotion={reducedMotion} /> : null}
            </g>
          ))}
        </svg>
        <span aria-hidden="true" data-hub-monitor-agent="" style={{ position: 'absolute', left: middle[0] - size / 2, top: middle[1] - size / 2, width: size, height: size, pointerEvents: 'none' }}>
          {children}
          <span style={{ position: 'absolute', inset: size / 2 - ring, borderRadius: '50%', border: `1px solid ${tint('teal', 0.2)}` }} />
          {/* The bright part of the ring turns to the word that is said. */}
          <motion.span initial={false} animate={{ rotate: places.words[lit]?.angle ?? 0 }} transition={motionToken('smooth', { reducedMotion })} style={{ position: 'absolute', inset: size / 2 - ring, borderRadius: '50%', padding: 2, background: `conic-gradient(from 90deg, ${tint('teal', 0.8)}, transparent 22%, transparent 78%, ${tint('teal', 0.8)})`, WebkitMask: RING_MASK(), mask: RING_MASK() }} />
        </span>
        {places.words.map((place, i) => <Word key={place.id} word={words[i]} place={place} form={form} isLit={i === lit} onPress={press(i)} reducedMotion={reducedMotion} />)}
      </div>
      {/* Every word's line lies in the same place, so the row keeps its height whichever is said. It is read aloud after a press, not while they take turns. */}
      <p aria-live={play.running ? 'off' : 'polite'} data-hub-monitor-caption="" style={{ margin: 0, display: 'grid', alignItems: 'start', padding: form.isPhone ? '4px 14px 8px' : '2px 20px 8px', minHeight: form.isPhone ? 36 : 27, fontSize: form.isPhone ? 12.5 : 13, lineHeight: 1.4, textAlign: 'center', color: C.ink2, textWrap: 'balance', overflowWrap: 'anywhere' }}>
        {words.map((word, i) => (
          <span key={word.id} aria-hidden={i === lit ? undefined : true} style={{ gridArea: '1 / 1', minWidth: 0, visibility: i === lit ? 'visible' : 'hidden' }}>
            <Said lines={[word.line]} />
            {word.labels.length > 0 ? <span style={{ display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginLeft: 7, verticalAlign: 'middle' }}><Labels labels={word.labels} /></span> : null}
          </span>
        ))}
      </p>
    </div>
  );
}

// ── the head ────────────────────────────────────────────────────────────────

/** What is so now, and under it when a check was and when the next one is. The section it stands in is named Monitoring, so here that word is only read aloud. */
function Head({ head, form, titleId }) {
  const { isPhone } = form;
  const when = isPhone ? head.next : head.days;
  return (
    <div style={isPhone ? { padding: '8px 14px 0' } : { minWidth: 0, alignSelf: 'center', paddingRight: 12 }}>
      <h3 id={titleId} style={{ margin: 0, position: 'absolute' }}><Unseen>{M.section.name}</Unseen></h3>
      {head.now ? <p data-hub-monitor-now="" style={{ margin: 0, fontSize: isPhone ? 15.5 : 20, fontWeight: 600, lineHeight: 1.35, letterSpacing: '-0.01em', color: C.ink, textWrap: isPhone ? 'pretty' : 'balance', overflowWrap: 'anywhere' }}><StateDot state={head.dot} style={{ marginRight: 7, verticalAlign: isPhone ? 1 : 2 }} />{head.now}</p> : null}
      {when ? <p data-hub-monitor-days="" style={{ margin: isPhone ? '1px 0 0' : '5px 0 0', fontSize: isPhone ? 12 : 13, lineHeight: 1.4, color: C.ink3, textWrap: 'balance' }}>{keepDots(when)}</p> : null}
    </div>
  );
}

// ── the tabs and the slides' names ──────────────────────────────────────────

/** The four tabs. Left and right open the next one. */
function Tabs({ tabs, open, form, panelId, onOpen }) {
  const onKeyDown = (event) => {
    const to = rovingIndex(event.key, tabs.indexOf(open), tabs.length);
    if (to === null || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    onOpen(tabs[to].id);
    event.currentTarget.querySelector(`[data-hub-monitor-tab="${tabs[to].id}"]`)?.focus({ preventScroll: true });
  };
  return (
    <div role="tablist" aria-label={M.section.name} onKeyDown={onKeyDown} style={{ display: 'flex', gap: form.isPhone ? 0 : 4, justifyContent: form.isPhone ? 'space-between' : 'flex-start', padding: form.isPhone ? '0 6px' : '0 20px', borderBottom: `1px solid ${HAIR}` }}>
      {tabs.map((tab) => {
        const isOpen = tab === open;
        const inset = form.isPhone ? 6 : 12;
        return (
          <button
            key={tab.id} type="button" role="tab" id={`${panelId}-${tab.id}`} aria-selected={isOpen} aria-controls={isOpen ? panelId : undefined} tabIndex={isOpen ? 0 : -1} onClick={() => onOpen(tab.id)} data-hub-monitor-tab={tab.id}
            style={{ appearance: 'none', font: 'inherit', position: 'relative', display: 'flex', alignItems: 'center', gap: 8, minHeight: form.isPhone ? PHONE_TARGET : 45, padding: form.isNarrow ? '0 5px' : form.isPhone ? '0 7px' : '0 16px', border: 'none', background: 'transparent', whiteSpace: 'nowrap', cursor: 'pointer', color: isOpen ? C.ink : C.ink3 }}
          >
            {form.isPhone ? null : <Mark name={tab.id} />}
            <Label size={form.isNarrow ? 12.5 : form.isPhone ? 13 : 14.5} weight={600}>{tab.name}</Label>
            {isOpen ? <span aria-hidden="true" style={{ position: 'absolute', left: inset, right: inset, bottom: -1, height: 2, borderRadius: 2, background: C.teal, boxShadow: `0 0 10px ${tint('teal', 1)}` }} /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** So many names stand at once: of more slides the ones around the open one, and the arrows reach the rest. */
const NAMES = 7;

/** `list` is the names' own box, and `wasOn` whether the player was on one of them when the slide changed: that name may be gone, so the open one takes the focus. */
function Names({ slides, at, form, onGo, list, wasOn }) {
  const takesFocus = (el) => { if (!el || !wasOn.current) return; wasOn.current = false; el.focus({ preventScroll: true }); };
  // On the smallest phones a long name leaves the dots no room beside it: all of them then stand under it, the open one lit. It has no room of its own at its ends, which would lie over the arrows.
  const isUnder = form.isNarrow;
  const from = Math.max(0, Math.min(at - (NAMES - 1) / 2, slides.length - NAMES));
  const inView = slides.slice(from, from + NAMES);
  const arrow = (to, mark, word) => {
    const isOff = to < 0 || to >= slides.length;
    return <button type="button" aria-label={word} aria-disabled={isOff ? true : undefined} onClick={() => onGo(to)} data-hub-monitor-arrow={mark} style={{ appearance: 'none', width: form.isPhone ? PHONE_TARGET : 40, height: form.isPhone ? PHONE_TARGET : 40, flexShrink: 0, padding: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `1px solid ${HAIR_2}`, background: 'transparent', color: C.ink, cursor: isOff ? 'default' : 'pointer', opacity: isOff ? 0.28 : 1 }}><Mark name={mark} size={20} /></button>;
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: form.isPhone ? 4 : 10, padding: form.isPhone ? '6px 12px 10px' : '8px 18px 12px', borderTop: `1px solid ${HAIR}` }}>
      {arrow(at - 1, 'back', M.spoken.previous)}
      <div ref={list} style={{ ...(isUnder ? { display: 'grid', gridTemplateColumns: `repeat(${inView.length}, minmax(0, 1fr))`, gridTemplateRows: '18px 26px', placeItems: 'center' } : { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: form.isPhone ? 0 : 4 }), minWidth: 0, flex: '1 1 auto' }}>
        {isUnder ? <span aria-hidden="true" style={{ gridArea: `2 / ${at - from + 1}`, width: 8, height: 8, borderRadius: '50%', background: C.ink }} /> : null}
        {inView.map((slide, n) => {
          const i = from + n;
          const isDot = form.isPhone && i !== at;
          const word = slide.shown ?? slide.name;
          const place = !isDot ? { gridArea: '1 / 1 / 2 / -1', minHeight: 18 } : { gridArea: `2 / ${n + 1}`, width: '100%', minHeight: 26 };
          return (
            <button
              key={slide.id} ref={i === at ? takesFocus : undefined} type="button" aria-current={i === at ? 'true' : undefined} aria-label={isDot || word !== slide.name ? slide.name : undefined} onClick={() => onGo(i)} data-hub-monitor-name={slide.id}
              style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'relative', border: 'none', borderRadius: 99, display: 'grid', placeItems: 'center', whiteSpace: 'nowrap', color: i === at ? C.ink : C.ink3, background: i === at && !form.isPhone ? tint('scrim', 0.1) : 'transparent', minHeight: form.isPhone ? PHONE_TARGET : 36, padding: isDot || isUnder ? 0 : form.isPhone ? '0 6px' : '0 12px', ...(isDot ? { flex: '1 1 0', minWidth: 16, maxWidth: PHONE_TARGET } : null), ...(isUnder ? place : null) }}
            >
              {isDot ? <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: tint('scrim', 0.22) }} /> : <Label size={13} weight={600}>{word}</Label>}
              {isUnder && isDot ? <Reach over={0} under={10} /> : null}
            </button>
          );
        })}
      </div>
      {arrow(at + 1, 'on', M.spoken.next)}
    </div>
  );
}

// ── the open panel ──────────────────────────────────────────────────────────

const START_PX = 8;
/** How far a drag goes before it takes the player to the next slide. */
const PART = 0.12;

function Panel({ ref, id, row, monitor, monitoring, form, today, onOpenPlan, onNewIdea }) {
  const reducedMotion = useReducedMotion() === true;
  const { panel } = monitor;
  const called = bandAgentNameOf(use(HubAgentFormContext));
  const agent = useMemo(() => agentOf(called), [called]);
  // The pattern's own name of the archetype, before its card's; else the one the player has now; else main's words for it.
  const archetype = panel.pattern?.now?.title?.split(',')[0] ?? pilotArchetypeOf(use(PerGameLoadoutContext)?.agent)?.name ?? PLANS.board.fromArchetype;
  const words = useMemo(() => mindOf({ row, panel, today }), [row, panel, today]);
  const calendar = useMemo(() => calendarOf({ row, panel, agent, today }), [row, panel, agent, today]);
  const tabs = tabsOf(panel, { calendar: calendar && { slides: calendarSlidesOf(calendar, form), home: calendar.home }, dig: { slides: digSlides() }, notes: notesSlidesOf(panel, form) });
  const [tab, setTab] = useState('plan');
  const open = tabs.find((one) => one.id === tab) ?? tabs[0];
  const { slides } = open;
  // The slide each tab stands on, by the tab, from when it was opened: the one a tab opens on can be another one tomorrow.
  const [places, setPlaces] = useState({});
  const [names, wasOnName] = [useRef(null), useRef(false)];
  const [shown, setShown] = useState(SHOWN);
  const [answer, setAnswer] = useState('wrong');
  // The replay behind the third answer: shut, open, or shut again, when its door takes the focus. A panel that was read again has none yet.
  const [door, setDoor] = useState('shut');
  const isReplaying = door === 'open' && monitor.replay !== null;
  const pauses = useRef(null);
  // A slide that is no longer there (an ended plan has no price) leaves the player where the tab opens.
  const placeOf = (id) => slides.findIndex((slide) => slide.id === id);
  const at = Math.max(0, placeOf(places[open.id]) < 0 ? placeOf(open.home) : placeOf(places[open.id]));
  // What the last answer did, or why it was refused, stands on the check's slide until the player reads on from it. One that came while they were
  // somewhere else in the row was not seen yet, and waits there: `seen` is the line that stood on that slide as they last left it.
  const line = monitor.done ?? monitor.error ?? monitor.gone;
  const seen = useRef(null);
  const leaves = () => { if (slides[at].id === 'check' && !isReplaying) seen.current = line; };
  const readsOn = () => {
    leaves();
    if (line && seen.current === line) monitoring.heard();
  };
  const replay = { pauses, isOpen: isReplaying, isBack: door === 'back', open: () => { leaves(); setDoor('open'); monitoring.replay(); }, close: () => setDoor('back') };
  const setHere = (slide) => {
    leaves();
    wasOnName.current = names.current?.contains(document.activeElement) === true;
    setPlaces((was) => ({ ...was, [open.id]: slide }));
  };

  const track = useRef(null);
  const goal = useRef(null);
  const drag = useRef(null);
  const wasDragged = useRef(false);
  const last = slides.length - 1;
  // The track stands on its slide as it comes, with each tab, and again when the row has another width or the tab other slides (a new week, a new month).
  const arrives = useCallback((el) => { track.current = el; if (el) { goal.current = null; el.scrollLeft = at * el.clientWidth; } }, [open.id, form.width, last, slides[0].id]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (to) => {
    const el = track.current;
    if (to < 0 || to > last || !el) return;
    // What the player is on goes out of reach with its slide: the focus stays in the track.
    if (to !== at && el.contains(document.activeElement)) el.focus({ preventScroll: true });
    goal.current = to;
    if (to !== at) { pauses.current?.(); setHere(slides[to].id); }
    const left = to * el.clientWidth;
    if (el.scrollTo) el.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' }); else el.scrollLeft = left;
  };
  // The row keeps the height it had in the tab before: what a player pressed never moves away from the finger because less is under it.
  const frame = useRef(null);
  const [kept, setKept] = useState({ width: null, height: 0 });
  const openTab = (next, slide = null) => {
    const { home } = tabs.find((one) => one.id === next);
    setPlaces((was) => ({ ...was, [next]: slide ?? was[next] ?? home }));
    if (next === open.id) return;
    // The player reads on: what the last answer did is said no more once it was seen, and the replay's door, which had the focus back, does not take it again.
    readsOn();
    setDoor((was) => (was === 'back' ? 'shut' : was));
    setKept({ width: form.width, height: frame.current?.offsetHeight ?? 0 });
    setTab(next);
  };
  const goWhere = (to) => {
    const next = tabs.find((one) => one.id === to.tab);
    if (to.answer) { readsOn(); setAnswer(to.answer); setDoor('shut'); }
    if (to.day) setShown((was) => shownAt(was, to));
    const slide = to.day ? monthOf(to.day) : to.slide ?? next.home;
    if (next === open) goTo(placeOf(slide)); else openTab(next.id, slide);
  };
  // The arrow keys move the slides from anywhere in the row, its own button too; the tabs keep them for themselves.
  useImperativeHandle(ref, () => (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    goTo(at + way);
  });

  const snaps = (el, is) => { el.style.scrollSnapType = is ? 'x mandatory' : 'none'; };
  const onScroll = ({ currentTarget: el }) => {
    if (!el.clientWidth) return;
    const place = el.scrollLeft / el.clientWidth;
    if (goal.current !== null) {
      if (Math.abs(place - goal.current) < 0.02) { goal.current = null; snaps(el, true); }
      return;
    }
    const near = Math.max(0, Math.min(Math.round(place), last));
    if (near !== at) { pauses.current?.(); setHere(slides[near].id); }
  };
  const onPointerDown = ({ currentTarget: el, pointerType, button, clientX }) => {
    [goal.current, wasDragged.current] = [null, false];
    snaps(el, true);
    drag.current = pointerType === 'mouse' && button === 0 ? { x: clientX, left: el.scrollLeft, isOn: false } : null;
  };
  const onPointerMove = ({ currentTarget: el, pointerId, clientX }) => {
    const held = drag.current;
    if (!held) return;
    const by = clientX - held.x;
    if (!held.isOn) {
      if (Math.abs(by) <= START_PX) return;
      held.isOn = true;
      el.setPointerCapture?.(pointerId);
      snaps(el, false);
      el.style.userSelect = 'none';
    }
    el.scrollLeft = held.left - by;
  };
  const onPointerUp = ({ currentTarget: el, clientX }) => {
    const held = drag.current;
    drag.current = null;
    if (!held?.isOn) return;
    wasDragged.current = true;
    el.style.userSelect = '';
    const [width, by] = [el.clientWidth || 1, clientX - held.x];
    const from = Math.round(held.left / width);
    goTo(Math.max(0, Math.min(Math.abs(by) > width * PART ? from - Math.sign(by) : from, last)));
  };
  /** The press that ends a drag is not a press; one from the keyboard always is. */
  const onClickCapture = (event) => {
    if (!wasDragged.current || event.detail === 0) return;
    wasDragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const [titleId, panelId] = [`${id}-title`, `${id}-slides`];
  const place = (i) => M.spoken.place(slides[i].name, i + 1, slides.length);
  const own = { row, panel, monitor, monitoring, form, agent, archetype, today, reducedMotion, answer, onAnswer: setAnswer, replay, onOpenPlan, onNewIdea };
  const mind = <Mind words={words} form={form} reducedMotion={reducedMotion} onGo={goWhere}><Figure size={form.agent} reducedMotion={reducedMotion} /></Mind>;
  const head = <Head head={headOf(panel, row, stockOf(row))} form={form} titleId={titleId} />;
  return (
    <>
      {form.isPhone ? <>{head}{mind}</> : <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', minHeight: 170, padding: '4px 0 0 24px' }}>{head}{mind}</div>}
      <Tabs tabs={tabs} open={open} form={form} panelId={panelId} onOpen={openTab} />
      <div ref={frame} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${open.id}`} style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: kept.width === form.width ? kept.height : 0 }}>
        <Unseen><span aria-live="polite">{place(at)}</span></Unseen>
        <div
          key={open.id} ref={arrives} tabIndex={-1} data-hub-monitor-track="" data-hub-inset-focus=""
          onScroll={onScroll} onWheel={() => { goal.current = null; }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClickCapture={onClickCapture}
          style={{ display: 'flex', flex: '1 0 auto', minHeight: slideHeightOf(form), overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', scrollbarWidth: 'none' }}
        >
          {slides.map((slide, i) => (
            <div key={slide.id} role="group" aria-label={place(i)} inert={i !== at} data-hub-monitor-slide={slide.id} style={{ flex: '0 0 100%', minWidth: 0, scrollSnapAlign: 'start', scrollSnapStop: 'always' }}>
              {open.id === 'plan' ? <MonitorPlan id={slide.id} {...own} /> : null}
              {open.id === 'calendar' ? <MonitorCalendar month={slide.id} calendar={calendar} shown={shown} onShown={setShown} form={form} /> : null}
              {open.id === 'dig' ? <MonitorDig id={slide.id} row={row} panel={panel} form={form} today={today} reducedMotion={reducedMotion} /> : null}
              {open.id === 'notes' ? <MonitorNotes week={slide.id} row={row} panel={panel} form={form} agent={agent} today={today} /> : null}
            </div>
          ))}
        </div>
        <Names slides={slides} at={at} form={form} onGo={goTo} list={names} wasOn={wasOnName} />
      </div>
    </>
  );
}

/**
 * The region under an open row.
 * @param {object} p.keys          takes what the arrow keys do while the panel is there (FollowedRows.jsx hears them for the whole row)
 * @param {string} p.id            the region's id, for the row's own button
 * @param {object} p.row           the followed plan's row
 * @param {object} p.monitor       the hook's open row, and `monitoring` what can be asked of it
 * @param {number|null} p.width    the width the list has
 * @param {string} p.today         the market date in New York
 * @param {function} p.onOpenPlan  the plan's own page
 * @param {function} p.onNewIdea   the box where an idea is written
 */
export default function Monitoring({ keys, id, row, monitor, monitoring, width, today, onOpenPlan, onNewIdea }) {
  const reducedMotion = useReducedMotion() === true;
  const form = useMemo(() => formOf(width), [width]);
  const { status, error } = monitor;
  // The button goes with its line while the read is out: the focus goes to the row's own first, which stays.
  const retry = ({ currentTarget }) => {
    currentTarget.closest('[data-hub-followed-plan]')?.querySelector('[data-hub-plan-row]').focus({ preventScroll: true });
    monitoring.retry();
  };
  return (
    <motion.section
      id={id} aria-labelledby={status === 'ready' ? `${id}-title` : undefined} aria-label={status === 'ready' ? undefined : M.section.name} data-hub-monitor={status} data-hub-monitor-form={form.isNarrow ? 'narrow' : form.isPhone ? 'phone' : 'wide'}
      initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('smooth', { reducedMotion })}
      style={{ minHeight: heightOf(form), minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', border: `1px solid ${HAIR_2}`, borderTop: 'none', borderRadius: '0 0 18px 18px', background: `radial-gradient(900px 260px at 66% 0, ${tint('teal', 0.09)}, transparent 70%), linear-gradient(${C.raised}, ${C.surface} 190px)` }}
    >
      {status === 'loading' ? <LoadingLine style={{ padding: form.isPhone ? 14 : 24 }}>{PLANS.page.loading}</LoadingLine> : null}
      {status === 'error' ? (
        <div role="alert" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: form.isPhone ? 14 : 24, fontSize: 14, lineHeight: 1.5, color: C.ink }}>
          <span style={{ flex: '1 1 220px', minWidth: 0 }}>{error?.message ?? M.notLoaded}</span>
          <Act form={form} word={PLANS.retry} onPress={retry} data-hub-monitor-act="retry" style={{ flex: 'none' }} />
        </div>
      ) : null}
      {status === 'ready' ? <Panel ref={keys} id={id} row={row} monitor={monitor} monitoring={monitoring} form={form} today={today} onOpenPlan={onOpenPlan} onNewIdea={onNewIdea} /> : null}
    </motion.section>
  );
}
