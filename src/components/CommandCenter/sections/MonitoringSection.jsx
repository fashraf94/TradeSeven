// src/components/CommandCenter/sections/MonitoringSection.jsx
//
// Monitoring as its own section (the founder's decision and the design's answers of Dec 28, 2026): THE PLANS THE PLAYER FOLLOWS, each a row that
// opens in place (FollowedRows.jsx), where Ideas stood. It is drawn behind the same gate as Plans (PlansTab.jsx), so here the plans were read.
//   - With none followed it says so, and the way to Plans stands beside it. The rows say whether there are any, not the count: a plan that ended
//     keeps its row for some days, when the count is at 0 already. And a plan followed a moment ago, whose row the next read brings, is not none.
//   - ONE PLAN IS OPEN when the player arrives with none open: the first strained one, else the first. It takes no focus. Once the player has closed
//     one, none opens by itself until the hub is left (src/hooks/useHubPlans.js `monitoring.arrive`).
//   - What an open row leads to is on Plans, which is chosen for it: the plan's own page, and the box for a new idea. A followed plan's page that was
//     left open there is closed as the player comes here: its row is here, and Plans is for the others.
//   - THE FOCUS. A row asked for, on an Overview or back from its plan's page, takes it as it is drawn, and comes on the screen with what it opened.
//     One that is not in the list any more leaves the focus where the press put it: on the section's name.
// With the onboarding guide's switch on, the guide's last part stands over the list until it is finished (GuidedMonitoring.jsx).
// No effect, timer, listener or observer.

import React, { useCallback, useMemo } from 'react';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C } from '../hub/hubStyle';
import { isStrained } from '../hub/monitorModel';
import { BOARD_HALVES, rowIdOf } from '../hub/planBoardModel';
import { PLANS_TAB, followedRowsOf } from '../hub/plansTabs';
import { Card, HubButton } from '../HubParts';
import FollowedRows from './FollowedRows';
import GuideEnd, { endInView } from './GuidedMonitoring';
import { PlansLine } from './PlanParts';

function NoneFollowed({ onOpenPlans }) {
  return (
    <Card data-hub-monitoring-none="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <span style={{ flex: '1 1 220px', minWidth: 0, fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty' }}>{PLANS.pilot.noneFollowed}</span>
      <HubButton kind="accent" onPress={onOpenPlans} data-hub-open-plans="">{PLANS.pilot.openPlans}</HubButton>
    </Card>
  );
}

/**
 * @param {object} p.plans         the hub's plans scope, its plans read (HubPlansScope.jsx)
 * @param {function} p.onSelectTab  another section, by its id
 */
export default function MonitoringSection({ plans, onSelectTab }) {
  const { arriving, monitor, monitoring, page, closePage } = plans;
  const { view, error } = plans.read;
  const rows = useMemo(() => followedRowsOf(view), [view]);
  const isPageLeft = page?.kind === BOARD_HALVES.FOLLOWED;
  const arriveRow = useCallback((el) => {
    if (!el || arriving.current?.row !== el.dataset.hubPlanRow) return;
    arriving.current = null;
    el.focus({ preventScroll: true });
    // The whole open row where it fits. Where it does not, its head: the first can leave that over the top of a screen lower than the row.
    el.closest('[data-hub-followed-plan]').scrollIntoView?.({ block: 'nearest' });
    el.scrollIntoView?.({ block: 'nearest' });
    if (ONBOARDING_GUIDE_ENABLED) endInView(el);
  }, [arriving]);
  // The rows are given theirs before the list that holds them: a row still asked for was none of them.
  const arriveList = useCallback((el) => {
    if (!el) return;
    if (arriving.current?.row) arriving.current = null;
    if (isPageLeft) closePage();
    monitoring.arrive(rows.find(isStrained) ?? rows[0], view.rows.map(rowIdOf));
  }, [arriving, monitoring, rows, view, isPageLeft, closePage]);
  if (rows.length === 0) {
    // The plan that is open here, or whose page is on Plans, was among those to choose from when this was read: it was followed since, and the line
    // that a read failed stands above.
    const followed = [monitor?.id, page?.facts?.following === true ? page.id : null];
    if (view.rows.some((row) => followed.includes(rowIdOf(row)))) return error ? null : <PlansLine role="status" data-hub-plans-loading="">{PLANS.loading}</PlansLine>;
    return <NoneFollowed onOpenPlans={() => onSelectTab(PLANS_TAB)} />;
  }
  /** To Plans, for what was asked for there. */
  const to = (what) => {
    arriving.current = what;
    onSelectTab(PLANS_TAB);
  };
  return (
    <div ref={arriveList} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      {ONBOARDING_GUIDE_ENABLED ? <GuideEnd /> : null}
      <FollowedRows
        rows={rows}
        counts={view.counts}
        onOpenPlan={(row) => { to('page'); plans.openPage(row); }}
        onNewIdea={() => { to('box'); plans.closePage(); }}
        arriveRow={arriveRow}
      />
    </div>
  );
}
