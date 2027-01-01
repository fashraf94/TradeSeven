// src/components/CommandCenter/sections/PlansTab.jsx
//
// The Plans tab — THE PANEL OF THE TWO SECTIONS THAT READ THE PLAYER'S PLANS, Plans and Monitoring, and the frame a pilot player's other three
// panels sit in (sections/PilotSections.jsx). Drawn in place of the book layout's panel (BookLayout.jsx BookPanel) for a pilot player, and for
// those two for every player who has them; behind the form switch's literal, so with it off nothing here ships.
//
// THE GATE IS ONE, and both are drawn behind it, from the hub's one read (hub/hubBookRead.js HubPlansContext):
//   - before the note: one line while the server says it is not ready, else the card that opens it (NoticeSheet.jsx). Nothing else: until
//     it is accepted the server gives no list and takes no direction;
//   - after it, until the first answer that holds the player's plans: "Loading your plans.";
//   - over any of it, when the last read or the run failed: what the server said, or that the connection dropped, and Try again. The
//     last good answer stays under it.
// Monitoring then has the plans they follow (MonitoringSection.jsx). PLANS IS FOR FINDING NEW ONES (the founder's decision of Dec 28, 2026):
//   - the direction box (DirectionBox.jsx); the run in flight or the last one (RunPanel.jsx); one line that leads to the plans followed; and the
//     board of those to choose from (PlanBoard.jsx), or the empty line with no plan and no run. The board stays under a run: a run can wait a
//     day, and the plans are still theirs;
//   - one plan's own page in place of all these, once a row was tapped (PlanPage.jsx). The page of a plan they follow opens here too, and Back
//     from it leads to its row in Monitoring, open;
//   - under all but a plan's page, for a player with a book, what Ideas has for finding an idea (BookIdeas.jsx BookFinding).
// The ticks (hub/useRunTicks.js) are held here because two parts wait for them: the run, and the board, which holds a finished plan's row
// back until its box's last tick is lit.
// With the onboarding guide's switch on (src/config/onboardingGuideFlags.js) the guide's own parts stand where the note's card, the box and the
// run, and a plan's page do: GuideMeet.jsx, GuidedWork.jsx and GuidedPage.jsx, which draw today's parts themselves for a player whose guide is
// over. Each place asks that one literal, so with it off none of the guide ships and this tab is as it was.
// On the phone the Deploy strip steps aside in both (hub/plansTabs.js stripAsideCss): a style in the panel, so it goes with them.
// No effect, timer, listener or observer.

import React, { use, useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CONNECTIONS_MODE } from '../../../config/connectionsFlags';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { motionToken } from '../../../theme/motion';
import { HubPlansContext } from '../hub/hubBookRead';
import { CONNECTIONS_TAB_NAME, PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { C, MONO, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { BOARD_HALVES, rowIdOf } from '../hub/planBoardModel';
import { rowsHeldBack } from '../hub/planRunModel';
import { CONNECTIONS_TAB, MONITORING_TAB, NOTICE_STATES, PLANS_SHEETS, PLANS_TAB, isPlansSection, noticeStateOf, plansAnyYet, plansLoaded, plansNoneYet, stripAsideCss } from '../hub/plansTabs';
import useRunTicks from '../hub/useRunTicks';
import { Card, HubButton, HubLink, Label } from '../HubParts';
import NoticeSheet from '../NoticeSheet';
import DirectionBox, { fillerOf, goToBox } from './DirectionBox';
import { FollowingLine } from './FollowedShort';
import GuidedNotice from './GuideMeet';
import GuidedPage from './GuidedPage';
import GuidedWork from './GuidedWork';
import MonitoringSection from './MonitoringSection';
import { PilotPanel } from './PilotSections';
import PlanBoard from './PlanBoard';
import PlanPage from './PlanPage';
import { PlansLine, Unseen } from './PlanParts';
import RunPanel from './RunPanel';

/** Under 360 px the five words alone fill the phone's row. */
const COUNT_CSS = '@media (max-width: 359px) { [data-hub-plans-count] { display: none !important; } }';

/**
 * The size of the five names. They take more room than the four, so on a phone they are 12.5 px, and 12 px from 345 px down; in a tablet's panel,
 * whose row is the container (BookLayout.jsx BookTabRow), 12.5 px in its narrowest column and the desktop's 14 px from 400 px up. Measured in the
 * PC's own font and in Inter, the font the app names first.
 */
const nameSizeOf = (phone, compact) => (phone ? 'clamp(12px, 3.48vw, 12.5px)' : compact ? 'clamp(12.5px, 3.5cqi, 14px)' : 14);

/** One of the five in the row of sections, or of the six, whose row slides where they do not fit (hub/slidingRow.js): those keep their size. */
export function SectionName({ id, phone, compact, count, slides = false }) {
  return (
    <Label size={CONNECTIONS_MODE !== 'off' && slides ? phone ? 13.5 : 14 : nameSizeOf(phone, compact)} weight={600}>
      {CONNECTIONS_MODE !== 'off' && id === CONNECTIONS_TAB ? CONNECTIONS_TAB_NAME : id === MONITORING_TAB ? M.section.name : id === PLANS_TAB ? PLANS.tab : BOOK.tabs[id]}
      {id === PLANS_TAB ? <PlansCount n={count} /> : null}
    </Label>
  );
}

/** The count beside the tab's word: the server's number of plans to choose from. Nothing with none. Its margins keep it out of the line's
 *  height, so the word stays level with the other four. A screen reader hears it in words at every width, also where the number is not
 *  drawn: "Plans, 3 to choose from". */
function PlansCount({ n }) {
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

/** What the player picked on the board, until they do. */
const BOARD_AT_FIRST = /* @__PURE__ */ Object.freeze({ sort: 'confidence' });

/** The box, the run and the board; or one plan's page in their place. */
function PlansWork({ plans, sheet, onSelectTab, reducedMotion }) {
  const { view, endOf, landed } = plans.read;
  const { page } = plans;
  // Kept by the hook, so another tab does not lose what they picked.
  const [shown, setShown] = useState(() => plans.board.current ?? BOARD_AT_FIRST);
  const show = (next) => {
    plans.board.current = next;
    setShown(next);
  };
  // THE FOCUS, each way once. A plan asked for, here or in Monitoring (`arriving`): its page takes it as it opens, and not when the player only
  // comes back to this tab. Back: the row takes it, or the board's heading when that row has left. "Start a new idea" in Monitoring, and what comes
  // from Connections: the box does, from its own ref (DirectionBox.jsx). What was asked for is dropped as it is given, so a row that comes later takes nothing.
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
  }, []);
  // The rows are given theirs before the board that holds them: asked for still, it was none of them. The box is asked for still only where the
  // guide's own part stands in its place.
  const arriveBoard = useCallback((el) => {
    if (el && arriving.current === 'box') {
      arriving.current = null;
      goToBox(el);
      return;
    }
    if (!el || returning.current === null) return;
    returning.current = null;
    el.querySelector('[data-hub-plans-board-title]').focus({ preventScroll: true });
  }, [arriving]);
  const { queue, lit } = useRunTicks(view.run, { jump: plans.run.jump, reducedMotion });
  if (page) {
    const row = view.rows.find((r) => rowIdOf(r) === page.id) ?? page.row;
    const back = (event) => {
      if (page.kind === BOARD_HALVES.FOLLOWED) {
        // Its row is in Monitoring: also a plan followed on this very page, and one stopped on it. It is open there, and is not read again when it was.
        if (plans.monitor?.id !== page.id) plans.monitoring.open({ kind: page.kind, planId: page.id });
        arriving.current = { row: page.id };
        onSelectTab(MONITORING_TAB);
      } else if (plansAnyYet(view)) returning.current = page.id;
      else event.currentTarget.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
      plans.closePage();
    };
    return ONBOARDING_GUIDE_ENABLED
      ? <GuidedPage plans={plans} row={row} sheet={sheet} arrive={arrivePage} onBack={back} onOpen={(other) => { arriving.current = 'page'; plans.openPage(other); }} reducedMotion={reducedMotion} />
      : <PlanPage arrive={arrivePage} page={page} row={row} chart={page.chart} onRetryChart={plans.retryChart} onBack={back} onRetry={() => plans.openPage(row)} onFollow={plans.follow} onStop={plans.stopFollowing} />;
  }
  const held = rowsHeldBack(view.run, { queue, endOf, landed });
  return (
    <>
      {ONBOARDING_GUIDE_ENABLED ? <GuidedWork plans={plans} sheet={sheet} queue={queue} lit={lit} reducedMotion={reducedMotion} /> : <DirectionBox plans={plans} />}
      {ONBOARDING_GUIDE_ENABLED ? null : view.run ? <RunPanel plans={plans} queue={queue} lit={lit} paused={sheet.sheet !== null} onName={fillerOf(plans)} reducedMotion={reducedMotion} /> : null}
      {view.counts.following > 0 ? <FollowingLine n={view.counts.following} onOpen={() => onSelectTab(MONITORING_TAB)} /> : null}
      {plansAnyYet(view) ? (
        <PlanBoard
          rows={view.rows}
          held={held}
          counts={view.counts}
          shown={shown}
          onShow={show}
          onOpen={(row) => { arriving.current = 'page'; plans.openPage(row); }}
          arrive={arriveBoard}
          arriveRow={arriveRow}
          reducedMotion={reducedMotion}
        />
      ) : null}
      {ONBOARDING_GUIDE_ENABLED ? null : plansNoneYet(view) ? <PlansLine data-hub-plans-empty="">{PLANS.noPlansYet}</PlansLine> : null}
    </>
  );
}

/** The gate, and the section behind it. `finding`: a book player's own part of Plans, which asks nothing of the note or of the plans. */
function PlansBody({ tab, plans, finding, sheet, onSelectTab, reducedMotion }) {
  const { view } = plans.read;
  const error = plans.read.error ?? plans.run.error;
  const notice = noticeStateOf(view);
  const mine = notice === NOTICE_STATES.DONE;
  // Asked for, and not here as the section is drawn (the note's card stands in its place, a plan's page, or the plans are still loading): the box
  // takes the focus no more. Later it would pull the page to itself under the player's hands.
  const { arriving } = plans;
  const arrive = useCallback((el) => { if (el && arriving.current === 'box') arriving.current = null; }, [arriving]);
  return (
    <div ref={arrive} data-hub-plans={tab} data-hub-plans-notice-state={notice} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <ReadError error={error} onRetry={plans.refresh} />
      {notice === NOTICE_STATES.NOT_READY ? <PlansLine data-hub-plans-not-ready="">{PLANS.notice.notReady}</PlansLine> : null}
      {notice === NOTICE_STATES.DUE ? ONBOARDING_GUIDE_ENABLED ? <GuidedNotice card={<NoticeCard onRead={sheet.open(PLANS_SHEETS.NOTICE)} />} sheet={sheet} reducedMotion={reducedMotion} /> : <NoticeCard onRead={sheet.open(PLANS_SHEETS.NOTICE)} /> : null}
      {mine && !plansLoaded(view) && !error ? <PlansLine role="status" data-hub-plans-loading="">{PLANS.loading}</PlansLine> : null}
      {mine && plansLoaded(view) ? tab === MONITORING_TAB ? <MonitoringSection plans={plans} onSelectTab={onSelectTab} /> : <PlansWork plans={plans} sheet={sheet} onSelectTab={onSelectTab} reducedMotion={reducedMotion} /> : null}
      {finding && tab === PLANS_TAB && plans.page === null ? <div style={{ marginTop: 10, minWidth: 0 }}>{finding}</div> : null}
    </div>
  );
}

/**
 * The panel under the tab row: Plans, Monitoring, or one of a pilot player's other three. It keeps the book layout's own panel's marks (its
 * role, its ids, its tab stop, its fade), so everything that finds the panel by them finds this one.
 * @param {React.ReactNode} [p.finding]   what a player with a book has under the board on Plans (BookLayout.jsx findingOf); null for a pilot player
 */
export default function PlansPanel({ phone = false, tab, panelId, tabId, finding = null, sections, actions, sheet, onCloseSheet, onSelectTab, reducedMotion, width = null }) {
  const plans = use(HubPlansContext);
  const panel = useRef(null);
  return (
    <>
      {phone && isPlansSection(tab) ? <style data-hub-plans-strip="">{stripAsideCss()}</style> : null}
      <div ref={panel} role="tabpanel" tabIndex={0} id={panelId} aria-labelledby={tabId} data-hub-book-panel={tab}>
        <motion.div key={tab} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('smooth', { reducedMotion })}>
          {isPlansSection(tab) ? <PlansBody tab={tab} plans={plans} finding={finding} sheet={sheet} onSelectTab={onSelectTab} reducedMotion={reducedMotion} /> : <PilotPanel tab={tab} plans={plans} sections={sections} actions={actions} onSelectTab={onSelectTab} width={width} />}
        </motion.div>
      </div>
      {/* The card that opened it goes as the note is accepted, so the focus then goes to the panel. */}
      {sheet.sheet === PLANS_SHEETS.NOTICE ? <NoticeSheet plans={plans} phone={phone} onClose={onCloseSheet} opener={sheet.opener} fallbackFocus={panel.current} reducedMotion={reducedMotion} /> : null}
    </>
  );
}
