// src/components/CommandCenter/sections/PlansTab.jsx
//
// The Plans tab, session 1 — THE FIFTH TAB'S PANEL, and the frame a pilot player's other four panels sit in (sections/PilotSections.jsx).
// Drawn in place of the book layout's panel (BookLayout.jsx BookPanel) for a pilot player, and for the Plans tab itself; behind the form
// switch's literal, so with it off nothing here ships.
//
// What the tab draws in session 1, from the hub's one read (hub/hubBookRead.js HubPlansContext):
//   - before the note: one line while the server says it is not ready, else the card that opens it (NoticeSheet.jsx). Nothing else: until
//     it is accepted the server gives no list and takes no direction;
//   - after it: the empty line. The direction box, the run and the board are session 2's;
//   - over any of them, when the last read failed: what the server said, or that the connection dropped, and Try again. The last good
//     answer stays under it.
// On the phone the Deploy strip steps aside on this tab (hub/plansTabs.js stripAsideCss): a style in the panel, so it goes with the tab.
// No effect, timer, listener or observer.

import React, { use, useRef } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { HubPlansContext } from '../hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, MONO, tint } from '../hub/hubStyle';
import { NOTICE_STATES, PLANS_SHEETS, PLANS_TAB, noticeStateOf, plansNoneYet, stripAsideCss } from '../hub/plansTabs';
import { Card, HubButton, HubLink } from '../HubParts';
import NoticeSheet from '../NoticeSheet';
import { PilotPanel } from './PilotSections';

/** Under 360 px the five words alone fill the phone's row. */
const COUNT_CSS = '@media (max-width: 359px) { [data-hub-plans-count] { display: none !important; } }';

/** The count beside the tab's word: the server's number of plans to choose from. Nothing with none. Its margins keep it out of the line's
 *  height, so the word stays level with the other four. */
export function PlansCount({ n }) {
  if (n === null) return null;
  return (
    <>
      {' '}
      <style>{COUNT_CSS}</style>
      <span data-hub-plans-count="" style={{ display: 'inline-block', minWidth: 16, height: 16, borderRadius: 8, padding: '0 4px', margin: '-4px 0 -4px 1px', boxSizing: 'border-box', textAlign: 'center', verticalAlign: 'middle', fontFamily: MONO, fontSize: 10, fontWeight: 700, lineHeight: '16px', background: tint('teal', 0.16), color: C.teal }}>{n}</span>
    </>
  );
}

/** One plain line on the tab. */
export function PlansLine({ children, ...rest }) {
  return <div {...rest} style={{ borderRadius: 14, border: `1px solid ${HAIR}`, background: C.surface, padding: '16px 16px 17px', fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{children}</div>;
}

/**
 * The last read failed: its line, and Try again. The region stays in the page, so the line is heard when it arrives. The press takes the
 * line away while it asks (src/hooks/useHubPlans.js refresh), and the button with it, so it hands the focus to the panel first.
 */
function ReadError({ error, onRetry }) {
  const retry = (event) => {
    event.currentTarget.closest('[role="tabpanel"]')?.focus();
    onRetry();
  };
  return (
    <div role="status" data-hub-plans-error={error ? '' : undefined} style={error ? { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, fontSize: 13, lineHeight: 1.45, color: C.ink2 } : { position: 'absolute' }}>
      {error ? <span style={{ minWidth: 0 }}>{error.message ?? (error.network ? PLANS.dropped : PLANS.failed)}</span> : null}
      {error ? <HubLink onPress={retry}>{PLANS.retry}</HubLink> : null}
    </div>
  );
}

function NoticeCard({ onRead }) {
  return (
    <Card data-hub-plans-notice-card="" accent="teal" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <span style={{ flex: '1 1 220px', minWidth: 0, fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty' }}>{PLANS.notice.due}</span>
      <HubButton kind="accent" onPress={onRead} data-hub-plans-notice-read="">{PLANS.notice.read}</HubButton>
    </Card>
  );
}

function PlansBody({ plans, sheet }) {
  const { view, error } = plans.read;
  const notice = noticeStateOf(view);
  return (
    <div data-hub-plans="" data-hub-plans-notice-state={notice} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <ReadError error={error} onRetry={plans.refresh} />
      {notice === NOTICE_STATES.NOT_READY ? <PlansLine data-hub-plans-not-ready="">{PLANS.notice.notReady}</PlansLine> : null}
      {notice === NOTICE_STATES.DUE ? <NoticeCard onRead={sheet.open(PLANS_SHEETS.NOTICE)} /> : null}
      {/* Session 2 draws the direction box above this, and the run and the rows in its place. */}
      {notice === NOTICE_STATES.DONE && plansNoneYet(view) ? <PlansLine data-hub-plans-empty="">{PLANS.noPlansYet}</PlansLine> : null}
    </div>
  );
}

/**
 * The panel under the tab row: the Plans tab, or one of a pilot player's other four. It keeps the book layout's own panel's marks (its
 * role, its ids, its tab stop, its fade), so everything that finds the panel by them finds this one.
 */
export default function PlansPanel({ phone = false, tab, panelId, tabId, sections, actions, sheet, onCloseSheet, onSelectTab, reducedMotion, width = null }) {
  const plans = use(HubPlansContext);
  const panel = useRef(null);
  return (
    <>
      {phone && tab === PLANS_TAB ? <style data-hub-plans-strip="">{stripAsideCss()}</style> : null}
      <div ref={panel} role="tabpanel" tabIndex={0} id={panelId} aria-labelledby={tabId} data-hub-book-panel={tab}>
        <motion.div key={tab} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('smooth', { reducedMotion })}>
          {tab === PLANS_TAB ? <PlansBody plans={plans} sheet={sheet} /> : <PilotPanel tab={tab} plans={plans} sections={sections} actions={actions} onSelectTab={onSelectTab} width={width} />}
        </motion.div>
      </div>
      {/* The card that opened it goes as the note is accepted, so the focus then goes to the panel. */}
      {sheet.sheet === PLANS_SHEETS.NOTICE ? <NoticeSheet plans={plans} phone={phone} onClose={onCloseSheet} opener={sheet.opener} fallbackFocus={panel.current} reducedMotion={reducedMotion} /> : null}
    </>
  );
}
