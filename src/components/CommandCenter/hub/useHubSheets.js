// src/components/CommandCenter/hub/useHubSheets.js
//
// Command Center hub, slice S5 — the hub's open sheet (S1's `useHubSheet`,
// grown for the legacy sheets). One sheet is open at a time per shell:
//
//   'history'     the hub's own HubSheet, which registers itself with the
//                 overlay stack when it mounts;
//   'activity'    the same, for "All activity · N" (slice S4);
//   'record' 'archetype' 'watchlist' 'traits'
//                 the shipped sheets (AgentRecordSheet, ArchetypePicker,
//                 EquipSheet, TraitsSheet), reused unchanged. They manage
//                 neither inertness nor focus, so THIS hook registers them with
//                 the stack — in the click handler that opens them — and
//                 releases them on close and on unmount. It registers them
//                 `within` the hub: only the app root the hub sits in goes inert,
//                 never "every child of <body>". The sheets portal into <body> and
//                 keep their DOM there while they animate out; re-opened inside
//                 that window a sheet re-uses that node, and marking every body
//                 child would mark the very sheet being opened (review E3-1).
//
// `open(kind)` is a click handler. It keeps the control that was clicked, so
// focus returns there when the sheet closes (Safari does not focus a clicked
// button), with the hub root as the fallback if that control is gone by then
// (S1 review L3-3).
//
// `open(kind, entry)` (Amendment E V1.1 §3.2): a sheet opened with an entry —
// the Shared Research sheet's `{ mode, sessionId }` — holds it beside the open
// sheet as `entry`, and every open replaces it and every close clears it, so an
// entry never outlives its sheet.
//
// The traits sheet is mounted fresh on every open: `traitsEpoch` is bumped at
// each open and used as its React key, exactly as EquipStation and
// desktop/EquipBench do. LOAD-BEARING there — half of TraitsSheet's
// orphan-cleanup safety invariant is a per-open remount — and the hub keeps it.
//
// The portfolio hub's slice 4 (Amendment D PH-52; the Fable review's S3F-7): in the book layout a sheet opened from a control INSIDE
// the Loadout sheet opens OVER it, and the Loadout sheet stays (BookLayout.jsx draws it while the entry names it as the sheet to go
// `back` to). The new sheet's opener is that control, so its close gives focus back to it; the close then makes the Loadout sheet the
// open one again, with the Loadout's own opener. The overlay stack already keeps a lower sheet inert under the top one. Each read is
// a literal ternary or a switch-guarded statement, so with the switch off this is today's one slot.

import { useEffect, useRef, useState } from 'react';
import { useHubOverlays } from './HubOverlays';
import { AGENT_FORM_ARMORY_ENABLED } from '../../../config/agentFormFlags';
import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from '../../../config/commandCenterPortfolioFlags';
import { bookSheetOverLoadout } from './bookTabs';

export const HUB_SHEETS = Object.freeze({
  HISTORY: 'history',
  ACTIVITY: 'activity',
  RECORD: 'record',
  ARCHETYPE: 'archetype',
  WATCHLIST: 'watchlist',
  TRAITS: 'traits',
  // Slice S2b (ruling R-S2b-7): the Scouting Board, the shipped EquipSheet wrapper — registered `within`, like the
  // four shipped sheets above (S5 §13: it repeats the exit-animation defect otherwise).
  SCOUTING: 'scouting',
  // Huddle S1 (Huddle C §C8; Command Center Amendment D §D3): the Huddle sheet, a HubSheet, which registers itself.
  HUDDLE: 'huddle',
  // Amendment E V1.1 §3.2: the Shared Research sheet (SharedResearchSheet.jsx), a HubSheet, which registers itself — not LEGACY.
  RESEARCH: 'research',
});

const LEGACY = new Set([HUB_SHEETS.RECORD, HUB_SHEETS.ARCHETYPE, HUB_SHEETS.WATCHLIST, HUB_SHEETS.TRAITS, HUB_SHEETS.SCOUTING]);

export function useHubSheets(rootRef) {
  const stack = useHubOverlays();
  const [sheet, setSheet] = useState(null);
  const [entry, setEntry] = useState(null);
  const [traitsEpoch, setTraitsEpoch] = useState(0);
  const openerRef = useRef(null);
  const heldRef = useRef(null);

  const release = (focus) => {
    if (!heldRef.current) return;
    stack.close(heldRef.current, { fallback: rootRef.current, focus });
    heldRef.current = null;
  };

  // The hub going away (the Forge opened, a site flip) frees the background and moves no focus: the provider
  // (hub/HubOverlays.jsx) hands it to the new hub's shell if focus fell to <body>.
  useEffect(() => () => { release(false); }, []);

  return {
    sheet,
    entry,
    traitsEpoch,
    open: (kind, opened = null) => (event) => {
      // A sheet opened from a control INSIDE the open hub sheet replaces it, and that control unmounts with it: focus goes back to
      // what opened the sheet it replaces (Amendment E V1.1 §3.2; review C1 — a research row in the activity sheet).
      const target = event?.currentTarget ?? null;
      const opener = sheet !== null && target?.closest?.('[data-hub-sheet-overlay]') ? openerRef.current : target;
      // Slice 4 (PH-52): opened over the Loadout sheet, the new sheet's opener is the control inside it.
      openerRef.current = COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && bookSheetOverLoadout(sheet, Boolean(target?.closest?.('[data-hub-sheet-overlay]')), kind) ? target : opener;
      release(false);
      // Agent form build A1: with the armory on, the archetype sheet is not a shipped sheet. The wide dialog is a HubSheet,
      // which registers itself; the phone's armory is the hero's own box, inside the hub, so it is no overlay at all.
      if (AGENT_FORM_ARMORY_ENABLED ? kind !== HUB_SHEETS.ARCHETYPE && LEGACY.has(kind) : LEGACY.has(kind)) {
        heldRef.current = `legacy:${kind}`;
        stack.open(heldRef.current, { opener: COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && bookSheetOverLoadout(sheet, Boolean(target?.closest?.('[data-hub-sheet-overlay]')), kind) ? target : opener, within: rootRef.current });
      }
      if (kind === HUB_SHEETS.TRAITS) setTraitsEpoch((epoch) => epoch + 1);
      setEntry(COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && bookSheetOverLoadout(sheet, Boolean(target?.closest?.('[data-hub-sheet-overlay]')), kind) ? { ...opened, back: { kind: sheet, opener } } : opened);
      setSheet(kind);
    },
    close: () => {
      release(true);
      // Slice 4 (PH-52): a sheet opened over the Loadout sheet closes back onto it; the Loadout keeps its own opener.
      if (COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && entry?.back) {
        openerRef.current = entry.back.opener;
        setEntry(null);
        setSheet(entry.back.kind);
        return;
      }
      setEntry(null);
      setSheet(null);
    },
    opener: openerRef.current,
    fallback: rootRef.current,
  };
}
