// src/components/CommandCenter/BookBand.jsx
//
// The portfolio hub's slice 2 — THE TWO-AGENT BAND AND ITS SPLIT BAR (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §4 slice 2, §5; Amendment C, docs/specs/20261127_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_C.md, PH-35 to PH-41; the design's
// Band6, ccp6-parts.jsx). In the book layout the band takes today's hero's place, at every composition.
//
// The band is drawn FROM INSIDE today's two stages (ShadowStage.jsx: ShadowStage on the wide compositions, PhoneArmoryStage on the
// phone), each change a literal ternary on the switch, so the agent's figure is today's hero figure — the same HubAgentForm, at the same
// place in the tree — and it never remounts when the book arrives (spec PH-9's one switch is the words around it). What the stages draw
// in the book layout instead of the hero's own parts comes from here:
//   - the section's, the row's and the figure cell's styles (the band's grid: the agent's half at the left, the archetype's at the
//     right, the split bar under both on the phone shapes and between them on the desktop);
//   - BandAgentText: the agent's name and role where the hero's name and status were (the phone);
//   - BandRest: everything else — the agent's status, the archetype's figure, name and status, and the split bar, then BandLive last;
//   - BandLive: today's status line, kept as the hub's one live region (the hold's phases and the deploy's words, none of which says
//     "Shadow"), off screen, since the band's status lines are the desks' own words. It sits at the end of the band, so a screen reader
//     meets the names and the desks' lines first (review S2W-6), and it carries no hold percentage, which belongs beside a visible line
//     (review S2W-3; the hold control draws its own fill).
// Words: the model's (hub/bandModel.js) — the hub's agent's name, the view's archetype name, each desk's strip text, the split's text.
// No "Shadow" in any word, region name or figure label (PH-29). On the phone the archetype's figure is a still (PH-15); both figures
// take the stage's pause (PH-40). The pulse, the halo and the presets have no built source and are not drawn (PH-41, PH-3).
// Slice 4 (spec §4 slice 4; the design's Band6): each half is one button, with the design's chevron beside the name, opening its sheet
// (BookSheets.jsx) — the agent's half the agent's sheet, the archetype's half the archetype's. The button is a sibling laid over the
// half's grid cells, never a new parent of its parts, so the agent's figure (today's hero, the same element) never remounts; the
// half's drawn words are then hidden from screen readers, which hear them once, in the button's name ("… Open"). The handlers come
// from the shell through BookBandOpenContext. The split bar stays plain: no sheet, no presets (PH-39). No effect, timer, listener or
// observer (commandCenterHub.mount.guard.test.js).

import React, { createContext, use, useState } from 'react';
import AgentForm from '../AgentForm/AgentForm';
import { formForArchetype, hasWebGL } from '../AgentForm/agentFormSpec';
import { getAgentGrowth } from '../AgentForm/agentGrowth';
import { HubAgentFormContext } from './HubAgentForm';
import { HubBookReadContext } from './hub/hubBookRead';
import { BAND_SHAPES, bandArchetypeRate, bandChevronOf, bandHalfAreasOf, bandNameLines, bandOf, bandSizesOf } from './hub/bandModel';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { C, HAIR, HAIR_2, MONO, tint } from './hub/hubStyle';
import { Icon } from './HubParts';

/**
 * Slice 4: the band's two open handlers, `{ agent, archetype }` (each a click handler from the shell's sheet registry), or null. The
 * shell provides it around its stage whenever the switch is on, in either layout, so no element is added above the hero's figure when
 * the layout changes. Without it (a stage drawn outside a shell) the halves are not buttons.
 */
export const BookBandOpenContext = /* @__PURE__ */ createContext(null);

/**
 * A press on a half, shown at once: the token's scrim over the half while it is held, with no motion (the parts' press, review S3F-4).
 * A plain string beside the band, never the hub's shared style.
 */
const BAND_PRESS_CSS = '[data-hub-band-open]:active { background: rgba(var(--ft-scrim-rgb), 0.06) !important; }';

/** Whether the shell handed both halves' handlers: only then are the halves buttons (and their drawn words hidden from readers). */
function bandOpensOf(open) {
  return typeof open?.agent === 'function' && typeof open?.archetype === 'function';
}

/** The band's two halves and its grid's areas (keys, never shown). */
const HALF = { AGENT: 'agent', ARCHETYPE: 'archetype' };
const AREA = { ATEXT: 'atext', ASTAT: 'astat', XROW: 'xrow', XTEXT: 'xtext', XFIG: 'xfig', XSTAT: 'xstat', BAR: 'bar' };

/** Read by screen readers, drawn nowhere. */
const OFF_SCREEN = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

/** The band's light: a teal wash behind the agent's half, a gold one behind the archetype's (Band6). */
function bandBackground() {
  return `radial-gradient(ellipse at 10% 36%, ${tint('teal', 0.07)}, transparent 46%), radial-gradient(ellipse at 90% 36%, ${tint('gold', 0.06)}, transparent 46%), ${C.surface}`;
}

/** The band's section, in place of the stage's: on the phone it is the band's grid; on the wide compositions its row is. */
export function bandSectionStyle(shape, phone) {
  const s = bandSizesOf(shape);
  const frame = { position: 'relative', borderRadius: 20, overflow: 'hidden', border: `1px solid ${HAIR}`, background: bandBackground(), minWidth: 0 };
  if (phone) {
    return { ...frame, padding: '10px 10px 0', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gridTemplateAreas: '"agent xrow" "astat xstat" "bar bar"', columnGap: s.halves };
  }
  return { ...frame, padding: shape === BAND_SHAPES.DESK ? '18px 22px' : '10px 10px 0' };
}

/** The phone stage's box (the hero's box): the agent's figure and its name, side by side. */
export function bandBoxStyle(shape) {
  const s = bandSizesOf(shape);
  return { gridArea: 'agent', display: 'flex', alignItems: 'flex-start', gap: s.gap, minWidth: 0, minHeight: s.figure };
}

/** The wide stage's row, as the band's grid: the desktop puts the bar between the halves; the narrower compositions put it under them. */
export function bandRowStyle(shape) {
  const s = bandSizesOf(shape);
  if (shape === BAND_SHAPES.DESK) {
    return { position: 'relative', display: 'grid', gridTemplateColumns: `${s.figure}px minmax(0, 1fr) 400px minmax(0, 1fr) ${s.figure}px`, gridTemplateAreas: '"afig atext bar xtext xfig"', columnGap: s.gap, alignItems: 'start' };
  }
  return { position: 'relative', display: 'grid', gridTemplateColumns: `${s.figure}px minmax(0, 1fr) minmax(0, 1fr) ${s.figure}px`, gridTemplateAreas: '"afig atext xtext xfig" "astat astat xstat xstat" "bar bar bar bar"', columnGap: s.gap };
}

/** The wide stage's figure cell: the agent's figure, and the live region off screen under it. */
export function bandFigureCellStyle() {
  return { gridArea: 'afig', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 };
}

/** Today's status line, kept as the hub's one live region in the band, off screen (its words are the deploy's; none says "Shadow"). */
export function BandLive({ children }) {
  return <div data-hub-band-live="" style={OFF_SCREEN}>{children}</div>;
}

/** The band as the model reads it, from the book scope and the hub's own agent read. */
function useBandModel() {
  return bandOf({ book: use(HubBookReadContext)?.read?.book ?? null, agentRead: use(HubAgentFormContext) });
}

/**
 * One half's name block: the design's two lines on shared baselines. The first line is the name (or its first word); the second the
 * rest of a two-word name, else the role, behind a zero-width strut set in the name's size so the two halves' second baselines meet.
 * A name too long for its column wraps, never cut.
 */
function BandName({ shape, who, name, role, right = false, area, chevron = false, hidden = false, children }) {
  const s = bandSizesOf(shape);
  const [first, rest] = bandNameLines(name, shape);
  const nameStyle = { fontSize: s.name, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink, overflowWrap: 'anywhere', hyphens: 'auto' };
  // Slice 4: the design's chevron beside the first line (a down chevron: the half opens a sheet), drawn only where the design draws it.
  const mark = chevron ? (
    <span aria-hidden="true" data-hub-band-chevron={who} style={{ display: 'inline-flex', verticalAlign: 'middle', color: C.ink3, margin: right ? '0 4px 0 0' : '0 0 0 4px' }}>
      <Icon name="chevD" size={shape === BAND_SHAPES.DESK ? 15 : 12} />
    </span>
  ) : null;
  return (
    <div data-hub-band-name={who} aria-hidden={hidden ? 'true' : undefined} style={{ gridArea: area, minWidth: 0, paddingTop: s.textTop, display: 'flex', flexDirection: 'column', alignItems: right ? 'flex-end' : 'flex-start', textAlign: right ? 'right' : 'left' }}>
      <div style={{ ...nameStyle, lineHeight: `${s.line1}px`, minHeight: s.line1, maxWidth: '100%' }}>{right ? mark : null}{first}{right ? null : mark}</div>
      {rest !== null ? (
        <div style={{ ...nameStyle, lineHeight: `${s.line2}px`, maxWidth: '100%' }}>
          {rest}
          <span style={OFF_SCREEN}>{' '}{role}</span>
        </div>
      ) : (
        <div style={{ fontSize: s.role, color: C.ink2, lineHeight: `${s.line2}px`, textWrap: 'balance', maxWidth: '100%' }}>
          <span aria-hidden="true" style={{ fontSize: s.name, fontWeight: 700 }}>{String.fromCharCode(0x200b)}</span>
          {role}
        </div>
      )}
      {children}
    </div>
  );
}

/** One desk's status line: a dot in its colour and its own strip text. With no line for it today, an empty line of the same height. */
function BandStatus({ shape, who, text, tone, right = false, area, hidden = false }) {
  const s = bandSizesOf(shape);
  const desk = shape === BAND_SHAPES.DESK;
  return (
    <div
      data-hub-band-status={who}
      aria-hidden={hidden ? 'true' : undefined}
      style={{
        gridArea: area, display: 'flex', flexDirection: right ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 6, minWidth: 0,
        fontSize: s.status, color: C.ink2, lineHeight: 1.35, minHeight: s.statusMin, marginTop: desk ? 8 : 6, textAlign: right ? 'right' : 'left',
      }}
    >
      {text ? <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: desk ? 6 : 5, background: tone }} /> : null}
      {text ? <span style={{ minWidth: 0, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{text}</span> : null}
    </div>
  );
}

/**
 * The archetype's figure: the archetype the book runs under, in its armor (the wide armory's centre figure's parts). A still on the
 * phone (PH-15), live elsewhere; paused with the agent's (PH-40). With no archetype the form knows, its box stays empty: no figure has a
 * source then (PH-41). Its accessible name says which archetype and whether it moves, as the hero's does (spec V1.2 §10).
 */
function BandArchetypeFigure({ size, codeId, name, rate, paused, reducedMotion, area }) {
  const [reported, setReported] = useState(null);
  const formStatus = reported && reported.key === codeId ? reported.status : (hasWebGL() ? 'loading' : 'unavailable');
  const still = reducedMotion || rate === 'still' || formStatus !== 'live';
  const box = { gridArea: area, width: size, height: size, flexShrink: 0 };
  if (!codeId || formForArchetype(codeId) === 'none') return <div aria-hidden="true" data-hub-band-figure="archetype" style={box} />;
  const { coreStage, armorStage } = getAgentGrowth(null);
  return (
    <div data-hub-band-figure="archetype" data-hub-band-figure-state={still ? 'still' : 'ambient'} style={box}>
      <AgentForm
        key={codeId}
        archetype={codeId}
        mood="idle"
        coreStage={coreStage}
        armorStage={armorStage}
        allegiance="player"
        size={size}
        reducedMotion={reducedMotion}
        bloom="css"
        batched
        rate={rate}
        paused={paused}
        clip
        label={BOOK.band.archetypeFigure(name, COPY.shadow.states[still ? 'still' : 'ambient'])}
        onStatus={(status) => setReported({ key: codeId, status })}
      />
    </div>
  );
}

/**
 * The split bar (PH-39): three segments in the design's order — the agent's desk, cash, the archetype's desk — each as wide as its
 * share, each desk's filled to its use and no further. Under them each part's name and share, and each desk's use, as the server wrote
 * them. Not a control. With no split, nothing; with no use, the shares alone.
 */
function BandBar({ shape, split, area }) {
  if (!split) return null;
  const desk = shape === BAND_SHAPES.DESK;
  const segment = (key, part, track, fill) => (
    <span key={key} data-hub-band-segment={key} style={{ flexGrow: part.share.number, flexShrink: 1, flexBasis: 0, minWidth: 0, background: track, borderRadius: 2, overflow: 'hidden', display: 'flex' }}>
      {part.use ? <span data-hub-band-fill={key} style={{ width: `${part.use.bar * 100}%`, maxWidth: '100%', background: fill }} /> : null}
    </span>
  );
  // The design's row (Band6): the three labels spaced between the bar's ends, each at its own width. The server's desk names are longer
  // than the design's bare names, so a label may shrink and wrap, never cut, where the row runs out of room (review S2G-5).
  const label = (key, part, right) => (
    <span data-hub-band-part={key} style={{ flex: '0 1 auto', minWidth: 0, textAlign: right ? 'right' : 'left', overflowWrap: 'anywhere' }}>
      <span style={{ color: C.ink2 }}>{part.name}</span>
      {' '}
      <span style={{ color: C.ink, fontWeight: 700 }}>{part.share.text}</span>
      {part.use ? <span style={{ display: 'block', color: C.ink3 }}>{BOOK.band.inUse(part.use.pct)}</span> : null}
    </span>
  );
  return (
    <div
      data-hub-band-bar=""
      style={{ gridArea: area, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, minHeight: 44, minWidth: 0, ...(desk ? { alignSelf: 'center', margin: '0 12px' } : { marginTop: 2 }) }}
    >
      <span aria-hidden="true" style={{ display: 'flex', gap: 2, height: 6 }}>
        {segment('agent', split.agent, tint('teal', 0.28), C.teal)}
        {segment('cash', split.cash, HAIR_2, HAIR_2)}
        {segment('archetype', split.archetype, tint('gold', 0.28), C.gold)}
      </span>
      <span data-hub-band-labels="" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, fontFamily: MONO, fontSize: 10, lineHeight: '13px', color: C.ink2 }}>
        {label('agent', split.agent, false)}
        <span data-hub-band-part="cash" style={{ flex: '0 0 auto', whiteSpace: 'nowrap', color: C.ink3, textAlign: 'center' }}>
          {split.cash.name}
          {' '}
          {split.cash.share.text}
        </span>
        {label('archetype', split.archetype, true)}
      </span>
    </div>
  );
}

/**
 * Slice 4: one half as one button — a sibling laid over the half's grid cells (hub/bandModel.js bandHalfAreasOf), empty, named as the
 * design names the half and ending "Open". It opens the half's sheet; the focus ring is drawn inside it (the band clips its corners).
 */
function BandHalfButton({ who, area, label, onOpen }) {
  if (typeof onOpen !== 'function') return null;
  return (
    <button
      type="button"
      data-hub-band-open={who}
      data-hub-inset-focus=""
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onOpen}
      // Stretched over its cells whatever the row aligns its items to (the desktop's row aligns them to the start, where an empty
      // button would be 44 px tall and leave the half's figure and words uncovered: seen in headless Edge at 1440).
      style={{ gridArea: area, alignSelf: 'stretch', justifySelf: 'stretch', position: 'relative', zIndex: 1, appearance: 'none', font: 'inherit', color: 'inherit', background: 'transparent', border: 'none', padding: 0, margin: 0, borderRadius: 12, cursor: 'pointer', minWidth: 0, minHeight: 44 }}
    />
  );
}

/** The phone: the agent's name and role beside its figure, in the hero's box. */
export function BandAgentText({ shape }) {
  const band = useBandModel();
  return <BandName shape={shape} who={HALF.AGENT} name={band.agent.name} role={band.agent.role} chevron={bandChevronOf(shape, band.archetype.name)} hidden={bandOpensOf(use(BookBandOpenContext))} />;
}

/**
 * Everything the band draws beside the agent's figure (and, on the wide compositions, its name): the agent's status, the archetype's
 * half and the split bar, as grid items of the stage's section (the phone) or row (the wide compositions). `phone` is the phone's stage.
 */
export function BandRest({ shape, phone = false, paused = false, reducedMotion = false, live = null }) {
  const band = useBandModel();
  const s = bandSizesOf(shape);
  // Slice 4: the halves' buttons, when the shell hands their handlers; each half's drawn words are then read once, in its button's name.
  const open = use(BookBandOpenContext);
  const asButtons = bandOpensOf(open);
  const areas = bandHalfAreasOf(shape, phone);
  const chevron = bandChevronOf(shape, band.archetype.name);
  const agentButton = asButtons ? <BandHalfButton who={HALF.AGENT} area={areas.agent} label={BOOK.band.openHalf(band.agent.name, band.agent.role, band.agent.status)} onOpen={open.agent} /> : null;
  const archetypeButton = asButtons ? <BandHalfButton who={HALF.ARCHETYPE} area={areas.archetype} label={BOOK.band.openHalf(band.archetype.name, band.archetype.role, band.archetype.status)} onOpen={open.archetype} /> : null;
  const press = asButtons ? <style data-hub-band-press="">{BAND_PRESS_CSS}</style> : null;
  const figure = (area) => (
    <BandArchetypeFigure area={area} size={s.figure} codeId={band.archetype.codeId} name={band.archetype.name} rate={bandArchetypeRate(phone)} paused={paused} reducedMotion={reducedMotion} />
  );
  const agentStatus = (area) => <BandStatus shape={shape} who={HALF.AGENT} area={area} text={band.agent.status} tone={C.teal} hidden={asButtons} />;
  const archetypeStatus = (area) => <BandStatus shape={shape} who={HALF.ARCHETYPE} area={area} text={band.archetype.status} tone={C.gold} right hidden={asButtons} />;
  if (phone) {
    return (
      <>
        {press}
        {agentButton}
        {agentStatus(AREA.ASTAT)}
        {archetypeButton}
        <div data-hub-band-half="archetype" style={{ gridArea: AREA.XROW, display: 'flex', flexDirection: 'row-reverse', alignItems: 'flex-start', gap: s.gap, minWidth: 0, minHeight: s.figure }}>
          {figure(undefined)}
          <BandName shape={shape} who={HALF.ARCHETYPE} name={band.archetype.name} role={band.archetype.role} right chevron={chevron} hidden={asButtons} />
        </div>
        {archetypeStatus(AREA.XSTAT)}
        <BandBar shape={shape} split={band.split} area={AREA.BAR} />
        <BandLive>{live}</BandLive>
      </>
    );
  }
  if (shape === BAND_SHAPES.DESK) {
    return (
      <>
        {press}
        {agentButton}
        <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={band.agent.name} role={band.agent.role} chevron={chevron} hidden={asButtons}>{agentStatus(undefined)}</BandName>
        <BandBar shape={shape} split={band.split} area={AREA.BAR} />
        {archetypeButton}
        <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={band.archetype.name} role={band.archetype.role} right chevron={chevron} hidden={asButtons}>{archetypeStatus(undefined)}</BandName>
        {figure(AREA.XFIG)}
        <BandLive>{live}</BandLive>
      </>
    );
  }
  return (
    <>
      {press}
      {agentButton}
      <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={band.agent.name} role={band.agent.role} chevron={chevron} hidden={asButtons} />
      {agentStatus(AREA.ASTAT)}
      {archetypeButton}
      <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={band.archetype.name} role={band.archetype.role} right chevron={chevron} hidden={asButtons} />
      {figure(AREA.XFIG)}
      {archetypeStatus(AREA.XSTAT)}
      <BandBar shape={shape} split={band.split} area={AREA.BAR} />
      <BandLive>{live}</BandLive>
    </>
  );
}
