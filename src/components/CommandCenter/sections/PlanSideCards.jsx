// src/components/CommandCenter/sections/PlanSideCards.jsx
//
// The plan page, session 1 — THE TWO CARDS BESIDE THE CHART: what could go wrong, and Confidence. With no chart they stand side by side, and
// the page is whole without one. While the pattern plays, its steps take their place (sections/PlanPlayer.jsx).
//   - What could go wrong is the plan's own sentence. The next report is the picture's, and always says whose it is: it can be a related
//     company's.
//   - Confidence is as the Plans tab built it: how much research is behind the plan, never the odds of a profit, never one number. Its
//     archetype half is drawn only when the plan has one.
// No effect, timer, listener or observer.

import React from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, tint } from '../hub/hubStyle';
import { Card } from '../HubParts';
import { EvidenceWords, PlanRing } from './PlanParts';

const heading = { margin: 0, fontSize: 13, fontWeight: 600 };
const small = { margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.45, textWrap: 'pretty' };

/**
 * @param {object} [p.report]  the picture's `plan.nextReport`, when there is a picture
 * @param {boolean} [p.inTab]  it is the Risks tab's own copy, not the card beside the chart
 */
export function RiskCard({ wrongIf, report = null, inTab = false }) {
  return (
    <Card {...(inTab ? { 'data-hub-plan-risk': 'wrongIf' } : { 'data-hub-plan-part': 'wrongIf' })} style={{ minWidth: 0, border: `1px solid ${tint('red', 0.32)}`, background: `linear-gradient(${tint('red', 0.12)}, ${tint('red', 0.04)}), ${C.surface}` }}>
      <h3 style={{ ...heading, color: C.ink2 }}>{PLANS.chart.risk}</h3>
      <div style={{ margin: '6px 0 0', fontSize: 16, fontWeight: 600, lineHeight: 1.45, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{wrongIf}</div>
      <p style={{ ...small, fontSize: 13.5, color: C.ink2 }}>{PLANS.chart.riskMeans}</p>
      {report?.date && report.symbol ? <p data-hub-plan-report="" style={{ ...small, color: C.ink2 }}>{PLANS.chart.reports(report.symbol, formatHubMarketDate(report.date))}</p> : null}
    </Card>
  );
}

export function ConfidenceCard({ row }) {
  return (
    <Card accent="teal" style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
      <PlanRing evidence={row.evidence} archetype={row.archetype} size={96} />
      <div style={{ minWidth: 0 }}>
        <h3 style={{ ...heading, color: C.ink2 }}>{PLANS.board.sorts.confidence}</h3>
        <EvidenceWords row={row} />
        <p data-hub-plan-confidence="" style={{ ...small, color: C.ink2 }}>{PLANS.board.confidence}</p>
      </div>
    </Card>
  );
}
