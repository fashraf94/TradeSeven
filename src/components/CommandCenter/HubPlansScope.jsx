// src/components/CommandCenter/HubPlansScope.jsx
//
// The Plans tab — THE CONNECTED SHELL'S ONE READ OF THE PLANS TAB, and which hub the player gets from it. Rendered by the
// book scope (HubBookScope.jsx) in place of its own provider, only with the form switch on (a literal ternary there, so with it off
// this file is not reached and the request is never made). It:
//   - reads the tab once, through its hook (src/hooks/useHubPlans.js);
//   - decides the player's hub from that read and the book's (hub/hubState.js: book, pilot or today);
//   - hands the shell the book scope as before, with the decided `layout`, and beside it the plans scope (hub/hubBookRead.js
//     HubPlansContext): `tab` (is the Plans tab theirs), `pilot` (the marker the empty parts read) and the read with its actions; and,
//     since session 2, the run as it moves, a start, the words in the box, and the one plan whose page is open with its own actions;
//     and, for monitoring, the one followed row that is open (`monitor`) and what can be asked of it (`monitoring`).
//   - with the onboarding guide's switch on, puts the guide's scope around the shell (GuideScope.jsx): what this visit knows of it.
//   - holds MONITORING'S GUARD AGAINST A DOUBLE TAP (`intoPlans`, by the rule in sections/MonitorParts.jsx), for two of its ways into Plans. "Start a
//     new idea" brings the box to the middle of the window, and then "Find plans", an offer, a name in the row of sections or a half of the band can lie
//     under the finger. "Open Plans" can have "Follow" at its edge, when a plan to choose was left open there. So it is held around the whole hub, and
//     whatever the switch of Connections says. Monitoring's other ways open the page of a plan that is followed or has ended, where a press starts,
//     follows and loses nothing: "Stop following" asks first.
// `undecided` is handed on for the League door's loadout intent (BookLayout.jsx settleLoadoutEntry), which waits for the one change.
// No effect, timer or listener of its own: the read's triggers are the hook's (commandCenterHub.mount.guard.test.js scans this file).

import React, { useMemo } from 'react';
import { ONBOARDING_GUIDE_ENABLED } from '../../config/onboardingGuideFlags';
import useHubPlans from '../../hooks/useHubPlans';
import GuideScope from './GuideScope';
import { HubBookReadContext, HubPlansContext } from './hub/hubBookRead';
import { hubStateOf, noBookOf } from './hub/hubState';
import { oneTapOn } from './sections/MonitorParts';

/** Monitoring's: "Start a new idea", and "Open Plans" with no plan followed yet. */
const intoPlans = /* @__PURE__ */ oneTapOn('[data-hub-monitor-act="newIdea"], [data-hub-open-plans]');

export default function HubPlansScope({ read, refresh, loadoutCarry, children }) {
  const {
    read: plansRead, hadNoBook, refresh: refreshPlans, accept, accepting, run, start, starting, draft, cleared, fill, filled, board, walk, arriving, page, openPage, retryChart, closePage, follow, stopFollowing, monitor, monitoring,
  } = useHubPlans({ noBook: noBookOf(read) });
  const { state, layout, pilot, plansTab, undecided } = hubStateOf({ book: read, plans: plansRead, hadNoBook });
  const book = useMemo(() => ({ read, refresh, layout, loadoutCarry, undecided }), [read, refresh, layout, loadoutCarry, undecided]);
  const plans = useMemo(
    () => ({ tab: plansTab, pilot, read: plansRead, refresh: refreshPlans, accept, accepting, run, start, starting, draft, cleared, fill, filled, board, walk, arriving, page, openPage, retryChart, closePage, follow, stopFollowing, monitor, monitoring }),
    [plansTab, pilot, plansRead, refreshPlans, accept, accepting, run, start, starting, draft, cleared, fill, filled, board, walk, arriving, page, openPage, retryChart, closePage, follow, stopFollowing, monitor, monitoring],
  );
  return (
    <HubBookReadContext.Provider value={book}>
      <HubPlansContext.Provider value={plans}>
        <div data-hub-layout={layout} data-hub-state={state} onPointerDownCapture={intoPlans} onMouseDownCapture={intoPlans} onClickCapture={intoPlans} style={{ display: 'contents' }}>{ONBOARDING_GUIDE_ENABLED ? <GuideScope>{children}</GuideScope> : children}</div>
      </HubPlansContext.Provider>
    </HubBookReadContext.Provider>
  );
}
