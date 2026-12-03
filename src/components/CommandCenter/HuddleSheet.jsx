// src/components/CommandCenter/HuddleSheet.jsx
//
// Huddle S1 — THE HUDDLE SHEET (Huddle spec Amendment C V1.2 §C8; Command Center spec V1.2
// Amendment D §D3): a HubSheet on the hub's overlay stack (the background inert, focus to
// Close, Escape, focus return — all the HubSheet's). Its body, which holds the <audio>
// element, its listeners and the playback-token call, is src/components/Huddle/
// HuddleSheetBody.jsx: outside this directory, a static import the mount guard records as a
// permitted terminal. Every word is handed in from hubCopy.js; this file holds no read,
// effect, timer or listener.

import React, { use } from 'react';
import HubSheet from './HubSheet';
import HuddleSheetBody from '../Huddle/HuddleSheetBody';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { huddleStatusOf } from './hub/huddleView';
// The portfolio hub's slice 4 (Amendment D PH-50): in the book layout the sheet's eyebrow names the agent, by the band's rule, from the hub's
// own agent read as the loadout scope holds it. A literal ternary on the switch at the eyebrow, so with it off the eyebrow is today's. The
// scope is read only while per-game loadouts are on (DeploySection.jsx's rule), so their kill switch (build A2) ships nothing of it here.
// Since Amendment J PH-107 the view's agent.name comes first, then the hub's own agent read, then "your agent".
import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from '../../config/commandCenterPortfolioFlags';
import { PER_GAME_LOADOUT_ENABLED } from '../../config/perGameLoadoutFlags';
import { HubBookReadContext } from './hub/hubBookRead';
import { HUB_LAYOUTS } from './hub/hubLayout';
import { bandAgentNameFor } from './hub/bandModel';
import { PerGameLoadoutContext } from './hub/perGameLoadoutContext';

export default function HuddleSheet({ huddle, phone = false, onClose, opener = null, fallbackFocus = null, reducedMotion = false, ceremonyActive = false }) {
  const huddleRecord = huddle?.read?.huddle ?? null;
  return (
    <HubSheet title={COPY.huddle.sheetTitle} eyebrow={COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? BOOK.named.huddleEyebrow(bandAgentNameFor(use(HubBookReadContext)?.read?.book, PER_GAME_LOADOUT_ENABLED ? use(PerGameLoadoutContext)?.agent?.name : null) ?? BOOK.named.agentFallback) : COPY.huddle.sheetEyebrow} label={COPY.huddle.sheetLabel} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <HuddleSheetBody
        copy={COPY.huddle}
        read={huddle?.read ?? null}
        status={huddleStatusOf(huddleRecord, { door: huddle?.needsReconfirm === true })}
        confirm={huddle?.confirm}
        skip={huddle?.skip}
        needsReconfirm={huddle?.needsReconfirm === true}
        // C15: the sheet lands on the plan only when a Reconfirm door opened it (the Deploy card line), never from the chip
        focusPlan={huddle?.focusPlan === true && Boolean(opener?.closest?.('[data-hub-huddle-reconfirm]'))}
        ceremonyActive={ceremonyActive}
      />
    </HubSheet>
  );
}
