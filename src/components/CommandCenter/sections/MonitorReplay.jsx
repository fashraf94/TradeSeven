// src/components/CommandCenter/sections/MonitorReplay.jsx
//
// Monitoring in tabs — THE REPLAY OF A PATTERN, behind the third answer of the last check. One chart in three views: the day the player followed,
// with the pattern's steps; the days since, with then and now side by side; and the next hurdles, as a ladder beside the chart.
//   - What it says is hub/replayModel.js's, from what the server sent; where a thing stands is hub/replayDrawings.js's. Without a first night the
//     days since stand alone, and the sentence says why.
//   - IT PLAYS as it opens, on the plan page's one clock (hub/usePlanPlay.js): the candles come on, each step lights, the days since come, and the
//     levels take their turn. A pause keeps its place. A step, a view or a level the player picks stops the play and is shown finished; the button
//     then plays it from the start. Leaving the slide pauses it (`ref`).
//   - With reduced motion nothing plays: it opens on its first view, finished, and the button goes on by one step at a time.
//   - What it says is read aloud after a press, not while the play goes from one sentence to the next.
//   - The archetype is the one the plan was followed with. No archetype is named here, and every label that was sent stands by the heading.
// No effect, timer, listener or observer.

import React, { useCallback, useImperativeHandle, useMemo, useState } from 'react';
import { cssVar } from '../../../theme/cssTokens';
import { formatHubMarketDate } from '../hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M, MONITOR_DRAFTS as D } from '../hub/monitorCopy';
import { followedDayOf, shortDay } from '../hub/monitorModel';
import { companyOf, stockOf } from '../hub/planBoardModel';
import { lineOf } from '../hub/planChartModel';
import { edgeWordsOf, FIELD, followWordOf, ladderOf, levelsOn, namesOn, REPLAY_LEAST, replayPlacesOf, roomOf, wordSizeOf } from '../hub/replayDrawings';
import { allLinesOf, linesAt, playOfReplay, replayFrameAt, replayMomentOf, replayOf, restingFrameOf, thenAndNowOf, VIEW, viewsOf } from '../hub/replayModel';
import usePlanPlay from '../hub/usePlanPlay';
import { Label, LoadingLine } from '../HubParts';
import { Act, arriveHere, companyColor, DayAlone, Dot, Drawing, Line, Mark, Over, Reading, Sign, Slide } from './MonitorParts';
import { Candles } from './PlanChart';
import { Unseen } from './PlanParts';

// ── the head: three views, the one button, the way back ─────────────────────

function Round({ form, word, onPress, children, ...rest }) {
  const size = form.isNarrow ? 36 : form.isPhone ? 40 : 38;
  return <button type="button" aria-label={word} onClick={onPress} {...rest} style={{ appearance: 'none', cursor: 'pointer', width: size, height: size, flexShrink: 0, padding: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `1px solid ${HAIR_2}`, background: 'transparent', color: C.ink }}>{children}</button>;
}

/** The way back to the three answers. As the replay opens without a play button yet, it takes the focus. */
const Back = ({ form, onClose, ...rest }) => <Round form={form} word={D.backToAnswers} onPress={onClose} data-hub-replay-back="" {...rest}><Mark name="cross" size={18} weight={2.2} /></Round>;

function Views({ model, form, view, onPick }) {
  const words = form.isPhone ? { then: shortDay(model.night), now: M.replay.nowShort, next: M.replay.views.next } : M.replay.views;
  return (
    <div style={{ display: 'flex', gap: form.isNarrow ? 1 : 2, padding: form.isNarrow ? 2 : 3, borderRadius: 99, background: tint('scrim', 0.06), marginRight: form.isPhone ? 'auto' : 0 }}>
      {viewsOf(model).map((id) => {
        const isOn = id === view;
        return (
          <button key={id} type="button" aria-pressed={isOn} onClick={() => onPick({ view: id })} data-hub-replay-view={id} style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', minHeight: form.isPhone ? 36 : 32, padding: form.isNarrow ? '0 6px' : form.isPhone || form.width < 924 ? '0 10px' : '0 13px', border: 'none', borderRadius: 99, background: isOn ? C.gold : 'transparent', color: isOn ? C.bg : C.ink2 }}>
            <Label size={form.isNarrow ? 12 : 13} weight={600} style={{ whiteSpace: 'nowrap' }}>{form.isPhone && id === VIEW.THEN ? <><Unseen>{M.replay.views.then}</Unseen> {words.then}</> : words[id]}</Label>
          </button>
        );
      })}
    </div>
  );
}

// ── the chart ───────────────────────────────────────────────────────────────

const small = (form) => ({ fontSize: wordSizeOf(form), lineHeight: '15px', fontWeight: 600, whiteSpace: 'nowrap', padding: '0 4px', background: C.surface, fontVariantNumeric: 'tabular-nums' });
/** The follow's violet, light enough for a small word on this ground. */
const followColor = () => `color-mix(in srgb, ${cssVar('purple')} 55%, ${C.ink})`;
const levelColor = (code) => ({ target: C.pos, stop: C.neg, sma50: C.ink2, report: companyColor() }[code] ?? C.gold);

/** The names of the two averages' lines, with a piece of each. */
function LineNames({ names, form }) {
  const piece = (i) => <span aria-hidden="true" style={{ width: form.isPhone ? 11 : 16, marginLeft: i ? (form.isPhone ? 4 : 8) : 0, borderTop: `2px ${i ? 'dashed' : 'solid'} ${tint(i ? 'ink-2' : 'gold', 1)}` }} />;
  return <span style={{ position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'center', gap: form.isPhone ? 4 : 6, ...small(form), padding: 0, fontWeight: 500, color: C.ink2 }}>{names.map((name, i) => <React.Fragment key={name}>{piece(i)}{name}</React.Fragment>)}</span>;
}

/** Where a step was read on its candle: a full ring when it holds, a broken one when it does not. */
function Ring({ step, x, y, isLit }) {
  return <span data-hub-replay-ring={step.number} style={{ position: 'absolute', left: `${x / 10}%`, top: `${y / 10}%`, width: 24, height: 24, margin: '-12px 0 0 -12px', borderRadius: '50%', border: `2px ${step.holds ? 'solid' : 'dashed'} ${tint(step.holds ? 'gold' : 'ink-2', 1)}`, opacity: isLit ? 1 : 0.6, boxShadow: isLit ? `0 0 0 6px ${tint(step.holds ? 'gold' : 'ink-2', 0.2)}` : 'none' }} />;
}

/** @param {object} p.moment  what is on: the view, how many days, the lit step and the chosen level (hub/replayModel.js replayFrameAt) */
function Chart({ model, places, form, room, moment, name }) {
  const { days, now, steps } = model;
  const { view, shown, step, level } = moment;
  const { x, y, follow, last, before, since } = places;
  const [isThen, isNext, isAll] = [view === VIEW.THEN, view === VIEW.NEXT, shown >= days.length];
  const on = Math.max(0, Math.min(shown - places.from, before.candles.length));
  const levels = levelsOn(model, moment);
  const chosen = isNext ? model.levels.find((one) => one.code === level && one.value !== null) ?? null : null;
  const isPriced = isAll && !isThen && now.close.value !== null;
  const words = edgeWordsOf(model, places, moment, room).filter((one) => isAll || ['target', 'stop'].includes(one.id));
  const averages = isPriced && !isNext ? ['sma20', 'sma50'].filter((key) => now[key].value !== null) : [];
  const names = namesOn(model, form, view);
  const own = followWordOf(model, places, form, view, room);
  const tones = { pos: C.pos, neg: C.neg, gold: C.gold, ink: C.ink, ink2: C.ink2 };
  const end = isThen ? model.follow : days.length - 1;
  const flat = (key, value, from, isOn) => <Line key={key} d={`M${from} ${y(value)}H${FIELD.width}`} color={levelColor(key)} width={isOn ? 1.8 : 1.4} dash="6 5" opacity={isOn ? 1 : 0.5} />;
  return (
    <div role="img" aria-label={PLANS.chart.label(name, end - places.from + 1, formatHubMarketDate(days[end].date))} data-hub-replay-chart={view} data-hub-replay-shown={shown} style={{ position: 'relative', minWidth: 0, minHeight: 0 }}>
      <Drawing {...FIELD}>
        <Line d={`M${follow} 0V${FIELD.height}`} color={cssVar('purple')} width={1.4} dash="3 4" opacity={on < before.candles.length ? 0.3 : 0.75} />
        <g opacity={isThen || !model.hasThen ? 1 : 0.34}><Candles chart={before} shown={on} /></g>
        <Candles chart={since} shown={Math.max(0, shown - places.from - before.candles.length)} />
        <Line d={lineOf(places.slow, on)} color={C.ink2} width={2} dash="5 5" />
        <Line d={lineOf(places.fast, on)} color={C.gold} width={2} />
        {levels.target ? flat('target', levels.target.value, follow, true) : null}
        {levels.stop ? flat('stop', levels.stop.value, follow, true) : null}
        {isNext ? model.levels.filter((one) => one.value !== null && !['target', 'stop'].includes(one.code)).map((one) => flat(one.code, one.value, last, one === chosen)) : null}
        {chosen && isPriced ? <Line d={`M${last} ${y(now.close.value)}V${y(chosen.value)}`} color={C.ink} width={2} /> : null}
        {averages.map((key) => <Line key={key} d={`M${FIELD.width - (11 / room.width) * FIELD.width} ${y(now[key].value)}H${FIELD.width}`} color={levelColor(key)} width={3} />)}
        {isPriced ? <><Dot x={last} y={y(now.close.value)} r={7.5} color={C.ink} /><Dot x={last} y={y(now.close.value)} r={5.5} color={C.surface} /><Dot x={last} y={y(now.close.value)} r={3.5} color={C.ink} /></> : null}
      </Drawing>
      {isThen ? steps.slice(0, step + 1).filter((one) => one.ring !== null && one.at >= places.from && one.at < shown).map((one) => <Ring key={one.number} step={one} x={x(one.at)} y={y(days[one.at][one.ring])} isLit={one === steps[step]} />) : null}
      {names ? <LineNames names={names.names} form={form} /> : null}
      <Over drawing={FIELD} x={own.right ?? own.left} y={own.isLow ? FIELD.height : 0} by={own.isLow ? -15 : 0} isBefore={own.right !== null} isAfter={own.right === null} data-hub-replay-follow="" style={{ ...small(form), color: followColor() }}>
        {own.word}{own.day ? <span style={{ marginLeft: 6, fontWeight: 500, color: C.ink2 }}>{own.day}</span> : null}
      </Over>
      {words.map((one) => <Over key={one.id} drawing={FIELD} x={one.x} y={one.y} by={one.by - 7.5} isBefore={one.id !== 'now'} isAfter={one.id === 'now'} data-hub-replay-word={one.id} style={{ ...small(form), color: tones[one.tone] }}>{one.text}</Over>)}
    </div>
  );
}

// ── beside the chart ────────────────────────────────────────────────────────

/** The pattern's steps: each says whether it holds from the moment it lights. On a phone a step is its circle alone. */
function Steps({ steps, form, lit, onPick }) {
  const size = form.isPhone ? 28 : 22;
  return (
    <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', minHeight: 0, gap: form.isNarrow ? 2 : form.isPhone ? 4 : 3, ...(form.isPhone ? { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gridAutoRows: 44 } : { gridAutoRows: 'minmax(0, 1fr)', height: '100%' }) }}>
      {steps.map((one, i) => {
        const [isLit, isReached] = [i === lit, i <= lit];
        const state = isReached ? one.holds : null;
        const edge = state === true ? tint('gold', 1) : state === false ? tint('amber', 1) : tint('scrim', 0.22);
        return (
          <li key={one.number} style={{ minWidth: 0, minHeight: 0 }}>
            <button
              type="button" aria-pressed={isLit} aria-label={[PLANS.chart.step(one.number, one.heading), state === null ? null : state ? PLANS.chart.holds : PLANS.chart.doesNotHold].filter(Boolean).join(' ')} onClick={() => onPick({ view: VIEW.THEN, step: i })} data-hub-replay-step={one.number} data-hub-replay-holds={state === null ? undefined : String(state)}
              style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: form.isPhone ? 'center' : 'flex-start', gap: 10, padding: form.isPhone ? 0 : '2px 10px', border: 'none', borderRadius: 10, textAlign: 'left', background: isLit ? tint('gold', 0.13) : 'transparent', color: isReached ? C.ink : C.ink3 }}
            >
              <span aria-hidden="true" style={{ flexShrink: 0, width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: form.isPhone ? 13 : 12, fontWeight: 600, lineHeight: 1, border: `1.5px solid ${edge}`, background: state === true ? C.gold : 'transparent', color: state === true ? C.bg : state === false ? cssVar('amber') : 'inherit' }}>
                {state === null ? one.number : <Mark name={state ? 'check' : 'cross'} size={form.isPhone ? 15 : 13} weight={3} />}
              </span>
              {form.isPhone ? null : <Label size={13.5} weight={600} style={{ minWidth: 0, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{one.heading}</Label>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** A cell of the table: the server's own text, or a mark for whether it holds. What is not there does not stand as loud as a price. */
function Cell({ cell }) {
  if (cell === null) return null;
  if (cell.isMissing) return <span style={{ display: 'inline-block', fontSize: 11.5, fontWeight: 500, lineHeight: 1.15, color: C.ink3 }}>{cell.text}</span>;
  if (cell.text !== undefined) return cell.text;
  return <span role="img" aria-label={cell.holds ? PLANS.chart.holds : PLANS.chart.doesNotHold} data-hub-replay-mark={String(cell.holds)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', verticalAlign: 'middle', background: tint(cell.holds ? 'emerald' : 'red', 0.18), color: cell.holds ? C.pos : C.neg }}><Mark name={cell.holds ? 'check' : 'cross'} size={12} weight={3} /></span>;
}

const [ACROSS, DOWN] = ['col', 'row'];

/** The two nights side by side. On a phone a night is a row, and the ways to the stop and the target stand in the third view alone. */
function ThenAndNow({ model, form }) {
  const all = thenAndNowOf(model);
  const nights = [{ id: 'then', day: shortDay(model.night) }, { id: 'now', day: shortDay(model.tonight) }];
  // Tonight's side is not there at all when none of its numbers could be read.
  const own = nights.filter(({ id }) => all.some((one) => one[id] !== null));
  const rule = { borderTop: `1px solid ${HAIR}` };
  const air = form.isPhone ? '0 3px' : 0;
  const head = { padding: form.isPhone ? '0 3px 3px' : 0, fontSize: form.isPhone ? 11.5 : 12, fontWeight: 600, lineHeight: 1.2, textAlign: 'center', verticalAlign: 'bottom', color: C.ink3 };
  const cell = { padding: air, textAlign: 'center', fontWeight: 600, color: C.ink, ...rule };
  const side = { padding: form.isPhone ? '0 3px 0 0' : 0, textAlign: 'left', fontWeight: 500, color: C.ink2, ...rule };
  const table = { width: '100%', height: form.isPhone ? 'auto' : '100%', borderCollapse: 'collapse', fontSize: form.isPhone ? 12.5 : 13, lineHeight: 1.25, fontVariantNumeric: 'tabular-nums' };
  if (form.isPhone) {
    const rows = all.filter((one) => one.short !== null);
    return (
      <table data-hub-replay-table="" style={table}>
        <thead><tr><td />{rows.map((one) => <th key={one.id} scope={ACROSS} style={head}>{one.short}</th>)}</tr></thead>
        <tbody>{own.map(({ id, day }) => <tr key={id}><th scope={DOWN} style={{ ...side, whiteSpace: 'nowrap' }}>{day}</th>{rows.map((one) => <td key={one.id} style={{ ...cell, height: 25 }}><Cell cell={one[id]} /></td>)}</tr>)}</tbody>
      </table>
    );
  }
  return (
    <table data-hub-replay-table="" style={table}>
      <thead><tr><td />{own.map(({ id, day }) => <th key={id} scope={ACROSS} style={head}>{day}</th>)}</tr></thead>
      <tbody>{all.map((one) => <tr key={one.id}><th scope={DOWN} style={side}>{one.name}</th>{own.map(({ id }) => <td key={id} style={{ ...cell, width: id === 'then' ? 84 : 62 }}><Cell cell={one[id]} /></td>)}</tr>)}</tbody>
    </table>
  );
}

/** One level: its place among the hurdles, or a mark once the price has passed it; its name; its price, struck through when it was passed. */
function Chip({ row, ladder, form, isChosen, onPick, style }) {
  const { code, name, text, level } = row;
  const isBroken = code === 'stop';
  const passed = { stop: M.replay.broken, target: M.replay.reached }[code] ?? M.replay.passed;
  const size = form.isPhone ? 12 : 13;
  return (
    <button
      type="button" aria-pressed={isChosen} onClick={() => onPick({ view: VIEW.NEXT, level: code })} data-hub-replay-level={code}
      style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'absolute', left: ladder.wire, right: 0, transform: 'translateY(-50%)', height: ladder.chip, display: 'flex', alignItems: 'center', gap: form.isPhone ? 5 : 8, padding: form.isPhone ? '0 7px 0 5px' : '0 10px 0 6px', borderRadius: 9, border: `1px solid ${isChosen ? tint('scrim', 0.85) : HAIR_2}`, background: isChosen ? C.raised : C.surface, color: isChosen ? C.ink : C.ink2, textAlign: 'left', whiteSpace: 'nowrap', ...style }}
    >
      <span aria-hidden="true" style={{ flexShrink: 0, width: form.isPhone ? 18 : 19, height: form.isPhone ? 18 : 19, borderRadius: code === 'report' ? 5 : '50%', display: 'grid', placeItems: 'center', fontSize: 11.5, fontWeight: 700, lineHeight: 1, background: levelColor(code), color: C.bg }}>{level.isPassed ? <Mark name={isBroken ? 'cross' : 'check'} size={13} weight={3.4} /> : level.number}</span>
      <Label size={size} weight={500} style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</Label>
      {level.isPassed ? <Unseen>{passed}</Unseen> : null}
      <Label size={size} weight={700} style={{ color: C.ink, fontVariantNumeric: 'tabular-nums', textDecoration: level.isPassed ? 'line-through' : 'none' }}>{text}</Label>
    </button>
  );
}

/** The levels from the highest to the lowest with tonight's price among them, a wire from each to its height on the chart, and the report. */
function Ladder({ ladder, form, chosen, hasChart, onPick }) {
  const { rows, report, wire, chip } = ladder;
  const size = form.isPhone ? 12 : 13;
  return (
    <div data-hub-replay-ladder="" style={{ position: 'relative', minWidth: 0, minHeight: 0, ...(hasChart ? null : { width: '100%', maxWidth: 360, justifySelf: 'center' }) }}>
      {hasChart ? (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: wire, height: '100%', display: 'block', overflow: 'visible' }}>
          {rows.map((row) => <Line key={row.code} d={`M0 ${row.y}L100 ${row.at}`} color={row.code === chosen ? C.ink : tint('scrim', 0.2)} width={row.code === chosen ? 1.8 : 1.2} />)}
        </svg>
      ) : null}
      {rows.map((row) => (row.level === null ? (
        <span key={row.code} data-hub-replay-now="" style={{ position: 'absolute', left: wire, right: 0, top: `${row.at}%`, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: form.isPhone ? 5 : 8, padding: form.isPhone ? '0 8px 0 9px' : '0 11px 0 11px', whiteSpace: 'nowrap', color: C.ink }}>
          <span aria-hidden="true" style={{ flexShrink: 0, width: 11, height: 11, marginRight: 4, borderRadius: '50%', background: C.ink }} />
          <Label size={size} weight={700} style={{ flex: '1 1 auto' }}>{row.name}</Label>
          <Label size={size} weight={700} style={{ fontVariantNumeric: 'tabular-nums' }}>{row.text}</Label>
        </span>
      ) : <Chip key={row.code} row={row} ladder={ladder} form={form} isChosen={row.code === chosen} onPick={onPick} style={{ top: `${row.at}%` }} />))}
      {report ? <Chip row={report} ladder={ladder} form={form} isChosen={chosen === 'report'} onPick={onPick} style={{ top: rows.length > 0 ? `calc(100% - ${chip / 2}px)` : '50%' }} /> : null}
    </div>
  );
}

// ── the replay ──────────────────────────────────────────────────────────────

/** It takes the focus as it comes, but only from the replay itself or from nowhere: never from what the player went on to. */
function arriveIfHere(el) {
  const slide = el?.closest('[data-hub-monitor-slide]');
  if (slide && (slide.contains(document.activeElement) || document.activeElement === document.body)) arriveHere(el);
}

function Ready({ ref, replay, row, panel, form, holds, reducedMotion, onClose }) {
  const { price } = panel;
  const tonight = panel.pattern?.now ?? null;
  const [stock, followed] = [stockOf(row), followedDayOf(panel)];
  const model = useMemo(() => replayOf({ replay, price, pattern: tonight, followed, stock }), [replay, price, tonight, followed, stock]);
  const places = useMemo(() => replayPlacesOf(model, form), [model, form]);
  const ladder = useMemo(() => ladderOf(model, places, form), [model, places, form]);
  const all = useMemo(() => allLinesOf(model), [model]);
  const play = useMemo(() => playOfReplay(model, places?.from ?? 0), [model, places]);
  const clock = usePlanPlay(play, { reducedMotion, frameAt: replayFrameAt, momentOf: replayMomentOf });
  const [first] = viewsOf(model);
  // What the player picked is over the play's own moment, until the next press of its button.
  const [picked, setPicked] = useState(reducedMotion ? { view: first, isFirst: true } : null);
  const moment = picked ? restingFrameOf(play, picked) : clock.frame ?? restingFrameOf(play, { view: first });
  const { view } = moment;

  // As it opens: the whole slide comes into view, and the play starts, once.
  const opens = useCallback((el) => {
    if (!el) return;
    el.closest('[role="tabpanel"]')?.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion ? 'instant' : 'smooth' });
    if (!reducedMotion) clock.press();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useImperativeHandle(ref, () => () => { if (clock.running) clock.press(); });

  const pick = (next) => { clock.rewind(); setPicked(next); };
  const isOver = picked !== null || !clock.open || clock.frame.ended;
  const presses = () => {
    setPicked(null);
    if (reducedMotion) clock.seek(isOver ? 0 : clock.frame.lit + 1); else clock.press();
  };
  const word = clock.running ? PLANS.chart.pause : picked?.isFirst ? PLANS.chart.play : isOver ? PLANS.chart.again : PLANS.chart.resume;

  const room = roomOf(model, form, view, ladder);
  const isNext = view === VIEW.NEXT;
  const side = isNext ? <Ladder ladder={ladder} form={form} chosen={moment.level} hasChart={places !== null} onPick={pick} /> : !model.hasThen ? null : view === VIEW.THEN ? <Steps steps={model.steps} form={form} lit={moment.step} onPick={pick} /> : <ThenAndNow model={model} form={form} />;
  const isUnder = form.isPhone && !isNext;
  const beside = isNext ? { gridTemplateColumns: places ? `minmax(0, 1fr) ${ladder.width}px` : 'minmax(0, 1fr)' } : side === null || isUnder ? { gridTemplateColumns: 'minmax(0, 1fr)' } : { gridTemplateColumns: 'minmax(0, 1fr) 300px', columnGap: 22 };
  return (
    <Slide
      form={form} title={model.title} labels={model.labels} size={form.isNarrow ? 15 : form.width < 924 ? 16 : 18} least={REPLAY_LEAST} holds={holds}
      beside={(
        <div ref={opens} data-hub-replay={clock.running ? 'plays' : 'rests'} style={{ display: 'flex', alignItems: 'center', gap: form.isNarrow ? 4 : 8, flex: form.isPhone ? '1 0 100%' : 'none', minWidth: 0 }}>
          <Views model={model} form={form} view={view} onPick={pick} />
          <Round form={form} word={word} onPress={presses} ref={arriveIfHere} data-hub-replay-play=""><Sign name={clock.running ? 'pause' : 'play'} size={18} /></Round>
          <Back form={form} onClose={onClose} />
        </div>
      )}
      picture={(
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateRows: side !== null && isUnder ? 'minmax(0, 1fr) auto' : 'minmax(0, 1fr)', rowGap: 8, ...beside }}>
          {places ? <Chart model={model} places={places} form={form} room={room} moment={moment} name={companyOf(row)} /> : isNext ? null : <DayAlone day={followed} form={form} />}
          {side}
        </div>
      )}
    >
      <Reading form={form} lines={linesAt(model, moment)} all={all} isStill={clock.running} />
    </Slide>
  );
}

/**
 * @param {object} p.ref        takes what pauses a running play, for when the player leaves the slide
 * @param {object} p.monitor    the hook's open row, whose `replay` was asked for on the button
 * @param {object|null} p.holds what the slide under it holds its height by, so the row keeps it while the replay is open
 * @param {function} p.onClose  back to the three answers
 */
export default function MonitorReplay({ ref, monitor, monitoring, onClose, ...rest }) {
  const { status, replay } = monitor.replay;
  if (status === 'ready') return <Ready ref={ref} replay={replay} onClose={onClose} {...rest} />;
  const { form, holds } = rest;
  return (
    <Slide
      form={form} title={M.replay.open} labels={[]} least={REPLAY_LEAST} holds={holds} beside={<Back form={form} onClose={onClose} ref={arriveHere} />}
      picture={status === 'loading' ? <div data-hub-replay="waits"><LoadingLine>{PLANS.chart.loading}</LoadingLine></div> : null}
    >
      {status === 'loading' ? null : (
        <div role="alert" data-hub-replay={status}>
          <Reading form={form} lines={[{ lead: null, text: status === 'refused' ? D.replayNotShown : D.notLoaded }]}>
            {status === 'error' ? <Act form={form} word={PLANS.retry} onPress={monitoring.replay} data-hub-monitor-act="retry" style={{ flex: 'none' }} /> : null}
          </Reading>
        </div>
      )}
    </Slide>
  );
}
