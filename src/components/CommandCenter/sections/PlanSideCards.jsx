// src/components/CommandCenter/sections/PlanSideCards.jsx
//
// The plan page, session 1 — THE TWO CARDS BESIDE THE CHART: what could go wrong, and Confidence. With no chart they stand side by side, and
// the page is whole without one. While the pattern plays, its steps take their place (sections/PlanPlayer.jsx).
//   - What could go wrong is the plan's own sentence. The next report is the picture's, and always says whose it is: it can be a related
//     company's. With a plain clause from the server (plain plan ideas, Part B, dark behind the server's switch) the card shows that, with its
//     capital and its full stop, and under it, small, what the agent watches for: the exact test as stored. With none it is today's card.
//   - Confidence is as the Plans tab built it: how much research is behind the plan, never the odds of a profit, never one number. Its
//     archetype half is drawn only when the plan has one.
// No effect, timer, listener or observer.

import React, { use } from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { bandAgentNameOf } from '../hub/bandModel';
import { PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { C, tint } from '../hub/hubStyle';
import { plainSentenceOf } from '../hub/planBoardModel';
import { HubAgentFormContext } from '../HubAgentForm';
import { Card } from '../HubParts';
import { EvidenceWords, PlanRing } from './PlanParts';

const heading = { margin: 0, fontSize: 13, fontWeight: 600 };
const small = { margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.45, textWrap: 'pretty' };

/**
 * @param {object} [p.report]  the picture's `plan.nextReport`, when there is a picture
 * @param {boolean} [p.inTab]  it is the Risks tab's own copy, not the card beside the chart
 * @param {string}  [p.plain]  the plan's test as a plain clause, when the server sent one; else the card is today's
 */
export function RiskCard({ wrongIf, plain = null, report = null, inTab = false }) {
  // The agent by its name, or the hub's own words for one without a name, small in the middle of a line.
  const agent = bandAgentNameOf(use(HubAgentFormContext)) ?? BOOK.named.agentFallback;
  const sentence = plainSentenceOf(plain);
  return (
    <Card {...(inTab ? { 'data-hub-plan-risk': 'wrongIf' } : { 'data-hub-plan-part': 'wrongIf' })} style={{ minWidth: 0, border: `1px solid ${tint('red', 0.32)}`, background: `linear-gradient(${tint('red', 0.12)}, ${tint('red', 0.04)}), ${C.surface}` }}>
      <h3 style={{ ...heading, color: C.ink2 }}>{PLANS.chart.risk}</h3>
      <div data-hub-plan-plain={sentence ? '' : undefined} style={{ margin: '6px 0 0', fontSize: 16, fontWeight: 600, lineHeight: 1.45, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{sentence ?? wrongIf}</div>
      <p style={{ ...small, fontSize: 13.5, color: C.ink2 }}>{PLANS.chart.riskMeans}</p>
      {sentence ? <p data-hub-plan-watches="" style={{ ...small, color: C.ink2, overflowWrap: 'anywhere' }}>{PLANS.chart.watches(agent, wrongIf)}</p> : null}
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
