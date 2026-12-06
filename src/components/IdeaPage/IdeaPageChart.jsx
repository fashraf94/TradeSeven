// src/components/IdeaPage/IdeaPageChart.jsx
//
// THE IDEA'S PAGE, slice I2 — the chart block (spec §4 items 3 and 4; the design's R9ChartBlock, R9Key, R9Chart,
// R9Legend and R9Pin): the key, the chart with its pins, the three dates and the legend.
//
// THE CHART (spec RP-7; IC-7, IC-12). An SVG with the model's fixed box (ideaPageModel.js CHART_BOX) as its viewBox, its
// width the block's and its height from the box's proportions, so it never measures itself. Every position is the
// model's: chartGeometry for the lines and points, pinGeometry for the pins. The x scale is the model's, `i` from 0 (the
// entry session's own close) to `sessions`. A run of one final point is drawn as a dot (IB-25); a point that isn't final
// is drawn hollow on the zero level, with no line to or from it (RP-6).
//
// THE PINS (IC-7). Each is an HTML button over the chart, at its position as a share of the box: left x ÷ width, top
// y ÷ height. Its hit area is 44 × 44 px around the design's mark; its name is the pin's fact; it is pressed when selected.
// The tab order is the list's. Each button holds its own mark, lifted above every button's box, the selected one on top:
// a tap on a mark chooses the pin whose mark is drawn on top there, and a tap on the rest of a box chooses the latest
// pin in the list whose box is there. Choosing a pin never lifts its box over its neighbours'. Nothing is spread or
// measured, so pins on neighbouring sessions overlap (the build report says where, and which part of each a tap reaches).
//
// THE TEXT FORM (IC-8; RP-15). The SVG and the drawn key, dates and level label are hidden from assistive technology. Their
// words are the view's own, in a list out of sight: the key's two lines, the three dates, the level's label and each pin's
// fact.
//
// COLOUR (IC-10). The book's tokens, set through `style` in the SVG; the lines in ink tones; the key's figures in their
// own sign's colour (RP-5).
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import React from 'react';
import { CHART_BOX, chartGeometry, pinGeometry } from './ideaPageModel';
import { IB, signColor } from '../PracticeField/ideaBookStyle';
import { PinMark } from './IdeaPageParts';
import { UNSEEN } from './ideaPageStyle';

const BOX = CHART_BOX;
/** A share of the box's width or height, as a CSS percent. */
const across = (x) => `${(x / BOX.width) * 100}%`;
const down = (y) => `${(y / BOX.height) * 100}%`;
/** A run of points as a path. */
const pathOf = (run) => run.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
/** Strokes keep their width in px whatever the chart's size. */
const STROKE = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

/** One line of the key: its sample stroke, its name and its figure (the design's R9Key item). */
function KeyItem({ figure, dashed }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
      <svg width="22" height="6" viewBox="0 0 22 6" aria-hidden="true" style={{ display: 'block', flexShrink: 0, width: 22, height: 6 }}>
        <line x1="1" x2="21" y1="3" y2="3" style={{ stroke: dashed ? IB.ink2 : IB.ink, strokeWidth: dashed ? 1.6 : 2.2, strokeDasharray: dashed ? '5 4' : 'none', strokeLinecap: 'round' }} />
      </svg>
      <span>{figure.label}</span>
      <span data-ip-figure="" style={{ color: signColor(figure.dir), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{figure.text}</span>
    </span>
  );
}

/** The lines, the level, the review date's edge, the hollow points and the selected pin's guide: the SVG itself. */
function ChartDrawing({ g, guide, pinsAt }) {
  const lastIdea = g.idea.length ? g.idea[g.idea.length - 1] : null;
  const lastContext = g.context.length ? g.context[g.context.length - 1] : null;
  // The idea's line ends in a dot on its last final close, unless a pin sits on that close (the design's R9Chart).
  const end = lastIdea && lastIdea.length > 1 ? lastIdea[lastIdea.length - 1] : null;
  const endPin = end !== null && pinsAt.some((p) => Math.abs(p.x - end.x) < 0.01);
  return (
    <svg viewBox={`0 0 ${BOX.width} ${BOX.height}`} aria-hidden="true" focusable="false" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}>
      <line x1="0" x2={BOX.width} y1={g.zeroY} y2={g.zeroY} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeOpacity: 0.45, strokeWidth: 1 }} />
      <line x1={g.endX} x2={g.endX} y1="6" y2={BOX.height} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeWidth: 1, strokeDasharray: '2 4' }} />
      {g.line ? <line x1="0" x2={BOX.width} y1={g.line.y} y2={g.line.y} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeWidth: 1.2, strokeDasharray: '1 4', strokeLinecap: 'round' }} /> : null}
      {guide ? <line x1={guide.x} x2={guide.x} y1={guide.y + 14} y2={BOX.height} vectorEffect="non-scaling-stroke" style={{ stroke: IB.teal, strokeOpacity: 0.55, strokeWidth: 1 }} /> : null}
      {g.context.map((run, k) => (run.length > 1
        ? <path key={`c${k}`} d={pathOf(run)} vectorEffect="non-scaling-stroke" style={{ ...STROKE, stroke: IB.ink2, strokeWidth: 1.6, strokeDasharray: '5 4' }} />
        : <circle key={`c${k}`} data-ip-dot="context" cx={run[0].x} cy={run[0].y} r="2.4" style={{ fill: IB.ink2 }} />))}
      {g.idea.map((run, k) => (run.length > 1
        ? <path key={`i${k}`} d={pathOf(run)} vectorEffect="non-scaling-stroke" style={{ ...STROKE, stroke: IB.ink, strokeWidth: 2.2 }} />
        : <circle key={`i${k}`} data-ip-dot="idea" cx={run[0].x} cy={run[0].y} r="3" style={{ fill: IB.ink }} />))}
      {lastContext && lastContext.length > 1 ? <circle cx={lastContext[lastContext.length - 1].x} cy={lastContext[lastContext.length - 1].y} r="3" vectorEffect="non-scaling-stroke" style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1.6 }} /> : null}
      {end !== null && !endPin ? <circle data-ip-end="" cx={end.x} cy={end.y} r="3.4" style={{ fill: IB.ink }} /> : null}
      {g.hollow.map((p) => <circle key={`h${p.i}`} data-ip-hollow={p.i} cx={p.x} cy={p.y} r="3.4" vectorEffect="non-scaling-stroke" style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1.4 }} />)}
    </svg>
  );
}

/**
 * The chart block: the key, the chart with its pins and the level's label, the three dates, the legend, and the chart's
 * text form. `selected` is the selected pin's place in `pins` (−1 for none); `onSelect(k)` selects pin k.
 */
export default function ChartBlock({ chart, pins, legend, selected, onSelect }) {
  const g = chartGeometry(chart);
  const at = pinGeometry(pins, chart);
  const guide = selected >= 0 ? at[selected] : null;
  const dates = { fontSize: 11, lineHeight: 1.3, color: IB.ink2, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
  const todayAt = (g.todayX / BOX.width) * 100;
  // The today date sits under the last close. In the first half of the sessions it shares the row with the other two,
  // starting a little before the close; later it would meet the review date, so it takes a second line of its own and
  // ends a little past the close.
  const late = todayAt > 50;
  const todayPlace = late
    ? { top: '1.3em', right: 'max(0px, calc(100% - var(--ip-today) - 1.6em))' }
    : { top: 0, left: 'min(calc(100% - 15em), max(4em, calc(var(--ip-today) - 1.6em)))' };
  return (
    <div data-ip-part="chart" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ip-chart-gap)', minWidth: 0 }}>
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '2px 16px', fontSize: 'var(--ip-key)', lineHeight: 1.35, color: IB.ink2 }}>
        <KeyItem figure={chart.key.idea} dashed={false} />
        <KeyItem figure={chart.key.context} dashed />
      </div>
      <div data-ip-plot="" style={{ position: 'relative', width: '100%', aspectRatio: `${BOX.width} / ${BOX.height}` }}>
        <ChartDrawing g={g} guide={guide} pinsAt={at} />
        {chart.line ? (
          <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: down(g.line.y), marginTop: -15, fontSize: 10, lineHeight: '12px', color: IB.ink2, whiteSpace: 'nowrap' }}>{chart.line.label}</span>
        ) : null}
        {pins.map((pin, k) => (
          <button
            key={`b${k}`}
            type="button"
            className="ip-pin"
            data-ip-pin={k}
            aria-label={pin.fact}
            aria-pressed={k === selected}
            onClick={() => onSelect(k)}
            style={{
              appearance: 'none', border: 'none', background: 'transparent', margin: '-22px 0 0 -22px', padding: 0, color: 'inherit',
              font: 'inherit', cursor: 'pointer', WebkitTapHighlightColor: 'transparent', boxSizing: 'border-box',
              position: 'absolute', left: across(at[k].x), top: down(at[k].y), width: 44, height: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <span aria-hidden="true" data-ip-mark-for={k} style={{ position: 'relative', display: 'flex', zIndex: k === selected ? 2 : 1 }}>
              <PinMark kind={pin.kind} size={k === selected ? 24 : 22} selected={k === selected} />
            </span>
          </button>
        ))}
      </div>
      <div aria-hidden="true" data-ip-dates="" style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', paddingBottom: late ? '1.3em' : 0, ...dates }}>
        <span>{chart.labels.entry}</span>
        <span data-ip-today="" style={{ '--ip-today': `${todayAt.toFixed(2)}%`, position: 'absolute', ...todayPlace, color: IB.ink, fontWeight: 600 }}>{chart.labels.today}</span>
        <span>{chart.labels.review}</span>
      </div>
      {legend.length ? (
        <div data-ip-part="legend" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--ip-legend-gap)', fontSize: 10.5, lineHeight: 1.35, color: IB.ink2 }}>
          {legend.map((e) => (
            <span key={e.kind} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
              <PinMark kind={e.kind} size={11} flat />
              <span>{e.text}</span>
            </span>
          ))}
        </div>
      ) : null}
      <ul data-ip-text-form="" role="list" style={{ ...UNSEEN, listStyle: 'none' }}>
        <li><span style={{ display: 'block' }}>{chart.key.idea.label}</span><span style={{ display: 'block' }}>{chart.key.idea.text}</span></li>
        <li><span style={{ display: 'block' }}>{chart.key.context.label}</span><span style={{ display: 'block' }}>{chart.key.context.text}</span></li>
        <li>{chart.labels.entry}</li>
        <li>{chart.labels.today}</li>
        <li>{chart.labels.review}</li>
        {chart.line ? <li>{chart.line.label}</li> : null}
        {pins.map((pin, k) => <li key={`f${k}`}>{pin.fact}</li>)}
      </ul>
    </div>
  );
}
