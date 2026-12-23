// src/components/CommandCenter/hub/pilotBand.js
//
// The Plans tab, session 1 — THE BAND'S MODEL FOR A PILOT PLAYER, pure: the two halves of today's band (hub/bandModel.js) for a player
// with no idea book, so nothing of it comes from one.
//   - the agent: its name and role by the band's own rule, and the plans they follow as its status, from the server's count
//     (`counts.following`); with none, or no count yet, no status;
//   - the archetype: the one the player equipped (the hub's own agent read), its name from the identity tables. No role line ("runs your
//     short-term slot" would be untrue) and no status. With none equipped, or one the tables do not name, there is no archetype half;
//   - no split bar: there is no book to split. The line in its place is the hub's own (PilotBand.jsx).
// Reads only its arguments. No clock, no I/O.

import { archetypeLines } from './archetypeLines';
import { BAND_SHAPES, bandAgentNameFor, bandAgentNameOf, bandDeskFigure } from './bandModel';
import { PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from './hubCopy';

/** The archetype the player equipped, `{ codeId, name }`, or null. `agent` is the hub's own agent document. */
export function pilotArchetypeOf(agent) {
  const codeId = agent && typeof agent === 'object' && typeof agent.archetype === 'string' ? agent.archetype : null;
  if (!codeId) return null;
  const lines = archetypeLines(codeId);
  return lines.approach === null ? null : { codeId, name: lines.name };
}

/** The agent half's status: the server's count of the plans they follow. */
export function pilotStatusOf(view) {
  const n = view?.counts?.following;
  return Number.isInteger(n) && n > 0 ? PLANS.pilot.following(n) : null;
}

/**
 * The pilot's band, from three of the hub's scopes: its agent read (HubAgentFormContext), the per-game loadout scope and the plans scope.
 * The agent read is handed on with no archetype (Armory.jsx armoryHeroRead: Shadow is bare outside a game), so the equipped one comes from
 * the loadout scope's own agent.
 */
export function pilotBandOf(agentRead = null, loadout = null, plans = null) {
  return {
    agent: { name: bandAgentNameFor(null, bandAgentNameOf(agentRead)) ?? BOOK.band.agentFallback, role: BOOK.band.agentRole, status: pilotStatusOf(plans?.read?.view) },
    archetype: pilotArchetypeOf(loadout?.agent),
  };
}

/** The band region's accessible name: both names, or the agent's alone. */
export function pilotRegionLabel(band) {
  return band.archetype ? BOOK.band.label(band.agent.name, band.archetype.name) : band.agent.name;
}

/**
 * The band's grid for a pilot player, over today's `style` (BookBand.jsx bandSectionStyle on the phone, bandRowStyle on the wide
 * compositions): unchanged with an archetype; with none, the archetype's column goes and its half is the agent's.
 */
export function pilotGridStyle(style, shape, width, band) {
  if (band.archetype) return style;
  if (shape === BAND_SHAPES.DESK) {
    return { ...style, gridTemplateColumns: `${bandDeskFigure(width)}px minmax(0, 1fr) 400px`, gridTemplateAreas: '"afig atext bar"' };
  }
  return { ...style, gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateAreas: '"atext" "afig" "astat" "bar"' };
}
