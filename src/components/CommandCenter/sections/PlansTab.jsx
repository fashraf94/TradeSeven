// src/components/CommandCenter/sections/PlansTab.jsx
//
// The Plans tab — THE FIFTH TAB'S PANEL, and the frame a pilot player's other four panels sit in (sections/PilotSections.jsx).
// Drawn in place of the book layout's panel (BookLayout.jsx BookPanel) for a pilot player, and for the Plans tab itself; behind the form
// switch's literal, so with it off nothing here ships.
//
// What the tab draws, from the hub's one read (hub/hubBookRead.js HubPlansContext):
//   - before the note: one line while the server says it is not ready, else the card that opens it (NoticeSheet.jsx). Nothing else: until
//     it is accepted the server gives no list and takes no direction;
//   - after it, until the first answer that holds the player's plans: "Loading your plans.";
//   - then (session 2): the direction box (DirectionBox.jsx); the run in flight or the last one (RunPanel.jsx); the board (PlanBoard.jsx),
//     or the empty line with no plan and no run. The board stays under a run: a run can wait a day, and the plans are still theirs;
//   - one plan's own page in place of all three, once a row was tapped (PlanPage.jsx);
//   - over any of them, when the last read or the run failed: what the server said, or that the connection dropped, and Try again. The
//     last good answer stays under it.
// The ticks (hub/useRunTicks.js) are held here because two parts wait for them: the run, and the board, which holds a finished plan's row
// back until its box's last tick is lit.
// With the onboarding guide's switch on (src/config/onboardingGuideFlags.js) the guide's own parts stand where the note's card, the box and the
// run, and a plan's page do: GuideMeet.jsx, GuidedWork.jsx and GuidedPage.jsx, which draw today's parts themselves for a player whose guide is
// over. Each place asks that one literal, so with it off none of the guide ships and this tab is as it was.
// On the phone the Deploy strip steps aside on this tab (hub/plansTabs.js stripAsideCss): a style in the panel, so it goes with the tab.
// No effect, timer, listener or observer.

import React, { use, useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { motionToken } from '../../../theme/motion';
import { HubPlansContext } from '../hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, MONO, tint } from '../hub/hubStyle';
import { rowIdOf } from '../hub/planBoardModel';
import { rowsHeldBack } from '../hub/planRunModel';
import { NOTICE_STATES, PLANS_SHEETS, PLANS_TAB, noticeStateOf, plansAnyYet, plansLoaded, plansNoneYet, stripAsideCss } from '../hub/plansTabs';
import useRunTicks from '../hub/useRunTicks';
import { Card, HubButton, HubLink } from '../HubParts';
import NoticeSheet from '../NoticeSheet';
import DirectionBox from './DirectionBox';
import GuidedNotice from './GuideMeet';
import GuidedPage from './GuidedPage';
import GuidedWork, { endInView } from './GuidedWork';
import { PilotPanel } from './PilotSections';
import PlanBoard from './PlanBoard';
import PlanPage from './PlanPage';
import { PlansLine, Unseen } from './PlanParts';
import RunPanel from './RunPanel';

/** Under 360 px the five words alone fill the phone's row. */
const COUNT_CSS = '@media (max-width: 359px) { [data-hub-plans-count] { display: none !important; } }';

/** The count beside the tab's word: the server's number of plans to choose from. Nothing with none. Its margins keep it out of the line's
 *  height, so the word stays level with the other four. A screen reader hears it in words at every width, also where the number is not
 *  drawn: "Plans, 3 to choose from". */
export function PlansCount({ n }) {
  if (n === null) return null;
  return (
    <>
      <Unseen>{PLANS.countSpoken(n)}</Unseen>
      {' '}
      <style>{COUNT_CSS}</style>
      <span aria-hidden="true" data-hub-plans-count="" style={{ display: 'inline-block', minWidth: 16, height: 16, borderRadius: 8, padding: '0 4px', margin: '-4px 0 -4px 1px', boxSizing: 'border-box', textAlign: 'center', verticalAlign: 'middle', fontFamily: MONO, fontSize: 10, fontWeight: 700, lineHeight: '16px', background: tint('teal', 0.16), color: C.teal }}>{n}</span>
    </>
  );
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

/** The box a direction is given in, for "Start a new idea" in the row of a plan that ended. While it is off its own line says why, so it is shown, and the panel has the focus. */
function goToBox(from) {
  const panel = from.closest('[data-hub-book-panel]');
  const box = panel?.querySelector('[data-hub-plans-words]') ?? null;
  (box ?? panel)?.scrollIntoView?.({ block: box ? 'center' : 'start' });
  (box && !box.disabled ? box : panel)?.focus({ preventScroll: true });
}

/** What the player picked on the board. No half: the board's own rule (PlanBoard.jsx). */
const BOARD_AT_FIRST = /* @__PURE__ */ Object.freeze({ half: null, sort: 'confidence' });

/** The box, the run and the board; or one plan's page in their place. */
function PlansWork({ plans, sheet, reducedMotion }) {
  const { view, endOf, landed } = plans.read;
  const { page } = plans;
  // Kept by the hook, so another tab does not lose what they picked.
  const [shown, setShown] = useState(() => plans.board.current ?? BOARD_AT_FIRST);
  const show = (next) => {
    plans.board.current = next;
    setShown(next);
  };
  // THE FOCUS, each way once. A plan asked for, here or on an Overview (`arriving`): its page takes it as it opens, and not when the player only
  // comes back to this tab. Back: the row takes it, or the board's half when that row has moved or left. "Start a new idea" on an Overview: the
  // box does. What was asked for is dropped as it is given, so a row that comes or moves later takes nothing.
  const { arriving } = plans;
  const returning = useRef(null);
  const arrivePage = useCallback((el) => {
    if (!el || arriving.current !== 'page') return;
    arriving.current = null;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: 'start' });
  }, [arriving]);
  const arriveRow = useCallback((el) => {
    if (!el || returning.current === null || el.dataset.hubPlanRow !== returning.current) return;
    returning.current = null;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: 'center' });
    if (ONBOARDING_GUIDE_ENABLED) endInView(el);
  }, []);
  // The rows are given theirs before the board that holds them: asked for still, it was none of them.
  const arriveBoard = useCallback((el) => {
    if (el && arriving.current === 'box') {
      arriving.current = null;
      goToBox(el);
      return;
    }
    if (!el || returning.current === null) return;
    returning.current = null;
    el.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [arriving]);
  const { queue, lit } = useRunTicks(view.run, { jump: plans.run.jump, reducedMotion });
  if (page) {
    const row = view.rows.find((r) => rowIdOf(r) === page.id) ?? page.row;
    const back = (event) => {
      if (plansAnyYet(view)) returning.current = page.id;
      else event.currentTarget.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
      // A plan just followed is in the other half: its own.
      show({ ...shown, half: page.kind });
      plans.closePage();
    };
    return ONBOARDING_GUIDE_ENABLED
      ? <GuidedPage plans={plans} row={row} sheet={sheet} queue={queue} arrive={arrivePage} onBack={back} onOpen={(other) => { arriving.current = 'page'; plans.openPage(other); }} reducedMotion={reducedMotion} />
      : <PlanPage arrive={arrivePage} page={page} row={row} chart={page.chart} onRetryChart={plans.retryChart} onBack={back} onRetry={() => plans.openPage(row)} onFollow={plans.follow} onStop={plans.stopFollowing} />;
  }
  const held = rowsHeldBack(view.run, { queue, endOf, landed });
  return (
    <>
      {ONBOARDING_GUIDE_ENABLED ? <GuidedWork plans={plans} sheet={sheet} queue={queue} lit={lit} half={shown.half} reducedMotion={reducedMotion} /> : <DirectionBox plans={plans} />}
      {ONBOARDING_GUIDE_ENABLED ? null : view.run ? <RunPanel plans={plans} queue={queue} lit={lit} paused={sheet.sheet !== null} reducedMotion={reducedMotion} /> : null}
      {plansAnyYet(view) ? (
        <PlanBoard
          rows={view.rows}
          held={held}
          counts={view.counts}
          shown={shown}
          onShow={show}
          onOpen={(row) => { arriving.current = 'page'; plans.openPage(row); }}
          onNewIdea={({ currentTarget }) => goToBox(currentTarget)}
          arrive={arriveBoard}
          arriveRow={arriveRow}
          reducedMotion={reducedMotion}
        />
      ) : null}
      {ONBOARDING_GUIDE_ENABLED ? null : plansNoneYet(view) ? <PlansLine data-hub-plans-empty="">{PLANS.noPlansYet}</PlansLine> : null}
    </>
  );
}

function PlansBody({ plans, sheet, reducedMotion }) {
  const { view } = plans.read;
  const error = plans.read.error ?? plans.run.error;
  const notice = noticeStateOf(view);
  const mine = notice === NOTICE_STATES.DONE;
  return (
    <div data-hub-plans="" data-hub-plans-notice-state={notice} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <ReadError error={error} onRetry={plans.refresh} />
      {notice === NOTICE_STATES.NOT_READY ? <PlansLine data-hub-plans-not-ready="">{PLANS.notice.notReady}</PlansLine> : null}
      {notice === NOTICE_STATES.DUE ? ONBOARDING_GUIDE_ENABLED ? <GuidedNotice card={<NoticeCard onRead={sheet.open(PLANS_SHEETS.NOTICE)} />} sheet={sheet} reducedMotion={reducedMotion} /> : <NoticeCard onRead={sheet.open(PLANS_SHEETS.NOTICE)} /> : null}
      {mine && !plansLoaded(view) && !error ? <PlansLine role="status" data-hub-plans-loading="">{PLANS.loading}</PlansLine> : null}
      {mine && plansLoaded(view) ? <PlansWork plans={plans} sheet={sheet} reducedMotion={reducedMotion} /> : null}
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
          {tab === PLANS_TAB ? <PlansBody plans={plans} sheet={sheet} reducedMotion={reducedMotion} /> : <PilotPanel tab={tab} plans={plans} sections={sections} actions={actions} onSelectTab={onSelectTab} width={width} />}
        </motion.div>
      </div>
      {/* The card that opened it goes as the note is accepted, so the focus then goes to the panel. */}
      {sheet.sheet === PLANS_SHEETS.NOTICE ? <NoticeSheet plans={plans} phone={phone} onClose={onCloseSheet} opener={sheet.opener} fallbackFocus={panel.current} reducedMotion={reducedMotion} /> : null}
    </>
  );
}
