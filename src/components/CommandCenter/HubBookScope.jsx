// src/components/CommandCenter/HubBookScope.jsx
//
// The portfolio hub's slice 1 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §3, §4 slice 1) — THE
// CONNECTED SHELL'S ONE READ OF THE IDEA BOOK. Rendered only with COMMAND_CENTER_PORTFOLIO_HUB_ENABLED on, around the connected
// shell and nothing else (CommandCenterHub.jsx, the `connected` arm: a literal ternary, so with the switch off it folds to
// today's `<ConnectedHub …/>`). It:
//   - reads the book once, through the card's own hook (useIdeaBook, keyed by owner and auth epoch, no poll; it reads only
//     while the idea book screen's switch is on, as the card does);
//   - decides the layout from that read (hub/hubLayout.js: 'book' or 'today');
//   - hands the read, its refresh and the decision down as a scope (hub/hubBookRead.js). Inside it the entry card's hub site draws
//     nothing (Amendment G PH-82), so no second read is made and nothing can disagree with the layout.
// Slice 1 draws nothing from the decision. It is exposed in one inert place for tests: `data-hub-layout` on this wrapper, which
// draws no box (`display: contents`) and exists only with the switch on. Later slices read the decision from the scope.
// Keyed by site where it is rendered, as the shell is (ruling R-S1-5). No effect, timer or listener of its own: the read's
// triggers are the hook's (commandCenterHub.mount.guard.test.js scans this file).
//
// Slice 4 (Amendment B PH-30; the Fable review of slice 3, PH-30): the League door's one-shot loadout intent (utils/hubEntryIntent.js)
// is taken HERE, at the scope's first render, before the shell's, and handed down as `loadoutCarry`: `entry` (did this visit start
// at the door — the shell opens today's Loadout tab or area on it, as it did when it took the intent itself) and `pending` (the intent
// is still carried). The shell settles it while it renders, once the read has answered (BookLayout.jsx settleLoadoutEntry): in the
// book layout it opens the loadout's sheet, once; in today's layout the Loadout tab already holds it. The scope takes it only while the
// per-game loadout and armory switches are on (the round before the flip, review CF-1 (a)), as today's shells do: with either off the
// hub never reads it, whatever marked it.
//
// The Plans tab (session 1): with the form switch on, the same book read is handed to HubPlansScope.jsx, which reads the Plans tab,
// decides the player's hub from both (hub/hubState.js) and provides this scope in its place. With it off that arm folds away.

import React, { useMemo, useState } from 'react';
import { IDEA_BOOK_SCREEN_ON, useIdeaBook } from '../PracticeField/IdeaBookEntry';
import { takeLoadoutEntry } from '../../utils/hubEntryIntent';
import { PER_GAME_LOADOUT_ENABLED } from '../../config/perGameLoadoutFlags';
import { AGENT_FORM_ARMORY_ENABLED } from '../../config/agentFormFlags';
import { HubBookReadContext } from './hub/hubBookRead';
import { hubLayoutOf } from './hub/hubLayout';
import HubPlansScope from './HubPlansScope';
import { SHARED_RESEARCH_FORM_MODE } from '../../config/sharedResearchFlags';

export default function HubBookScope({ children }) {
  const { read, refresh } = useIdeaBook({ enabled: IDEA_BOOK_SCREEN_ON });
  const layout = hubLayoutOf({ read });
  // One object for the scope's life: `pending` is cleared once, by the shell, as it settles the intent. The round before the flip (the
  // Fable cumulative review's CF-1 (a)): taken only while the per-game loadout and armory switches are on, as today's shells take it, so
  // with either held off the hub never reads the intent.
  const [loadoutCarry] = useState(() => {
    const entry = PER_GAME_LOADOUT_ENABLED && AGENT_FORM_ARMORY_ENABLED ? takeLoadoutEntry() : false;
    return { entry, pending: entry };
  });
  const value = useMemo(() => ({ read, refresh, layout, loadoutCarry }), [read, refresh, layout, loadoutCarry]);
  return SHARED_RESEARCH_FORM_MODE === 'allowlist' ? (
    <HubPlansScope read={read} refresh={refresh} loadoutCarry={loadoutCarry}>{children}</HubPlansScope>
  ) : (
    <HubBookReadContext.Provider value={value}>
      <div data-hub-layout={layout} style={{ display: 'contents' }}>{children}</div>
    </HubBookReadContext.Provider>
  );
}
