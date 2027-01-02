// src/components/CommandCenter/sections/ConnectionsTab.jsx
//
// CONNECTIONS, AS THE HUB HOLDS IT (the plan thread's page of Dec 30, 2026): the panel under the row of sections, what it loads when it is first
// opened, and the way from it into the box on Plans. Who has it is hub/plansTabs.js's to say.
//   - ITS SCREENS LOAD LATER, with their words and their data (hub/loadConnections.js). While they do nothing is said. A load that failed says so, and
//     Try again asks for it afresh. It is not kept: a tab that is opened again waits for what is on its way, or asks anew. They do not know that they
//     are a tab: they are handed the ref that holds the player's walk, and what to call when a place or a company is taken.
//   - IT ASKS NOTHING OF THE NOTE: it reads nothing of the player's, and nothing starts here. Before the note is accepted the words wait in the box,
//     behind the note's card on Plans.
//   - INTO THE BOX (`toBox`). While the box can take words they go in, and a plan's page left open on Plans is closed. While it is off (DirectionBox.jsx
//     boxIsOff), or a start is out, nothing is put in and nothing is closed: the player's own words stay. Either way Plans opens, and the box is asked
//     for, so it has the focus where it stands.
//   - AN OFFER GOES ALONG only when the server offers it now, by its id and with the very words the place has.
//   - A DOUBLE TAP IS ONE TAP (`oneTap`, held by BookLayout.jsx on what holds the panel). Its first half can take away what was pressed: another place is
//     in the middle, or Plans has opened. Its second half would take what stands there now, a company, an offer or a plan, which the player never chose.
// On the phone the Deploy strip steps aside, as on Plans.
// No effect, timer, listener or observer.

import React, { Suspense, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C } from '../hub/hubStyle';
import { loadConnections } from '../hub/loadConnections';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { CONNECTIONS_TAB, PLANS_TAB, stripAsideCss } from '../hub/plansTabs';
import { HubButton } from '../HubParts';
import { BodyBoundary, createBodyLoader } from '../SharedResearchSheet';
import { boxIsOff } from './DirectionBox';

/** What was taken goes into the box on Plans where it can, and Plans opens. */
export function toBox({ plans, onSelectTab }, text, offeredId = null) {
  const { view } = plans.read;
  if (!boxIsOff(view) && !plans.starting.busy) {
    plans.fill(text, view.offers.find((offer) => offer.id === offeredId && offer.text === text) ?? null);
    plans.closePage();
  }
  plans.arriving.current = 'box';
  onSelectTab(PLANS_TAB);
}

/** Two presses this close, in milliseconds and in pixels of the glass, are one (as useHubPlans.js SAME_TAP_MS has it for a start). */
const SAME_TAP_MS = 500;
const SAME_SPOT_PX = 40;
/** Where on the glass a press was. Two fingers can zoom a page in, and then one spot has other numbers in the window each time the page has moved under it. */
function spotOf({ clientX, clientY }) {
  const { offsetLeft = 0, offsetTop = 0, scale = 1 } = window.visualViewport ?? {};
  return [(clientX - offsetLeft) * scale, (clientY - offsetTop) * scale];
}
/** The last button of these screens that a finger or a mouse pressed: which, when and where. */
let pressed = null;

/** Lets go of a press on anything else, this soon after one on a button here and at the same spot. A press from the keyboard is never held back. */
export function oneTap(event) {
  if (event.detail === 0) return;
  const on = event.target.closest('button, a');
  const [x, y] = spotOf(event);
  if (pressed !== null && on !== pressed.on && event.timeStamp - pressed.at < SAME_TAP_MS && Math.hypot(x - pressed.x, y - pressed.y) < SAME_SPOT_PX) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  pressed = on?.closest(`[data-hub-book-panel="${CONNECTIONS_TAB}"]`) ? { on, at: event.timeStamp, x, y } : null;
}

const stay = () => {};
/** The load failed. Only the words are the alert, said again each time Try again failed too; its button stays, and the focus on it, while that is out. */
function NotLoaded({ failures, isAsking, onRetry }) {
  return (
    <div data-hub-connections-failed="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontSize: 14, lineHeight: 1.5, color: C.ink }}>
      <span key={failures} role="alert" style={{ flex: '1 1 220px', minWidth: 0 }}>{M.notLoaded}</span>
      <HubButton onPress={isAsking ? stay : onRetry} aria-disabled={isAsking ? true : undefined} aria-busy={isAsking ? true : undefined} style={isAsking ? { opacity: 0.6 } : undefined}>{PLANS.retry}</HubButton>
    </div>
  );
}

/** The panel for one loader. The default export below has the real one; the tests have one of their own. */
export function createConnectionsPanel(load) {
  /** The loader that is out or that came. One that failed goes, and is back when Try again has brought it. */
  let kept = null;
  const loaderOf = () => {
    if (kept !== null) return kept;
    const own = createBodyLoader(() => load().then((module) => { kept ??= own; return module; }, (error) => { kept = null; throw error; }));
    kept = own;
    return own;
  };

  /**
   * @param {object} p.plans          the hub's plans scope (HubPlansScope.jsx)
   * @param {function} p.onSelectTab  another section, by its id
   */
  return function ConnectionsPanel({ phone = false, plans, panelId, tabId, onSelectTab, reducedMotion }) {
    const [loader] = useState(loaderOf);
    const [asked, setAsked] = useState({ isOut: false, loads: 0, failures: 0 });
    const panel = useRef(null);
    const Body = loader.current();
    const retry = () => {
      setAsked((was) => ({ ...was, isOut: true }));
      loader.retry().then(
        () => {
          // The button goes with its line: the focus goes to the panel first.
          if (panel.current?.contains(document.activeElement)) panel.current.focus({ preventScroll: true });
          setAsked((was) => ({ ...was, isOut: false, loads: was.loads + 1 }));
        },
        () => setAsked((was) => ({ ...was, isOut: false, failures: was.failures + 1 })),
      );
    };
    const way = { plans, onSelectTab };
    return (
      <>
        {phone ? <style data-hub-plans-strip="">{stripAsideCss()}</style> : null}
        <div ref={panel} role="tabpanel" tabIndex={0} id={panelId} aria-labelledby={tabId} data-hub-book-panel={CONNECTIONS_TAB}>
          <motion.div initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('smooth', { reducedMotion })}>
            <BodyBoundary key={asked.loads} fallback={<NotLoaded failures={asked.failures} isAsking={asked.isOut} onRetry={retry} />}>
              <Suspense fallback={null}>
                <Body
                  kept={plans.walk}
                  bleed={phone ? 14 : 0}
                  above={phone ? 0 : 6}
                  onDirection={(place) => toBox(way, place.direction, place.offeredId)}
                  onCompany={(company) => toBox(way, company.symbol)}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </BodyBoundary>
          </motion.div>
        </div>
      </>
    );
  };
}

export default /* @__PURE__ */ createConnectionsPanel(loadConnections);
