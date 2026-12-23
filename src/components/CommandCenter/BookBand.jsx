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
// Words: the model's (hub/bandModel.js) — the view's agent name, else the hub's agent's name (Amendment J PH-107), the view's archetype
// name, each desk's strip text, the split's text (each desk's use line its `use.text` as given: PH-106).
// No "Shadow" in any word, region name or figure label (PH-29). On the phone the archetype's figure moves at its setting's rate (PH-89,
// 'live' since PH-96); both figures take the stage's pause (PH-40), which in the book layout holds them behind any sheet (PH-96). The pulse, the halo and the presets have no built source and are not drawn (PH-41, PH-3).
// Slice 4 (spec §4 slice 4; the design's Band6): each half is one button, with the design's chevron beside the name, opening its sheet
// (BookSheets.jsx) — the agent's half the agent's sheet, the archetype's half the archetype's. The button is a sibling laid over the
// half's grid cells, never a new parent of its parts, so the agent's figure (today's hero, the same element) never remounts; the
// half's drawn words are then hidden from screen readers, which hear them once, in the button's name ("… Open"). The handlers come
// from the shell through BookBandOpenContext. The split bar stays plain: no sheet, no presets (PH-39). No effect, timer, listener or
// observer (commandCenterHub.mount.guard.test.js).
// The cleanup after the flip (Amendment G PH-75, the founder's live check): on the phone, and at the stacked and tablet compositions,
// each half puts its name and role above its figure, across the half's full width, and its status under the figure. One grid holds
// both halves — names in its first row, figures in its second, statuses in its third, the bar in its fourth — so the two figures share
// a row whatever the names' lengths. The agent's figure keeps its place in the tree (PH-9): the phone's hero box draws no box of its own
// in the band (its children are the grid's), and the figure's cell is placed by its area. The desktop keeps the names beside the
// figures. No name or role is hyphenated or broken inside a word unless the word alone is wider than its half, and "short-term slot"
// is kept together (hub/bandModel.js bandKeepWhole, drawn as one inline block). Nothing measures.
// The pulse slice (Amendment H, the founder's live check of 2 Dec): on the phone, tablet and stacked compositions each half centres its
// name, role, figure and status down the middle of its own half (PH-85); the figures are 76, 116 and 172 px (PH-86; on a desktop hub under
// 1190 px the largest that leaves each name column 140 px, never under today's 144: the build prompt's ST-4), and the agent's form is drawn larger than its box, clipped to it, so it fills its box as
// the archetype's armoured form fills its own; both halves always draw their chevron (PH-91); on the desktop a long name takes a smaller
// size by its length (PH-90). The archetype's phone rate is the one setting hub/hubFlags.js BAND_ARCHETYPE_PHONE (PH-89). And the band
// draws the pulse (BandPulse.jsx, PH-87): to let its filaments run past the band's edge and down the page while the band still clips its
// own parts, the band is no longer a positioned box (the filaments' box is the hub's root), and it is its own stacking context, so the
// halos sit under everything it draws. The pulse's beat and its pause come through BookBandOpenContext with the open handlers.
// Amendment J PH-108 (Practice Field B7's slot names, "Short-term", "Medium-term", "Long-term"): KeptParts draws a server line that holds a
// slot word in its parts between its " · " separators, each part one inline block kept whole, for the hub's sheets and tabs; Whole is
// shared with them for the hub's own role words ("short-term slot").
// The Plans tab, session 1: for a pilot player (no book), BandRest hands over to PilotBand.jsx, which draws the same parts from its own
// model; behind the form switch's literal, so with it off that line folds away.

import React, { use, useState } from 'react';
import AgentForm from '../AgentForm/AgentForm';
import { formForArchetype, hasWebGL } from '../AgentForm/agentFormSpec';
import { getAgentGrowth } from '../AgentForm/agentGrowth';
import { HubAgentFormContext } from './HubAgentForm';
import { BookBandOpenContext, HubBookReadContext, HubPlansContext } from './hub/hubBookRead';
import { BAND_SHAPES, LINE_PART_SEP, bandArchetypeRate, bandBeatOf, bandHalfAreasOf, bandKeepWhole, bandNameSizeOf, bandOf, bandOpensOf, bandSizesOf, linePartsOf } from './hub/bandModel';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { BAND_ARCHETYPE_PHONE } from './hub/hubFlags';
import { C, HAIR, HAIR_2, MONO, tint } from './hub/hubStyle';
import { Icon } from './HubParts';
import BandPulse from './BandPulse';
import { SHARED_RESEARCH_FORM_MODE } from '../../config/sharedResearchFlags';
import { PilotBandRest } from './PilotBand';

/**
 * Slice 4: the band's two open handlers, `{ agent, archetype }`, or null: the scope the shell provides around its stage (it lives in
 * hub/hubBookRead.js since the round before the flip, so the hero's figure can read it too; re-exported here for the shells).
 */
export { BookBandOpenContext };

/**
 * A press on a half, shown at once: the token's scrim over the half while it is held, with no motion (the parts' press, review S3F-4).
 * A plain string beside the band, never the hub's shared style.
 */
const BAND_PRESS_CSS = '[data-hub-band-open]:active { background: rgba(var(--ft-scrim-rgb), 0.06) !important; }';


/** The band's two halves and its grid's areas (keys, never shown). */
export const HALF = { AGENT: 'agent', ARCHETYPE: 'archetype' };
export const AREA = { ATEXT: 'atext', ASTAT: 'astat', XTEXT: 'xtext', XFIG: 'xfig', XSTAT: 'xstat', BAR: 'bar' };

/** PH-75: the band's grid off the desktop — each half a column of its name, figure and status, over the bar. */
const ABOVE_AREAS = '"atext xtext" "afig xfig" "astat xstat" "bar bar"';
const HALVES = 'minmax(0, 1fr) minmax(0, 1fr)';

/** Read by screen readers, drawn nowhere. */
const OFF_SCREEN = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

/** The band's light: a teal wash behind the agent's half, a gold one behind the archetype's (Band6). */
function bandBackground() {
  return `radial-gradient(ellipse at 10% 36%, ${tint('teal', 0.07)}, transparent 46%), radial-gradient(ellipse at 90% 36%, ${tint('gold', 0.06)}, transparent 46%), ${C.surface}`;
}

/**
 * The band's section, in place of the stage's: on the phone it is the band's grid; on the wide compositions its row is. The pulse slice
 * (PH-87): no `position` — the pulse's filaments are placed against the hub's root, so they run past the band's edge unclipped while
 * the band still clips everything it lays out — and `isolation: isolate`, so the halos, under it, never cover a word. It clips with
 * `overflow: clip`, not `hidden`: on the desktop the archetype's halo reaches a few px past the band's padding (measured in Edge), which
 * would give a hidden box a scrollable area a focus could shift; a clipped box has none.
 */
export function bandSectionStyle(shape, phone) {
  const s = bandSizesOf(shape);
  const frame = { isolation: 'isolate', borderRadius: 20, overflow: 'clip', border: `1px solid ${HAIR}`, background: bandBackground(), minWidth: 0 };
  if (phone) {
    return { ...frame, padding: '10px 10px 0', display: 'grid', gridTemplateColumns: HALVES, gridTemplateAreas: ABOVE_AREAS, columnGap: s.halves };
  }
  return { ...frame, padding: shape === BAND_SHAPES.DESK ? '18px 22px' : '10px 10px 0' };
}

/**
 * The phone stage's box (the hero's box). In the band it draws no box of its own (PH-75): its two children — the agent's figure's cell
 * and its name block — are the band's grid items, each placed by its area, so the figure keeps its place in the tree.
 */
export function bandBoxStyle() {
  return { display: 'contents' };
}

/**
 * The wide stage's row, as the band's grid: the desktop puts the bar between the halves, the names beside the figures; the narrower
 * compositions (tablet, stacked) take PH-75's grid, as the phone does: names, then figures, then statuses, then the bar.
 */
export function bandRowStyle(shape, width = null) {
  const s = bandSizesOf(shape, width);
  if (shape === BAND_SHAPES.DESK) {
    return { display: 'grid', gridTemplateColumns: `${s.figure}px minmax(0, 1fr) 400px minmax(0, 1fr) ${s.figure}px`, gridTemplateAreas: '"afig atext bar xtext xfig"', columnGap: s.gap, alignItems: 'start' };
  }
  return { display: 'grid', gridTemplateColumns: HALVES, gridTemplateAreas: ABOVE_AREAS, columnGap: s.halves };
}

/**
 * The agent's figure cell (the wide stage's, and since PH-75 the phone's): the figure's own box, at the middle of its half off the
 * desktop (PH-85) and in its own column on the desktop. The agent's form is drawn larger than this box (PH-86, hub/bandModel.js
 * bandAgentDrawSize), centred on it and clipped to it (BandSheet below). A positioned box, for the pulse's halo behind it.
 */
export function bandFigureCellStyle(shape, width = null) {
  const figure = bandSizesOf(shape, width).figure;
  return { gridArea: 'afig', justifySelf: 'center', position: 'relative', width: figure, height: figure, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0 };
}

/**
 * PH-86: the band's own sheet — the agent's form, drawn larger than its box, kept to the box it sits centred on (`figure` px), so the
 * drawing grows and the box does not; nothing past the box covers a name. Drawn that large, the form crosses the engine's 160 px bloom
 * threshold, and a glow cut at the box's edge drew a hard square (seen in headless Edge): so the form fades out from 42 % of the box to
 * nothing at its edge (a mask), and the clip only bounds what the fade already hides. A plain string beside the band, never the hub's
 * shared style.
 */
export function bandSheetCss(figure) {
  const fade = `radial-gradient(circle at center, ${tint('scrim', 1)} ${Math.round(figure * 0.42)}px, ${tint('scrim', 0)} ${figure / 2}px)`;
  return `[data-hub-stage] [data-hub-agent-form] { clip-path: inset(calc(50% - ${figure / 2}px)); -webkit-mask-image: ${fade}; mask-image: ${fade}; }`;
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
 * The words of a name or role as the band draws them (PH-75): each run bandKeepWhole marks is one inline block, moved whole to the next
 * line when it does not fit the rest of this one, and wrapped inside (between its words first) only when it alone is wider than the
 * half — never held on one line, so a long hyphenated agent name cannot run out of its half (the cleanup's review, B1). The rest wraps
 * only between words.
 */
export function Whole({ text, before = null, after = null }) {
  const parts = bandKeepWhole(text);
  const last = parts.length - 1;
  // A mark drawn before the first word or after the last (the half's chevron) rides inside a kept run that starts or ends the text: a
  // wrapped block fills its line, so a mark outside it would fall onto a line of its own (the refuter's R4).
  const lead = parts[0]?.keep ? null : before;
  const trail = parts[last]?.keep ? null : after;
  // The parts of one fixed string, in order: their index is a stable key.
  return (
    <>
      {lead}
      {parts.map((part, i) => (part.keep
        // Capped at its line's width: sized to its widest word it could run past a narrow column; capped, that word breaks inside it.
        ? <span key={i} data-hub-band-keep="" style={{ display: 'inline-block', maxWidth: '100%' }}>{i === 0 ? before : null}{part.text}{i === last ? after : null}</span>
        : <React.Fragment key={i}>{part.text}</React.Fragment>))}
      {trail}
    </>
  );
}

/**
 * Amendment J PH-108: a server line that holds a slot word ("Finished · Short-term · 10 sessions", a desk's lane "Medium-term · Long-term"),
 * drawn in its parts between its " · " separators (hub/bandModel.js linePartsOf). Each part is one inline block, capped at its line's
 * width, so it moves whole to the next line rather than break inside itself; inside it a hyphenated word keeps the word after it (Whole),
 * so a part wider than its line breaks between words, never in a slot word. The parts and separators drawn are the line exactly.
 */
export function KeptParts({ text }) {
  // The parts of one line, in order: their index is a stable key.
  return linePartsOf(text).map((part, i) => (
    <React.Fragment key={i}>
      {i ? LINE_PART_SEP : null}
      <KeptPart text={part} />
    </React.Fragment>
  ));
}

/** One part kept whole: an inline block capped at its line, its hyphenated words kept with the word after them. */
export function KeptPart({ text }) {
  return <span data-hub-keep="" style={{ display: 'inline-block', maxWidth: '100%' }}><Whole text={text} /></span>;
}

/** PH-75: a name or role line is never hyphenated, and a word breaks only when it alone is wider than its half (the last resort). */
const WHOLE_WORDS = { hyphens: 'none', overflowWrap: 'break-word' };

/**
 * One half's name block: the design's two lines on shared baselines. The first line is the whole name; the second the role, behind a
 * zero-width strut set in the name's size so the two halves' second baselines meet (Amendment G PH-75: the role is drawn at every shape;
 * the old split of a two-word name over both lines is gone). A name too long for its half wraps between its words, never cut. Off the
 * desktop the block sits above its figure: no top padding, a gap under it.
 */
export function BandName({ shape, who, name, role, right = false, area, hidden = false, children }) {
  const s = bandSizesOf(shape);
  // PH-90: on the desktop a long name takes a smaller size, chosen by its length alone; its line heights stay the shape's.
  const nameStyle = { fontSize: bandNameSizeOf(shape, name), fontWeight: 700, letterSpacing: '-0.015em', color: C.ink, ...WHOLE_WORDS };
  // Slice 4: the design's chevron beside the first line (a down chevron: the half opens a sheet). Amendment H PH-91: both halves draw it,
  // for every name, at every width.
  const mark = (
    <span aria-hidden="true" data-hub-band-chevron={who} style={{ display: 'inline-flex', verticalAlign: 'middle', color: C.ink3, margin: right ? '0 4px 0 0' : '0 0 0 4px' }}>
      <Icon name="chevD" size={shape === BAND_SHAPES.DESK ? 15 : 12} />
    </span>
  );
  // PH-85: off the desktop each half's words sit down the middle of the half; the desktop keeps them beside the figures, as built.
  const centred = shape !== BAND_SHAPES.DESK;
  const align = centred ? 'center' : right ? 'flex-end' : 'flex-start';
  return (
    <div data-hub-band-name={who} aria-hidden={hidden ? 'true' : undefined} style={{ gridArea: area, minWidth: 0, paddingTop: s.textTop, paddingBottom: s.textGap, display: 'flex', flexDirection: 'column', alignItems: align, textAlign: centred ? 'center' : right ? 'right' : 'left' }}>
      <div style={{ ...nameStyle, lineHeight: `${s.line1}px`, minHeight: s.line1, maxWidth: '100%' }}><Whole text={name} before={right ? mark : null} after={right ? null : mark} /></div>
      <div style={{ fontSize: s.role, color: C.ink2, lineHeight: `${s.line2}px`, textWrap: 'balance', maxWidth: '100%', ...WHOLE_WORDS }}>
        <span aria-hidden="true" style={{ fontSize: s.name, fontWeight: 700 }}>{String.fromCharCode(0x200b)}</span>
        <Whole text={role} />
      </div>
      {children}
    </div>
  );
}

/** One desk's status line: a dot in its colour and its own strip text. With no line for it today, an empty line of the same height. */
export function BandStatus({ shape, who, text, tone, right = false, area, hidden = false }) {
  const s = bandSizesOf(shape);
  const desk = shape === BAND_SHAPES.DESK;
  if (!desk) {
    // PH-85: off the desktop the line sits down the middle of the half. Drawn as one centred run of text with the dot inline — before
    // the first word on the agent's half, after the last on the archetype's — so a line that wraps keeps its dot beside its words (as a
    // flex row it would leave the dot at the half's edge: the review's B5, seen at 320).
    const dot = text ? <span aria-hidden="true" data-hub-band-dot="" style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', verticalAlign: 'middle', margin: right ? '0 0 0 6px' : '0 6px 0 0', background: tone }} /> : null;
    return (
      <div
        data-hub-band-status={who}
        aria-hidden={hidden ? 'true' : undefined}
        style={{
          gridArea: area, display: 'block', minWidth: 0, fontSize: s.status, color: C.ink2, lineHeight: 1.35, minHeight: s.statusMin, marginTop: 6,
          textAlign: 'center', textWrap: 'pretty', overflowWrap: 'anywhere',
        }}
      >
        {right ? null : dot}
        {text ? <span>{text}</span> : null}
        {right ? dot : null}
      </div>
    );
  }
  return (
    <div
      data-hub-band-status={who}
      aria-hidden={hidden ? 'true' : undefined}
      style={{
        gridArea: area, display: 'flex', flexDirection: right ? 'row-reverse' : 'row', justifyContent: 'flex-start', alignItems: 'flex-start', gap: 6, minWidth: 0,
        fontSize: s.status, color: C.ink2, lineHeight: 1.35, minHeight: s.statusMin, marginTop: 8, textAlign: right ? 'right' : 'left',
      }}
    >
      {text ? <span aria-hidden="true" data-hub-band-dot="" style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: 6, background: tone }} /> : null}
      {text ? <span style={{ minWidth: 0, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{text}</span> : null}
    </div>
  );
}

/**
 * The archetype's figure: the archetype the book runs under, in its armor (the wide armory's centre figure's parts). On the phone it
 * moves at the rate hub/hubFlags.js BAND_ARCHETYPE_PHONE sets ('live' since Amendment I PH-96; PH-15, PH-89), live elsewhere; paused with
 * the agent's, behind any sheet and the deploy's ceremony (PH-40, PH-96). With no archetype the form knows, its box stays empty: no figure has a
 * source then (PH-41). Its accessible name says which archetype and whether it moves, as the hero's does (spec V1.2 §10). While the half
 * is a button (`hidden`), the figure is hidden from screen readers: the button already says the name, the role and the status, so the name
 * is heard once (the round before the flip; the slice 4 report's R-7).
 */
export function BandArchetypeFigure({ size, codeId, name, rate, paused, reducedMotion, area, hidden = false }) {
  const [reported, setReported] = useState(null);
  const formStatus = reported && reported.key === codeId ? reported.status : (hasWebGL() ? 'loading' : 'unavailable');
  const still = reducedMotion || rate === 'still' || formStatus !== 'live';
  // At the middle of its half (PH-85: off the desktop its cell is the half's full width; on the desktop the cell is the figure's own). A
  // positioned box, for the pulse's halo behind it.
  const box = { gridArea: area, justifySelf: 'center', position: 'relative', width: size, height: size, flexShrink: 0 };
  if (!codeId || formForArchetype(codeId) === 'none') return <div aria-hidden="true" data-hub-band-figure="archetype" style={box} />;
  const { coreStage, armorStage } = getAgentGrowth(null);
  return (
    <div data-hub-band-figure="archetype" data-hub-band-figure-state={still ? 'still' : 'ambient'} aria-hidden={hidden ? 'true' : undefined} style={box}>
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
 * them: its `use.text` word for word ("35% in use", "All in use"), the hub adding nothing (Amendment J PH-106); with no text the line is
 * empty. Not a control. With no split, nothing; with no use, the shares alone.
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
      {part.use ? <span data-hub-band-use={key} style={{ display: 'block', color: C.ink3 }}>{part.use.text}</span> : null}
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
export function BandHalfButton({ who, area, label, onOpen }) {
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

/** The phone: the agent's name and role, in the hero's box, placed by the grid above the agent's figure (PH-75). */
export function BandAgentText({ shape }) {
  const band = useBandModel();
  return <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={band.agent.name} role={band.agent.role} hidden={bandOpensOf(use(BookBandOpenContext))} />;
}

/**
 * Everything the band draws beside the agent's figure (and, on the wide compositions, its name): the agent's status, the archetype's
 * half and the split bar, as grid items of the stage's section (the phone) or row (the wide compositions). `phone` is the phone's stage.
 */
export function BandRest({ shape, phone = false, paused = false, reducedMotion = false, live = null }) {
  if (SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot) return <PilotBandRest shape={shape} phone={phone} paused={paused} reducedMotion={reducedMotion} live={live} press={BAND_PRESS_CSS} />;
  const band = useBandModel();
  // Slice 4: the halves' buttons, when the shell hands their handlers; each half's drawn words are then read once, in its button's name.
  // The pulse slice: the same scope carries the hub's width (the desktop's figure step, ST-4), the render's market read (the beat) and
  // whether a sheet is open (the pulse's pause).
  const open = use(BookBandOpenContext);
  const s = bandSizesOf(shape, open?.width ?? null);
  const asButtons = bandOpensOf(open);
  const areas = bandHalfAreasOf(shape, phone);
  const agentButton = asButtons ? <BandHalfButton who={HALF.AGENT} area={areas.agent} label={BOOK.band.openHalf(band.agent.name, band.agent.role, band.agent.status)} onOpen={open.agent} /> : null;
  const archetypeButton = asButtons ? <BandHalfButton who={HALF.ARCHETYPE} area={areas.archetype} label={BOOK.band.openHalf(band.archetype.name, band.archetype.role, band.archetype.status)} onOpen={open.archetype} /> : null;
  const press = asButtons ? <style data-hub-band-press="">{BAND_PRESS_CSS}</style> : null;
  // PH-86's clip, and PH-87's pulse: the plain beat while the market is open, the fainter one otherwise; held while the figures are
  // paused (the deploy's ceremony, any sheet: PH-96) or any sheet is open; nothing under reduced motion.
  const sheet = <style data-hub-band-sheet="">{bandSheetCss(s.figure)}</style>;
  const pulse = <BandPulse wide={shape === BAND_SHAPES.DESK} beat={bandBeatOf(open?.market ?? null)} paused={paused || open?.sheetOpen === true} reducedMotion={reducedMotion} />;
  const figure = (area) => (
    <BandArchetypeFigure area={area} size={s.figure} codeId={band.archetype.codeId} name={band.archetype.name} rate={bandArchetypeRate(phone, BAND_ARCHETYPE_PHONE)} paused={paused} reducedMotion={reducedMotion} hidden={asButtons} />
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
        {/* PH-75: the name, then the figure, in the order they are drawn (the archetype's figure is the band's own: moving it moves nothing
            that was on screen before the book). */}
        <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={band.archetype.name} role={band.archetype.role} right hidden={asButtons} />
        {figure(AREA.XFIG)}
        {archetypeStatus(AREA.XSTAT)}
        <BandBar shape={shape} split={band.split} area={AREA.BAR} />
        {sheet}
        {pulse}
        <BandLive>{live}</BandLive>
      </>
    );
  }
  if (shape === BAND_SHAPES.DESK) {
    return (
      <>
        {press}
        {agentButton}
        <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={band.agent.name} role={band.agent.role} hidden={asButtons}>{agentStatus(undefined)}</BandName>
        <BandBar shape={shape} split={band.split} area={AREA.BAR} />
        {archetypeButton}
        <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={band.archetype.name} role={band.archetype.role} right hidden={asButtons}>{archetypeStatus(undefined)}</BandName>
        {figure(AREA.XFIG)}
        {sheet}
        {pulse}
        <BandLive>{live}</BandLive>
      </>
    );
  }
  return (
    <>
      {press}
      {agentButton}
      <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={band.agent.name} role={band.agent.role} hidden={asButtons} />
      {agentStatus(AREA.ASTAT)}
      {archetypeButton}
      <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={band.archetype.name} role={band.archetype.role} right hidden={asButtons} />
      {figure(AREA.XFIG)}
      {archetypeStatus(AREA.XSTAT)}
      <BandBar shape={shape} split={band.split} area={AREA.BAR} />
      {sheet}
      {pulse}
      <BandLive>{live}</BandLive>
    </>
  );
}
