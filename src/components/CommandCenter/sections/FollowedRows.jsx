// src/components/CommandCenter/sections/FollowedRows.jsx
//
// Monitoring in tabs — THE PLANS THE PLAYER FOLLOWS, AS A LIST, and the open one under its own row (Monitoring.jsx). It stands in the section named
// for it (MonitoringSection.jsx; the founder's decision of Dec 28, 2026); the Overviews have a short row a plan that leads here (FollowedShort.jsx).
//   - A row says what the server sent for it: the company, the plan's test, the next check, the research's level with its counts, and the last
//     check. A fact that was not sent draws nothing. On a phone a row is the company and, on a line of its own, the last check.
//   - ONE ROW IS OPEN AT A TIME. Which one is the hook's (src/hooks/useHubPlans.js `monitor`), so it is still open when the player comes back from
//     another section. The row that was pressed keeps its place on the screen when an open one above it closes.
//   - The whole row is pressed, by one button laid over it. So its words are still read aloud one by one, and the button has a short name.
//   - Its last two cells come from the open panel once that was read: a row never says another check than what stands under it.
// No effect, timer, listener or observer: the width comes from the hub's own measuring part (hub/useHubWidth.js).

import React, { use, useCallback, useId, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { etMarketDate } from '../hub/activityDates';
import { HubPlansContext } from '../hub/hubBookRead';
import { C, HAIR, HAIR_2, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { formOf } from '../hub/monitorDrawings';
import { followingLineOf, nextCheckOf, patternLineOf, rowStateOf } from '../hub/monitorModel';
import { rowIdOf, stockOf, TEST_SHOWS, testLineOf, titledTestOf } from '../hub/planBoardModel';
import { useHubWidth } from '../hub/useHubWidth';
import { Icon } from '../HubParts';
import Monitoring from './Monitoring';
import { keepDots, StateDot } from './MonitorParts';
import { EvidenceWords, Unseen } from './PlanParts';

/** The five columns and the arrow's. The plan's whole test has the widest. */
const COLUMNS = 'minmax(0, 1.05fr) minmax(0, 1.95fr) minmax(0, 0.7fr) minmax(0, 1.05fr) minmax(0, 1.25fr) 18px';

/** A cell of a wide row. `said` is the whole of it in words, for a screen reader: it is not given the columns' names. */
function Cell({ said = null, isPlain = false, children }) {
  return (
    <div style={{ minWidth: 0, fontSize: 13.5, lineHeight: 1.4, color: C.ink2, overflowWrap: 'anywhere', textWrap: isPlain ? 'wrap' : 'pretty' }}>
      {said ? <><Unseen>{said}</Unseen><span aria-hidden="true">{children}</span></> : children}
    </div>
  );
}

/**
 * What would prove the idea wrong, by the one rule of every plan's row (hub/planBoardModel.js testLineOf; plain plan ideas, Part B): the stored test,
 * whole, or its plain clause where that keeps every number and day of it. A plain clause that leaves one out brings its own title, "What could
 * go wrong". That is this column's own name now (the founder's line of 30 Dec 2026), so the cell shows the sentence alone under it, and the
 * title is still read aloud whole: a screen reader is not given the columns' names.
 */
function RowTest({ row }) {
  const test = testLineOf(row);
  if (test === null) return <Cell />;
  const titled = test.shows === TEST_SHOWS.TITLED ? titledTestOf(test.clause) : null;
  return <Cell said={titled ?? M.rows.wrongIf(test.clause)}><span data-hub-followed-test="">{test.clause}</span></Cell>;
}

/** The company of a row, here and on an Overview: its symbol, and its short name when one was sent. */
export function RowCompany({ row }) {
  return (
    <div style={{ minWidth: 0, lineHeight: 1.35, overflowWrap: 'anywhere' }}>
      <strong style={{ fontSize: 15.5, fontWeight: 700, color: C.ink }}>{row.symbol}</strong>
      {row.name ? <>{' '}<span style={{ marginLeft: 3, fontSize: 13.5, color: C.ink3 }}>{stockOf(row)}</span></> : null}
    </div>
  );
}

/** What the last check found, after its dot. */
export function RowState({ line, dot, isPhone }) {
  if (line === null) return null;
  return <span data-hub-followed-state="" style={{ fontSize: isPhone ? 13 : undefined, lineHeight: 1.4, color: C.ink2 }}><StateDot state={dot} style={{ marginRight: 7, verticalAlign: 1 }} />{keepDots(line)}</span>;
}

/**
 * What the archetype's pattern is doing on the row's stock, here and on an Overview: one line under the row's cells, on a grid row of its own.
 * @param {string} p.line          the line, as hub/monitorModel.js patternLineOf made it
 * @param {number|string} p.column the grid columns it lies over
 * @param {number} p.row           its grid row
 */
export function RowPattern({ line, column, row }) {
  return <div data-hub-followed-pattern="" style={{ minWidth: 0, gridColumn: column, gridRow: row, fontSize: 12.5, lineHeight: 1.4, color: C.ink3, overflowWrap: 'anywhere' }}>{line}</div>;
}

function WideCells({ row, check, state }) {
  const next = nextCheckOf(check);
  return (
    <>
      <RowTest row={row} />
      <Cell said={next && check.next.day ? M.head.next(next) : null}>{next ? <span data-hub-followed-next="">{next}</span> : null}</Cell>
      <Cell><Unseen>{M.rows.columns.research}</Unseen>{' '}<EvidenceWords row={row} /></Cell>
      {/* As much as fits on the first line, so a second one begins after the middle dot and not with it. */}
      <Cell isPlain>{state}</Cell>
    </>
  );
}

function FollowedRow({ row, form, width, today, monitor, monitoring, onPress, arriveRow, arriveOpen, onOpenPlan, onNewIdea, reducedMotion }) {
  const region = useId();
  const keys = useRef(null);
  const isOpen = monitor !== null;
  const panel = monitor?.panel ?? null;
  const stock = stockOf(row);
  const { isPhone } = form;
  const state = <RowState {...rowStateOf(row, panel)} isPhone={isPhone} />;
  // An open row on a phone says its last check in the head right under this line. One whose panel did not come still says it here.
  const stateBelow = isPhone && !(isOpen && monitor.status !== 'error');
  // The pattern's line, under the cells: null with its switch off and for a plan that has ended, and then every style below is as it was.
  const pattern = patternLineOf(row, panel);
  return (
    // The arrow keys move the slides from anywhere in the open row, its own button too.
    <li onKeyDown={isOpen ? (event) => keys.current?.(event) : undefined} data-hub-followed-plan={rowIdOf(row)} style={{ listStyle: 'none', minWidth: 0 }}>
      <div
        data-hub-followed-row={isOpen ? 'open' : 'closed'}
        style={{
          position: 'relative', display: 'grid', gridTemplateColumns: isPhone ? 'minmax(0, 1fr) 18px' : COLUMNS, gap: isPhone ? '2px 10px' : pattern === null ? 14 : '2px 14px', alignItems: 'center', alignContent: 'center',
          minHeight: isPhone ? (isOpen ? 46 : 58) : 56, padding: isPhone ? '9px 12px' : '11px 16px',
          borderStyle: 'solid', borderWidth: 1, borderColor: isOpen ? `${HAIR_2} ${HAIR_2} transparent` : `${HAIR} transparent transparent`, borderRadius: isOpen ? '18px 18px 0 0' : 0, background: isOpen ? C.raised : undefined,
        }}
      >
        <RowCompany row={row} />
        {isPhone ? null : <WideCells row={row} check={panel ? panel.check : row.check} state={state} />}
        <motion.span aria-hidden="true" initial={false} animate={{ rotate: isOpen ? 180 : 0 }} transition={motionToken('snappy', { reducedMotion })} style={{ display: 'flex', color: C.ink3, gridColumn: isPhone ? 2 : undefined, gridRow: isPhone ? (pattern !== null && stateBelow ? '1 / 4' : '1 / 3') : undefined }}><Icon name="chevD" size={18} /></motion.span>
        {stateBelow ? <div style={{ minWidth: 0, gridColumn: 1, gridRow: 2 }}>{state}</div> : null}
        {pattern === null ? null : <RowPattern line={pattern} column={isPhone ? 1 : '1 / 6'} row={stateBelow ? 3 : 2} />}
        <button
          ref={arriveRow} type="button" onClick={onPress} aria-expanded={isOpen} aria-controls={isOpen ? region : undefined} aria-label={isOpen ? M.spoken.close(stock) : M.spoken.open(stock)} data-hub-plan-row={rowIdOf(row)} data-hub-inset-focus=""
          style={{ appearance: 'none', font: 'inherit', position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 'none', borderRadius: isOpen ? '17px 17px 0 0' : 6, background: 'transparent', cursor: 'pointer' }}
        />
      </div>
      {/* The room under an open row is this part's own, so it goes with it: a style that changes comes a frame late under reduced motion. */}
      {isOpen ? <div ref={arriveOpen} style={{ paddingBottom: 14 }}><Monitoring keys={keys} id={region} row={row} monitor={monitor} monitoring={monitoring} width={width} today={today} onOpenPlan={() => onOpenPlan(row)} onNewIdea={onNewIdea} /></div> : null}
    </li>
  );
}

/** What the list scrolls in: the hub's own pane on a phone, else the page. */
function scrollerOf(el) {
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
    if (at.scrollHeight > at.clientHeight && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return document.scrollingElement;
}

/** A closed row under a mouse. */
const hoverCss = () => `@media (hover: hover) { [data-hub-followed-row="closed"]:hover { background: ${tint('scrim', 0.025)}; } }`;

/**
 * @param {object[]} p.rows          the followed plans' rows, in the server's order: at least one
 * @param {object} p.counts          the server's own: how many are followed, and how many can be
 * @param {function} p.onOpenPlan    a plan's own page, by its row
 * @param {function} p.onNewIdea     the box where a direction is given
 * @param {function} p.arriveRow     the ref of every row's button, for the focus of a row that was asked for (MonitoringSection.jsx)
 */
export default function FollowedRows({ rows, counts, onOpenPlan, onNewIdea, arriveRow }) {
  const { monitor, monitoring } = use(HubPlansContext);
  const reducedMotion = useReducedMotion() === true;
  const titleId = useId();
  const list = useRef(null);
  const width = useHubWidth(list) || null;
  const form = formOf(width);
  const today = etMarketDate(Date.now());
  // Where the row that was pressed stood on the screen. An open one above it closes in the same moment, and all that is under it moves up.
  const pressed = useRef(null);
  const pressOf = (row, isOpen) => ({ currentTarget: el }) => {
    if (isOpen) { monitoring.close(); return; }
    pressed.current = { el, top: el.getBoundingClientRect().top };
    monitoring.open(row);
  };
  const arriveOpen = useCallback((el) => {
    const was = pressed.current;
    if (!el || was === null) return;
    pressed.current = null;
    const moved = was.el.getBoundingClientRect().top - was.top;
    if (moved !== 0) scrollerOf(el)?.scrollBy?.({ top: moved, behavior: 'instant' });
  }, []);
  return (
    <section ref={list} aria-labelledby={titleId} data-hub-followed="" style={{ minWidth: 0 }}>
      <style>{hoverCss()}</style>
      <h2 id={titleId} data-hub-followed-count="" style={{ margin: '0 0 6px', minHeight: 36, display: 'flex', alignItems: 'center', fontSize: 15.5, fontWeight: 600, lineHeight: 1.35, color: C.ink }}>{followingLineOf(counts)}</h2>
      {form.isPhone ? null : (
        <div aria-hidden="true" data-hub-followed-columns="" style={{ display: 'grid', gridTemplateColumns: COLUMNS, gap: 14, padding: '0 17px 7px', fontSize: 12, lineHeight: 1.35, color: C.ink3 }}>
          {['plan', 'wrong', 'next', 'research', 'last'].map((column) => <span key={column} style={{ minWidth: 0 }}>{M.rows.columns[column]}</span>)}
        </div>
      )}
      <ul style={{ margin: 0, padding: 0 }}>
        {rows.map((row) => {
          const mine = monitor !== null && monitor.id === row.planId ? monitor : null;
          return <FollowedRow key={rowIdOf(row)} row={row} form={form} width={width} today={today} monitor={mine} monitoring={monitoring} onPress={pressOf(row, mine !== null)} arriveRow={arriveRow} arriveOpen={arriveOpen} onOpenPlan={onOpenPlan} onNewIdea={onNewIdea} reducedMotion={reducedMotion} />;
        })}
      </ul>
    </section>
  );
}

