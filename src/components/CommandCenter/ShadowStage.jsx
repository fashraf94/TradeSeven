// src/components/CommandCenter/ShadowStage.jsx
//
// Command Center hub, slice S1 — the stage: the larger Shadow, its name line,
// its status line and, on the desktop, tablet and stacked compositions, the
// three area controls with the dotted connector to the selected one (the
// design's Stage and PhoneStage, ff-stage.jsx; spec §1 keeps the enlarged
// Shadow and its readable adjacent text).
//
// Shadow is ShadowCanvas since slice S7 (the moving form, which draws the
// ShadowStill when motion is reduced, when it has no canvas or when the phone
// constant says so), a fixed box (ruling R-S1-1). The connector anchors to
// that box and to the selected control's ring, never to a filament: it runs
// from the middle of the box's right edge to the ring's left edge. One
// ResizeObserver on the stage re-measures it; with no layout (a zero-size box)
// it draws nothing.
//
// The status line is the hub's one live region. It announces phase words only
// — never a percentage (spec §5.5, §10). Since slice S7 its words are
// hub/shadowStatus.js's (ruling R-S7-7), chosen by the hub and handed in.
//
// Slice S2b: a hub hold's own phases too, "Holding to deploy" and "Locked in"
// (the keyboard's Locked in, then Submitting). While a hold charges, its
// percentage shows beside the line, aria-hidden and outside the live region,
// read from the deploy provider's owner-tagged progress store — the one
// reader of each frame besides the control itself.
//
// Agent form build S1: with AGENT_FORM_HUB_ENABLED on, both stages draw
// HubAgentForm (the armored agent) where ShadowCanvas was, in the same box.
// Each site is one literal ternary on the flag, so flag-off folds to today's
// ShadowCanvas element and the hub chunk is byte-identical to main's.
//
// Agent form build A1: with AGENT_FORM_ARMORY_ENABLED on, PhoneStage is
// PhoneArmoryStage (below), where the phone armory opens in the hero's box
// (founder ruling FD-8). One literal ternary at PhoneStage's return.

import React, { use, useContext, useLayoutEffect, useRef, useState } from 'react';
import { cssVar, readToken } from '../../theme/cssTokens';
import { useHoldProgress } from '../../contexts/DeployAttemptContext';
import { HUB_COPY as COPY } from './hub/hubCopy';
import { AREA_TOKEN, C, HAIR, MONO, tint } from './hub/hubStyle';
import { AGENT_FORM_HUB_ENABLED } from '../../config/agentFormFlags';
import AreaControls from './AreaControls';
import HubAgentForm, { HubAgentFormContext } from './HubAgentForm';
import ShadowCanvas from './ShadowCanvas';
import { AGENT_FORM_ARMORY_ENABLED } from '../../config/agentFormFlags';
import { ArmoryStageContext, PHONE_ARMORY, PHONE_ARMORY_GRID, PHONE_HERO, PhoneArmoryDetails, PhoneArmoryRing, armoryHeroRead, phoneArmoryGridHeight, phoneArmoryLayout } from './Armory';
// The portfolio hub's slice 3 (spec 20261126 §4): the switch (a literal, off on merge, so the read below folds away) and the book
// scope's decision.
import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from '../../config/commandCenterPortfolioFlags';
import { BookBandOpenContext, HubBookReadContext, HubPlansContext } from './hub/hubBookRead';
import { HUB_LAYOUTS } from './hub/hubLayout';
// Slice 2 (Amendment C PH-35 to PH-41): the two-agent band, drawn from inside this file's two stages in the book layout (BookBand.jsx).
import { BandAgentText, BandRest, bandBoxStyle, bandFigureCellStyle, bandRowStyle, bandSectionStyle } from './BookBand';
import { bandAgentDrawSize, bandArchetypeOf, bandPhoneShape, bandRegionLabel, bandShapeOf } from './hub/bandModel';
import { SHARED_RESEARCH_FORM_MODE } from '../../config/sharedResearchFlags';
import { PerGameLoadoutContext } from './hub/perGameLoadoutContext';
import { pilotBandOf, pilotGridStyle, pilotRegionLabel } from './hub/pilotBand';
import { PilotBandRest } from './PilotBand';
// The pulse slice (Amendment H PH-86, ST-4): the band's figure box, the agent's form drawn larger than it (by the book's archetype), and
// the desktop's figure step by the hub's width (carried by the band's open scope, inside the switch's arms).

/** The charge in flight, as a percentage: visible, aria-hidden, never in the live region (spec §5.5). */
function HoldPercent({ progress, small }) {
  const current = useHoldProgress(progress);
  if (!current || typeof current.progress !== 'number') return null;
  return (
    <span aria-hidden="true" data-hub-hold-percent="" style={{ fontFamily: MONO, fontSize: small ? 10 : 10.5, color: C.ink2, marginLeft: 6 }}>
      {COPY.shadow.holdPercent(Math.round(current.progress * 100))}
    </span>
  );
}

export function StatusLine({ processing, words, small = false, wrap = false, maxWidth, holdPhase = null, progress = null }) {
  return (
    <>
      <div
        role="status"
        aria-live="polite"
        data-hub-status=""
        style={{ display: 'flex', alignItems: wrap ? 'flex-start' : 'center', gap: 7, maxWidth, minWidth: 0 }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: wrap ? 4 : 0,
            background: processing ? C.teal : C.ink3, boxShadow: processing ? `0 0 8px ${C.teal}` : 'none',
          }}
        />
        <span
          style={{
            fontFamily: MONO, fontSize: small ? 10 : 10.5, letterSpacing: '0.08em', textTransform: 'uppercase',
            color: processing ? C.teal : C.ink2, lineHeight: 1.35, whiteSpace: wrap ? 'normal' : 'nowrap', minWidth: 0,
          }}
        >
          {words}
        </span>
      </div>
      {holdPhase === 'charging' && progress && <HoldPercent progress={progress} small={small} />}
    </>
  );
}

function NameLine({ stacked = false }) {
  if (stacked) {
    return (
      <div>
        <div style={{ fontSize: 23, fontWeight: 700, color: C.ink, letterSpacing: '-0.015em', lineHeight: 1.05 }}>{COPY.shadow.name}</div>
        <div style={{ fontSize: 14.5, color: C.ink2, marginTop: 5, lineHeight: 1.3, textWrap: 'pretty' }}>{COPY.shadow.role}</div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 6, position: 'relative', zIndex: 1, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink }}>{COPY.shadow.name}</span>
      <span style={{ fontSize: 14.5, color: C.ink2 }}>{COPY.shadow.role}</span>
    </div>
  );
}

/**
 * The connector's path, from the box's right edge (its middle) to the ring's
 * left edge, in the overlay's px. `origin` is where the overlay SVG starts:
 * the stage's padding box (it is `inset: 0` inside the stage's 1 px border),
 * not its border box (S1 review L4-6).
 */
export function connectorPath(origin, boxRect, glyphRect) {
  if (!origin || !boxRect || !glyphRect || !boxRect.width || !glyphRect.width) return null;
  const sx = boxRect.right - origin.left;
  const sy = boxRect.top - origin.top + boxRect.height / 2;
  const ex = glyphRect.left - origin.left - 2;
  const ey = glyphRect.top - origin.top + glyphRect.height / 2;
  if (!(ex > sx)) return null;
  const mx = (sx + ex) / 2;
  const f = (v) => v.toFixed(1);
  return { d: `M${f(sx)} ${f(sy)} C${f(mx)} ${f(sy)}, ${f(mx)} ${f(ey)}, ${f(ex)} ${f(ey)}`, sx, sy };
}

/** Desktop, tablet and stacked: Shadow, the status line, and the three area controls. */
export function ShadowStage({ composition, size, tier, status, processing, words, selectedArea, onSelectArea, summaries, idBase, reducedMotion, areaEvent = 0, createdAttemptId = null, paused = false, holdPhase = null, progress = null }) {
  const compact = composition !== 'desktop';
  const stageRef = useRef(null);
  const boxRef = useRef(null);
  const glyphRefs = useRef([]);
  const [path, setPath] = useState(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const measure = () => {
      const glyph = glyphRefs.current[selectedArea];
      const rect = stage.getBoundingClientRect();
      const origin = { left: rect.left + stage.clientLeft, top: rect.top + stage.clientTop };
      const next = connectorPath(origin, boxRef.current?.getBoundingClientRect(), glyph?.getBoundingClientRect());
      setPath((prev) => (prev?.d === next?.d ? prev : next));
    };
    measure();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [selectedArea, composition, size]);

  const lineColor = readToken(AREA_TOKEN[selectedArea] || 'teal');
  // The portfolio hub's slice 2 (Amendment C PH-35): in the book layout this stage is the two-agent band (BookBand.jsx). Each change is
  // a literal ternary on the switch, so with it off each folds to today's; the hero's figure stays this element, so it never remounts.
  return (
    <section
      ref={stageRef}
      aria-label={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotRegionLabel(pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext))) : bandRegionLabel(use(HubBookReadContext), use(HubAgentFormContext)) : COPY.shadow.stageLabel}
      data-hub-stage={composition}
      style={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandSectionStyle(bandShapeOf(composition), false) : {
        position: 'relative', borderRadius: 20, overflow: 'hidden',
        background: `radial-gradient(ellipse at 24% 55%, ${tint('teal', 0.07)}, transparent 55%), ${C.surface}`,
        border: `1px solid ${HAIR}`, padding: compact ? '18px 20px' : '20px 26px 22px',
      }}
    >
      {COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? null : <NameLine />}
      {path && (
        <svg aria-hidden="true" data-hub-connector="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}>
          <path d={path.d} fill="none" stroke={lineColor} strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="3 4" />
          <circle cx={path.sx} cy={path.sy} r="2.6" fill={lineColor} />
        </svg>
      )}
      <div style={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotGridStyle(bandRowStyle(bandShapeOf(composition), use(BookBandOpenContext)?.width ?? null), bandShapeOf(composition), use(BookBandOpenContext)?.width ?? null, pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext))) : bandRowStyle(bandShapeOf(composition), use(BookBandOpenContext)?.width ?? null) : { display: 'flex', alignItems: 'center', gap: compact ? 26 : 44, position: 'relative' }}>
        <div style={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandFigureCellStyle(bandShapeOf(composition), use(BookBandOpenContext)?.width ?? null) : { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {AGENT_FORM_HUB_ENABLED ? (
            <HubAgentForm size={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandAgentDrawSize(bandShapeOf(composition), use(BookBandOpenContext)?.width ?? null, SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext)).archetype?.codeId ?? null : bandArchetypeOf(use(HubBookReadContext)?.read?.book ?? null).codeId) : size} status={status} selectedArea={selectedArea} reducedMotion={reducedMotion} paused={paused} boxRef={boxRef} areaEvent={areaEvent} createdAttemptId={createdAttemptId} />
          ) : (
            <ShadowCanvas size={size} tier={tier} status={status} selectedArea={selectedArea} reducedMotion={reducedMotion} areaEvent={areaEvent} createdAttemptId={createdAttemptId} paused={paused} boxRef={boxRef} />
          )}
          {COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? null : <StatusLine processing={processing} words={words} maxWidth={size + 20} holdPhase={holdPhase} progress={progress} />}
        </div>
        {/* The portfolio hub's slice 3 (spec 20261126 §4): in the book layout the four tabs take the three-area list's place, under the
            stage (BookLayout.jsx), so the stage draws none, and with no control there is no connector. Slice 2: the band's own parts. */}
        {COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? (
          SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? <PilotBandRest shape={bandShapeOf(composition)} paused={paused} reducedMotion={reducedMotion} live={<StatusLine processing={processing} words={words} />} />
            : <BandRest shape={bandShapeOf(composition)} paused={paused} reducedMotion={reducedMotion} live={<StatusLine processing={processing} words={words} />} />
        ) : (
        <AreaControls
          idBase={idBase}
          selected={selectedArea}
          onSelect={onSelectArea}
          summaries={summaries}
          compact={compact}
          glyphRefs={glyphRefs}
        />
        )}
      </div>
    </section>
  );
}

/**
 * The phone: Shadow at 200 px (196 under 375 px wide) beside its name and
 * status, and a read-only summary of the three areas beneath. Section
 * navigation is the tab row below the stage.
 */
export function PhoneStage({ size, tier, status, processing, words, selectedArea, summaries, reducedMotion, createdAttemptId = null, paused = false, stillOnly = false, holdPhase = null, progress = null }) {
  return AGENT_FORM_ARMORY_ENABLED ? (
    <PhoneArmoryStage size={size} status={status} processing={processing} words={words} selectedArea={selectedArea} summaries={summaries} reducedMotion={reducedMotion} createdAttemptId={createdAttemptId} paused={paused} holdPhase={holdPhase} progress={progress} />
  ) : (
    <section
      aria-label={COPY.shadow.stageLabel}
      data-hub-stage="phone"
      style={{
        position: 'relative', borderRadius: 20, overflow: 'hidden',
        background: `radial-gradient(ellipse at 30% 42%, ${tint('teal', 0.09)}, transparent 55%), ${C.surface}`,
        border: `1px solid ${HAIR}`, padding: '10px 14px 14px 6px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {AGENT_FORM_HUB_ENABLED ? (
          <HubAgentForm size={size} status={status} selectedArea={selectedArea} reducedMotion={reducedMotion} paused={paused} phone createdAttemptId={createdAttemptId} />
        ) : (
          <ShadowCanvas size={size} tier={tier} status={status} selectedArea={selectedArea} reducedMotion={reducedMotion} createdAttemptId={createdAttemptId} paused={paused} stillOnly={stillOnly} />
        )}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <NameLine stacked />
          <StatusLine processing={processing} words={words} small wrap holdPhase={holdPhase} progress={progress} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4, paddingLeft: 8 }}>
        {COPY.areas.shortNames.map((name, area) => {
          const on = selectedArea === area;
          return (
            <div key={name} data-hub-summary={area} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13.5, lineHeight: 1.35, color: on ? C.ink : C.ink2, minWidth: 0 }}>
              <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: 6, background: on ? cssVar(AREA_TOKEN[area]) : C.ink3 }} />
              <span style={{ minWidth: 0, textWrap: 'pretty' }}>
                <span style={{ fontWeight: 600 }}>{name}</span>
                {COPY.areas.summaryTail(summaries[area])}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * The phone's three area lines, as PhoneStage draws them (the armory stage's closed layout is PhoneStage's own). Under a
 * stacked hero (ruling D-A) the stage's left padding is the 14 px of its right, so the lines keep their left edge.
 */
function PhoneSummaries({ selectedArea, summaries, stacked = false }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4, paddingLeft: stacked ? 0 : 8 }}>
      {COPY.areas.shortNames.map((name, area) => {
        const on = selectedArea === area;
        return (
          <div key={name} data-hub-summary={area} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13.5, lineHeight: 1.35, color: on ? C.ink : C.ink2, minWidth: 0 }}>
            <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: 6, background: on ? cssVar(AREA_TOKEN[area]) : C.ink3 }} />
            <span style={{ minWidth: 0, textWrap: 'pretty' }}>
              <span style={{ fontWeight: 600 }}>{name}</span>
              {COPY.areas.summaryTail(summaries[area])}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Agent form build A1 (founder ruling FD-8): PhoneStage with the armory on. Closed, it is PhoneStage's layout. Open
 * (Armory.jsx PhoneArmoryScope), the armory takes the hero's box: the name and status column and the area lines fold
 * away, the hero shrinks to PHONE_ARMORY.centre in the middle of the ring and wears the previewed set, the six sets sit
 * around it, and the set's words and Equip sit under the ring. The hero is the SAME element in both layouts — one path
 * through the tree, a wrapper that is `display: contents` while closed — so it never remounts: no flash or black square
 * on open or close. Founder ruling N1: closed, the hero is bare Shadow (the hub's read already is); open, it wears the
 * previewed set, so closing takes the armor off once, on the engine's unequip, as the box collapses. Escape closes.
 * Founder ruling D-A (Nov 6, 2026): closed, the bare hero is bigger than PhoneStage's (Armory.jsx phoneHero, from the
 * hub's width), and its name and status sit beside it while their column fits, else centred under it.
 */
function PhoneArmoryStage({ size, status, processing, words, selectedArea, summaries, reducedMotion, createdAttemptId, paused, holdPhase, progress }) {
  const scope = useContext(ArmoryStageContext);
  const read = useContext(HubAgentFormContext);
  const open = Boolean(scope && scope.open);
  const heroRead = scope ? armoryHeroRead(read, scope.shown) : read;
  const hero = scope ? scope.hero : { size, stacked: false };
  const stacked = !open && hero.stacked;
  const { centre, extent, padding } = PHONE_ARMORY;
  // A1 carry AR-6 (build A2): under 315 px of hub width the open armory is the hero over a 3 x 2 grid of the sets, not the ring.
  const grid = open && phoneArmoryLayout(scope.width) === 'grid';
  const onKeyDown = (event) => {
    if (!open || event.key !== 'Escape') return;
    event.stopPropagation();
    scope.close();
  };
  // The portfolio hub's slice 2 (Amendment C PH-35, PH-40): in the book layout this stage is the two-agent band (BookBand.jsx), whose
  // agent figure is this hero, the same element; the armory never opens here then (it has its own sheet, BookLayout.jsx), and the stage's
  // pause reaches both figures. Each change is a literal ternary on the switch, so with it off each folds to today's.
  return (
    <section
      aria-label={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotRegionLabel(pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext))) : bandRegionLabel(use(HubBookReadContext), read) : COPY.shadow.stageLabel}
      data-hub-stage="phone"
      data-hub-armory={open ? 'open' : undefined}
      onKeyDown={onKeyDown}
      style={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotGridStyle(bandSectionStyle(bandPhoneShape(scope ? scope.width : null), true), bandPhoneShape(scope ? scope.width : null), null, pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext))) : bandSectionStyle(bandPhoneShape(scope ? scope.width : null), true) : {
        position: 'relative', borderRadius: 20, overflow: 'hidden',
        background: `radial-gradient(ellipse at 30% 42%, ${tint('teal', 0.09)}, transparent 55%), ${C.surface}`,
        border: `1px solid ${HAIR}`, padding: open ? padding : stacked ? '10px 14px 14px' : '10px 14px 14px 6px',
      }}
    >
      <div
        data-armory-box={open ? '' : undefined}
        data-hub-hero-layout={open ? undefined : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? 'band' : stacked ? 'stacked' : 'beside'}
        style={open ? (grid ? { position: 'relative', width: '100%', height: phoneArmoryGridHeight(), margin: '0 auto' } : { position: 'relative', width: extent, height: extent, margin: '0 auto' }) : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandBoxStyle() : stacked ? { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 } : { display: 'flex', alignItems: 'center', gap: 6 }}
      >
        {/* The cleanup after the flip (Amendment G PH-75): in the book layout this wrapper is the agent's figure's cell in the band's grid,
            placed under its name by its area; the figure inside it stays the same element (PH-9). */}
        <div aria-hidden={open ? 'true' : undefined} data-armory-hero={open ? '' : undefined} style={open ? (grid ? { position: 'absolute', left: '50%', marginLeft: -centre / 2, top: PHONE_ARMORY_GRID.top } : { position: 'absolute', left: (extent - centre) / 2, top: (extent - centre) / 2 }) : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandFigureCellStyle(bandPhoneShape(scope ? scope.width : null)) : { display: 'contents' }}>
          <HubAgentFormContext.Provider value={heroRead}>
            <HubAgentForm size={open ? centre : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? bandAgentDrawSize(bandPhoneShape(scope ? scope.width : null), null, SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? pilotBandOf(use(HubAgentFormContext), use(PerGameLoadoutContext), use(HubPlansContext)).archetype?.codeId ?? null : bandArchetypeOf(use(HubBookReadContext)?.read?.book ?? null).codeId) : hero.size} status={status} selectedArea={selectedArea} reducedMotion={reducedMotion} paused={paused} phone createdAttemptId={createdAttemptId} />
          </HubAgentFormContext.Provider>
        </div>
        {open ? <PhoneArmoryRing scope={scope} /> : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? (
          <BandAgentText shape={bandPhoneShape(scope ? scope.width : null)} />
        ) : stacked ? (
          <div data-hub-hero-text="" style={{ width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', marginTop: -Math.round(hero.size * PHONE_HERO.tuck) }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 2 }}>
              <span style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink, lineHeight: 1.05 }}>{COPY.shadow.name}</span>
              <span style={{ fontSize: 14.5, color: C.ink2, lineHeight: 1.3 }}>{COPY.shadow.role}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', maxWidth: '100%' }}>
              <StatusLine processing={processing} words={words} small wrap holdPhase={holdPhase} progress={progress} />
            </div>
          </div>
        ) : (
          <div data-hub-hero-text="" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <NameLine stacked />
            <StatusLine processing={processing} words={words} small wrap holdPhase={holdPhase} progress={progress} />
          </div>
        )}
      </div>
      {open ? <PhoneArmoryDetails scope={scope} /> : COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? (
        SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? <PilotBandRest phone shape={bandPhoneShape(scope ? scope.width : null)} paused={paused} reducedMotion={reducedMotion} live={<StatusLine processing={processing} words={words} small wrap />} />
          : <BandRest phone shape={bandPhoneShape(scope ? scope.width : null)} paused={paused} reducedMotion={reducedMotion} live={<StatusLine processing={processing} words={words} small wrap />} />
      ) : <PhoneSummaries selectedArea={selectedArea} summaries={summaries} stacked={stacked} />}
    </section>
  );
}
