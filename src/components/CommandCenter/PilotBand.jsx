// src/components/CommandCenter/PilotBand.jsx
//
// The Plans tab, session 1 — THE BAND FOR A PILOT PLAYER: today's band (BookBand.jsx), drawn from inside the same two stages with the same
// parts, from the pilot's own model (hub/pilotBand.js) instead of the book's. What differs is only what a book would have filled:
//   - the archetype's half shows the one they equipped, with no role line and no status; with none equipped there is no archetype half,
//     no button for it, no column, and no pulse (it is a beat from both agents);
//   - "Nothing has been bought" stands where the split bar would.
// Reached only behind the form switch's literal (BookBand.jsx BandRest, ShadowStage.jsx). No effect, timer, listener or observer.

import React, { use } from 'react';
import { HubAgentFormContext } from './HubAgentForm';
import { AREA, BandArchetypeFigure, BandHalfButton, BandLive, BandName, BandStatus, HALF, bandSheetCss } from './BookBand';
import BandPulse from './BandPulse';
import { BookBandOpenContext, HubPlansContext } from './hub/hubBookRead';
import { BAND_SHAPES, bandArchetypeRate, bandBeatOf, bandHalfAreasOf, bandOpensOf, bandSizesOf } from './hub/bandModel';
import { PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { BAND_ARCHETYPE_PHONE } from './hub/hubFlags';
import { C } from './hub/hubStyle';
import { PerGameLoadoutContext } from './hub/perGameLoadoutContext';
import { pilotBandOf } from './hub/pilotBand';

/**
 * The pilot's band, from the plans scope, the hub's agent read and its own agent document. The agent form's read is handed on with no
 * archetype (Armory.jsx armoryHeroRead: Shadow is bare outside a game), so the equipped one comes from the loadout scope's agent.
 */
export function usePilotBand() {
  return pilotBandOf({ agentRead: use(HubAgentFormContext), agent: use(PerGameLoadoutContext)?.agent ?? null, view: use(HubPlansContext)?.read?.view ?? null });
}

/** The pulse's ticks run from the band's edge to the split bar; there is none here. */
const NO_BAR_CSS = '[data-hub-stage] [data-hub-band-tick^="bar-"] { display: none; }';

function NothingBought({ desk }) {
  return (
    <div
      data-hub-band-nothing=""
      style={{ gridArea: AREA.BAR, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 0, textAlign: 'center', fontSize: desk ? 13.5 : 12.5, lineHeight: 1.35, color: C.ink2, textWrap: 'balance', ...(desk ? { alignSelf: 'center', margin: '0 12px' } : { marginTop: 2 }) }}
    >
      {PLANS.nothingBought}
    </div>
  );
}

/** Everything the band draws beside the agent's figure for a pilot player; the props are BookBand.jsx BandRest's. */
export function PilotBandRest({ shape, phone = false, paused = false, reducedMotion = false, live = null, press }) {
  const band = usePilotBand();
  const open = use(BookBandOpenContext);
  const s = bandSizesOf(shape, open?.width ?? null);
  const asButtons = bandOpensOf(open);
  const areas = bandHalfAreasOf(shape, phone);
  const desk = shape === BAND_SHAPES.DESK;
  const { agent, archetype } = band;
  const status = <BandStatus shape={shape} who={HALF.AGENT} area={desk ? undefined : AREA.ASTAT} text={agent.status} tone={C.teal} hidden={asButtons} />;
  return (
    <>
      {asButtons ? <style data-hub-band-press="">{press}</style> : null}
      {asButtons ? <BandHalfButton who={HALF.AGENT} area={areas.agent} label={BOOK.band.openHalf(agent.name, agent.role, agent.status)} onOpen={open.agent} /> : null}
      {/* The phone's agent name sits in the hero's box (BookBand.jsx BandAgentText), as it does for a book owner. */}
      {phone ? null : <BandName shape={shape} who={HALF.AGENT} area={AREA.ATEXT} name={agent.name} role={agent.role} hidden={asButtons}>{desk ? status : null}</BandName>}
      {desk ? null : status}
      {archetype ? (
        <>
          {asButtons ? <BandHalfButton who={HALF.ARCHETYPE} area={areas.archetype} label={BOOK.band.openHalf(archetype.name, null, null)} onOpen={open.archetype} /> : null}
          <BandName shape={shape} who={HALF.ARCHETYPE} area={AREA.XTEXT} name={archetype.name} role={null} right hidden={asButtons} />
          <BandArchetypeFigure area={AREA.XFIG} size={s.figure} codeId={archetype.codeId} name={archetype.name} rate={bandArchetypeRate(phone, BAND_ARCHETYPE_PHONE)} paused={paused} reducedMotion={reducedMotion} hidden={asButtons} />
        </>
      ) : null}
      <NothingBought desk={desk} />
      <style data-hub-band-sheet="">{bandSheetCss(s.figure)}</style>
      {archetype ? (
        <>
          <style data-hub-band-no-bar="">{NO_BAR_CSS}</style>
          <BandPulse wide={desk} beat={bandBeatOf(open?.market ?? null)} paused={paused || open?.sheetOpen === true} reducedMotion={reducedMotion} />
        </>
      ) : null}
      <BandLive>{live}</BandLive>
    </>
  );
}
