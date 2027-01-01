// src/components/CommandCenter/sections/FollowedShort.jsx
//
// Monitoring as its own section — WHAT LEADS THERE (the founder's decision and the design's answers of Dec 28, 2026): the short rows on both
// Overviews, and the one line Plans keeps of the plans followed.
//   - One short row a plan. Wide: the company; the last check after its dot; "Next check {day}". On a phone the company, and the last check on a
//     line of its own. No column names, no test and no research level: those are in Monitoring.
//   - NOTHING OPENS HERE, so the arrow points to the right. A press opens that plan in Monitoring and chooses the section, and the row there takes
//     the focus (MonitoringSection.jsx). A plan that is open there already stays as it is, and is not read again.
//   - What a row says of the last check comes from the open plan's panel once that was read, as the list's own rows do (FollowedRows.jsx): the
//     Overview and Monitoring never say two checks of one plan.
//   - Under those, while its switch is on, one line of what the archetype's pattern is doing on the plan's stock, as the list's own rows say it.
//   - The whole row is pressed, by one button laid over it. So its words are still read aloud one by one, and the button has a short name.
// No effect, timer, listener or observer: the width comes from the hub's own measuring part (hub/useHubWidth.js).

import React, { use, useId, useRef } from 'react';
import { HubPlansContext } from '../hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { formOf } from '../hub/monitorDrawings';
import { followingLineOf, nextCheckOf, patternLineOf, rowStateOf } from '../hub/monitorModel';
import { rowIdOf, stockOf } from '../hub/planBoardModel';
import { followedRowsOf } from '../hub/plansTabs';
import { useHubWidth } from '../hub/useHubWidth';
import { HubButton, Icon, useHubComposition } from '../HubParts';
import { RowCompany, RowPattern, RowState } from './FollowedRows';

/** "Open Monitoring", with its arrow. */
function OpenMonitoring({ onPress }) {
  return (
    <HubButton kind="ghost" small onPress={onPress} data-hub-open-monitoring="" style={{ padding: '0 4px 0 8px', color: C.teal }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 14 }}>{M.section.open}<Icon name="chevR" size={16} weight={2} /></span>
    </HubButton>
  );
}

/** The one line Plans keeps, over its board. Drawn only while a plan is followed. */
export function FollowingLine({ n, onOpen }) {
  const phone = useHubComposition() === 'phone';
  return (
    <div data-hub-following-line="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0 12px', margin: phone ? '0 0 2px' : '2px 0 6px', padding: phone ? '2px 8px 2px 14px' : '5px 8px 5px 18px', borderRadius: 12, background: tint('teal', 0.055), fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: C.ink }}>
      <span>{PLANS.pilot.following(n)}</span>
      <OpenMonitoring onPress={onOpen} />
    </div>
  );
}

const WIDE = 'minmax(0, 1.2fr) minmax(0, 1.3fr) minmax(0, 0.9fr) 18px';

function ShortRow({ row, panel, isPhone, isFirst, onPress }) {
  const { next } = (panel ? panel.check : row.check) ?? {};
  const said = nextCheckOf({ next });
  const cell = { minWidth: 0, fontSize: 13.5, lineHeight: 1.4, color: C.ink2, overflowWrap: 'anywhere' };
  // The pattern's line, under the cells: null with its switch off and for a plan that has ended, and then every style below is as it was.
  const pattern = patternLineOf(row, panel);
  return (
    <li style={{ listStyle: 'none', minWidth: 0 }}>
      <div
        data-hub-short-row=""
        style={{
          position: 'relative', display: 'grid', gridTemplateColumns: isPhone ? 'minmax(0, 1fr) 18px' : WIDE, gap: isPhone ? '1px 10px' : pattern === null ? 14 : '2px 14px', alignItems: 'center', alignContent: 'center',
          minHeight: isPhone ? 58 : 52, padding: isPhone ? '9px 8px' : '9px 14px', borderTop: isFirst ? 'none' : `1px solid ${HAIR}`,
        }}
      >
        <RowCompany row={row} />
        <div style={{ ...cell, gridColumn: isPhone ? 1 : undefined, gridRow: isPhone ? 2 : undefined }}><RowState {...rowStateOf(row, panel)} isPhone={isPhone} /></div>
        {isPhone ? null : <div style={cell}>{said ? <span data-hub-short-next="">{next.day ? M.head.next(said) : said}</span> : null}</div>}
        <span aria-hidden="true" style={{ display: 'flex', color: C.ink3, gridColumn: isPhone ? 2 : undefined, gridRow: isPhone ? (pattern === null ? '1 / 3' : '1 / 4') : undefined }}><Icon name="chevR" size={18} /></span>
        {pattern === null ? null : <RowPattern line={pattern} column={isPhone ? 1 : '1 / 4'} row={isPhone ? 3 : 2} />}
        <button
          type="button" onClick={onPress} aria-label={M.spoken.open(stockOf(row))} data-hub-short={rowIdOf(row)} data-hub-inset-focus=""
          style={{ appearance: 'none', font: 'inherit', position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 'none', borderRadius: 8, background: 'transparent', cursor: 'pointer' }}
        />
      </div>
    </li>
  );
}

/** A row under a mouse. */
const hoverCss = () => `@media (hover: hover) { [data-hub-short-row]:hover { background: ${tint('scrim', 0.025)}; } }`;

/** The list, which comes with its rows: it is measured as it comes, and over a book the plans are often read after the Overview was drawn. */
function ShortList({ plans, rows, onOpenMonitoring }) {
  const titleId = useId();
  const list = useRef(null);
  const { isPhone } = formOf(useHubWidth(list) || null);
  const { monitor, monitoring, arriving } = plans;
  const openOf = (row) => () => {
    if (monitor?.id !== row.planId) monitoring.open(row);
    arriving.current = { row: rowIdOf(row) };
    onOpenMonitoring();
  };
  return (
    <section ref={list} aria-labelledby={titleId} data-hub-followed-short="" style={{ minWidth: 0 }}>
      <style>{hoverCss()}</style>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0 12px', minHeight: 36, marginBottom: 6 }}>
        <h2 id={titleId} data-hub-followed-count="" style={{ margin: 0, fontSize: 15.5, fontWeight: 600, lineHeight: 1.35, color: C.ink }}>{followingLineOf(plans.read.view.counts)}</h2>
        <OpenMonitoring onPress={onOpenMonitoring} />
      </div>
      <ul style={{ margin: 0, padding: 0 }}>
        {rows.map((row, i) => <ShortRow key={rowIdOf(row)} row={row} panel={monitor?.id === row.planId ? monitor.panel : null} isPhone={isPhone} isFirst={i === 0} onPress={openOf(row)} />)}
      </ul>
    </section>
  );
}

/**
 * The plans followed, on an Overview; nothing with none.
 * @param {function} p.onOpenMonitoring   chooses the section
 */
export default function OverviewFollowed({ onOpenMonitoring }) {
  const plans = use(HubPlansContext);
  const rows = followedRowsOf(plans?.read.view ?? null);
  return rows.length === 0 ? null : <ShortList plans={plans} rows={rows} onOpenMonitoring={onOpenMonitoring} />;
}
