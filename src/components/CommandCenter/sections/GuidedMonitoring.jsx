// src/components/CommandCenter/sections/GuidedMonitoring.jsx
//
// The onboarding guide, part 5 — WHERE THE PLANS YOU FOLLOW LIVE: the strip over the list in Monitoring (MonitoringSection.jsx), from "Show me
// where I see it" on the plan's page until the guide is finished. The list has a section of its own (the founder's decision of Dec 28, 2026), so
// what the strip says of it is said there, and Plans is the tab of today again as soon as the first plan is followed.
// No effect, timer, listener or observer.

import React from 'react';
import { HubButton } from '../HubParts';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { useGuide } from '../hub/guideContext';
import { GUIDE_PARTS } from '../hub/guideModel';
import { GuideStrip } from './GuideParts';
import { handsOn } from './PlanParts';

/** The row of the plan just followed takes the focus and comes on the screen (MonitoringSection.jsx). The strip over the list, which says where the player is, is then brought there with it. */
export const endInView = (row) => row.closest('[data-hub-plans]')?.querySelector('[data-hub-guide-strip]')?.scrollIntoView?.({ block: 'nearest' });

export default function GuideEnd() {
  const guide = useGuide();
  if (guide === null || !guide.visit.after?.end) return null;
  return (
    <div ref={handsOn} style={{ minWidth: 0 }}>
      <GuideStrip part={GUIDE_PARTS.FOLLOW} line={GUIDE.end.where}>
        <HubButton kind="primary" onPress={() => guide.change({ after: null })} data-hub-guide-finish="">{GUIDE.end.finish}</HubButton>
      </GuideStrip>
    </div>
  );
}
