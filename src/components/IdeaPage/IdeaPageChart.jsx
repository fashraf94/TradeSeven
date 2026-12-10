// src/components/IdeaPage/IdeaPageChart.jsx
//
// THE IDEA'S PAGE, slice I2 — the chart block (spec §4 items 3 and 4; the design's R9ChartBlock, R9Key, R9Chart,
// R9Legend and R9Pin): the key, the chart with its pins, the three dates and the legend; below the legend on a phone, a
// link to the chosen pin's panel (Amendment D, IE-9).
//
// THE KEY (Amendment D, IE-1). The idea's and the comparison's figures, and after them, when the view dates them, the
// key's date ("As of 16 Nov"): the figures are then the last final close's, not today's. The date is the view's own word,
// in the key's size and the book's second ink.
//
// THE CHART (spec RP-7; IC-7, IC-12). The plot keeps the model's fixed box (ideaPageModel.js CHART_BOX): its width the
// block's and its height from the box's proportions, so it never measures itself. Every position is the model's:
// chartGeometry for the lines and points, the pins spread along the idea's line (below). The x scale is the model's, `i`
// from 0 (the entry session's own close) to `sessions`. It is drawn in three layers, each over the last:
//   - where a pin is chosen, its span and its guide (Amendment D, IE-6), an SVG with no box of its own, as the points'
//     is: the span a short teal bar on the plot's foot, from the pin's first session to its second (pinGeometry's fromX
//     and toX), or a tick one session wide, centred on its session, where the two are one; and the guide a hairline from
//     a set gap under the pin's mark, where it is drawn, down to the middle of its span. Where the spread did not move
//     the pin the guide is upright; where it did, it slants back to the span;
//   - the lines, an SVG with the box as its viewBox: the zero level, the review date's edge, the idea's level and the
//     two lines, their strokes in px whatever the chart's size;
//   - the points, an SVG with no box of its own, so its units are px: each point at its place as a share of the plot,
//     its size the design's in px at every width, set by the page's measures (ideaPageStyle.js; Amendment C, ID-19).
// A run of one final point is drawn as a dot (IB-25); a point that isn't final is drawn on the zero level as a small
// dashed ring, with no line to or from it (RP-6; Amendment C, ID-9).
//
// THE PINS (IC-7; Amendment C, ID-4). Each is an HTML button over the chart, at its place as a share of the box: left
// x ÷ width, top y ÷ height. The places are spread along the idea's line (ideaPageSpread.js), so no two pins stand closer
// than 30 of the box's units; the button moves with its mark, and the chosen pin's guide runs from where it is drawn to
// the span of sessions it belongs to.
// Its hit area is 44 × 44 px around the design's mark; its name is the pin's fact, and its kind's legend entry describes
// it (ID-17); it is pressed when selected. The tab order is the list's. Each button holds its own mark, lifted above every
// button's box, the selected one on top: a tap on a mark chooses the pin whose mark is drawn on top there, and a tap on
// the rest of a box chooses the latest pin in the list whose box is there. Choosing a pin never lifts its box over its
// neighbours'. Nothing is measured (the build report says which part of each button a tap reaches).
//
// THE TEXT FORM (IC-8; RP-15). The SVG and the drawn key, dates and level label are hidden from assistive technology. Their
// words are the view's own, in a list out of sight: the key's two lines and its date, the three dates, the level's label
// and each pin's fact.
//
// THE LINK TO THE PANEL (Amendment D, IE-9). Below 900 px the chosen pin's panel stands below the names and "Last
// night", so a tap on a pin changes what is out of sight. Under the legend, a link whose words are the chosen pin's own
// fact leads to the panel: an anchor to the panel's id within the page (IdeaPage.jsx gives the id). It moves nothing
// itself: no effect, scroll or timer. The page's rules draw it below 900 px, on the narrow and the phone layouts
// (Amendment E, IF-4; ideaPageStyle.js). Its tap area is 44 px tall, by padding round its one line of 12.5 px at 1.4
// (IF-5); its name stays the pin's fact.
//
// COLOUR (IC-10). The book's tokens, set through `style` in the SVG; the lines in ink tones; the key's figures in their
// own sign's colour (RP-5).
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import React, { useId } from 'react';
import { CHART_BOX, chartGeometry, pinGeometry } from './ideaPageModel';
import { spreadPins } from './ideaPageSpread';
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

/** The plot's layers, laid over each other: the whole plot. */
const LAYER = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible' };

/** The level, the review date's edge and the two lines: the SVG with the box as its viewBox. */
function ChartLines({ g }) {
  return (
    <svg viewBox={`0 0 ${BOX.width} ${BOX.height}`} aria-hidden="true" focusable="false" style={{ ...LAYER, display: 'block' }}>
      <line x1="0" x2={BOX.width} y1={g.zeroY} y2={g.zeroY} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeOpacity: 0.45, strokeWidth: 1 }} />
      <line x1={g.endX} x2={g.endX} y1="6" y2={BOX.height} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeWidth: 1, strokeDasharray: '2 4' }} />
      {g.line ? <line x1="0" x2={BOX.width} y1={g.line.y} y2={g.line.y} vectorEffect="non-scaling-stroke" style={{ stroke: IB.ink3, strokeWidth: 1.2, strokeDasharray: '1 4', strokeLinecap: 'round' }} /> : null}
      {g.context.map((run, k) => (run.length > 1 ? <path key={`c${k}`} d={pathOf(run)} vectorEffect="non-scaling-stroke" style={{ ...STROKE, stroke: IB.ink2, strokeWidth: 1.6, strokeDasharray: '5 4' }} /> : null))}
      {g.idea.map((run, k) => (run.length > 1 ? <path key={`i${k}`} d={pathOf(run)} vectorEffect="non-scaling-stroke" style={{ ...STROKE, stroke: IB.ink, strokeWidth: 2.2 }} /> : null))}
    </svg>
  );
}

/**
 * The points: the SVG with no box of its own, so its units are px. Each point's place is a share of the plot; its size
 * is the phone's in its own `r`, and the page's measure for each width in a rule (ideaPageStyle.js). A lone final point
 * is a dot; the comparison's line ends in a ring; the idea's line ends in a dot unless a pin sits on that close; a point
 * that isn't final is a dashed ring, smaller than the comparison's, of four dashes whatever its size. That ring's own `r`
 * is the narrowest page's size, not the phone's, so where a browser does not read `r` from a rule its rings still never
 * touch.
 */
function ChartPoints({ g, end }) {
  const lastContext = g.context.length ? g.context[g.context.length - 1] : null;
  const ring = lastContext && lastContext.length > 1 ? lastContext[lastContext.length - 1] : null;
  return (
    <svg aria-hidden="true" focusable="false" data-ip-points="" style={LAYER}>
      {g.context.map((run, k) => (run.length > 1 ? null : <circle key={`c${k}`} data-ip-dot="context" data-ip-fill="ink" cx={across(run[0].x)} cy={down(run[0].y)} r="2.4" style={{ fill: IB.ink2 }} />))}
      {g.idea.map((run, k) => (run.length > 1 ? null : <circle key={`i${k}`} data-ip-dot="idea" data-ip-fill="ink" cx={across(run[0].x)} cy={down(run[0].y)} r="3" style={{ fill: IB.ink }} />))}
      {ring ? <circle data-ip-context-end="" data-ip-fill="ground" cx={across(ring.x)} cy={down(ring.y)} r="3" style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1.6 }} /> : null}
      {end ? <circle data-ip-end="" data-ip-fill="ink" cx={across(end.x)} cy={down(end.y)} r="3.4" style={{ fill: IB.ink }} /> : null}
      {g.hollow.map((p) => <circle key={`h${p.i}`} data-ip-hollow={p.i} data-ip-fill="ground" cx={across(p.x)} cy={down(p.y)} r="1.5" pathLength="8" style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1, strokeDasharray: '1 1' }} />)}
    </svg>
  );
}

/**
 * The chart block: the key, the chart with its pins and the level's label, the three dates, the legend, the link to the
 * chosen pin's panel, and the chart's text form. `selected` is the selected pin's place in `pins` (−1 for none);
 * `onSelect(k)` selects pin k; `panel` is the pin panel's id.
 */
export default function ChartBlock({ chart, pins, legend, selected, onSelect, panel }) {
  const g = chartGeometry(chart);
  // Each pin where it is drawn, spread along the idea's line: its button, its mark and its guide stand there.
  const at = spreadPins(pins, chart);
  const chosen = selected >= 0 ? pins[selected] : null;
  const guide = chosen ? at[selected] : null;
  // The chosen pin's span, in the model's own places (IE-6): from its first session to its second, or, where the two are
  // one, half a session either side of it. The span's middle is the model's own x for the pin.
  const [span] = chosen ? pinGeometry([chosen.from === chosen.to ? { from: chosen.from - 0.5, to: chosen.to + 0.5 } : chosen], chart) : [];
  // The idea's line ends in a dot on its last final close, unless a pin sits on that close where the model puts it,
  // before any spread (the design's R9Chart: a pin's own session against the line's last).
  const lastIdea = g.idea.length ? g.idea[g.idea.length - 1] : null;
  const last = lastIdea && lastIdea.length > 1 ? lastIdea[lastIdea.length - 1] : null;
  const end = last !== null && !pinGeometry(pins, chart).some((p) => Math.abs(p.x - last.x) < 0.01) ? last : null;
  // Each legend entry's id, from one id for the block: a pin's button is described by its kind's entry (ID-17). The reader
  // sends the pins only with one legend entry for each kind among them (C-10).
  const legendId = useId();
  const entryOf = (kind) => `${legendId}-${kind}`;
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
        {chart.key.asOf !== null ? <span data-ip-as-of="" style={{ color: IB.ink2, whiteSpace: 'nowrap' }}>{chart.key.asOf}</span> : null}
      </div>
      <div data-ip-plot="" style={{ position: 'relative', width: '100%', aspectRatio: `${BOX.width} / ${BOX.height}` }}>
        {guide ? (
          <svg aria-hidden="true" focusable="false" data-ip-pin-span-layer="" style={LAYER}>
            <line
              data-ip-guide=""
              x1={across(guide.x)} y1={down(guide.y)} x2={across(span.x)} y2="100%"
              style={{ stroke: IB.teal, strokeWidth: 1, strokeDasharray: '0 var(--ip-guide-gap) 100000', opacity: 0.55 }}
            />
            <line data-ip-span="" x1={across(span.fromX)} x2={across(span.toX)} y1="100%" y2="100%" style={{ stroke: IB.teal, strokeWidth: 3 }} />
          </svg>
        ) : null}
        <ChartLines g={g} />
        <ChartPoints g={g} end={end} />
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
            aria-describedby={entryOf(pin.kind)}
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
            <span key={e.kind} id={entryOf(e.kind)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
              <PinMark kind={e.kind} size={11} flat />
              <span>{e.text}</span>
            </span>
          ))}
        </div>
      ) : null}
      {chosen ? (
        <a
          href={`#${panel}`}
          className="ip-to-panel"
          data-ip-to-panel=""
          style={{ alignSelf: 'flex-start', padding: '13.25px 0', fontSize: 12.5, lineHeight: 1.4, color: IB.ink, textDecoration: 'underline', textDecorationColor: IB.teal, textUnderlineOffset: 3, overflowWrap: 'anywhere' }}
        >
          {chosen.fact}
        </a>
      ) : null}
      <ul data-ip-text-form="" role="list" style={{ ...UNSEEN, listStyle: 'none' }}>
        <li><span style={{ display: 'block' }}>{chart.key.idea.label}</span><span style={{ display: 'block' }}>{chart.key.idea.text}</span></li>
        <li><span style={{ display: 'block' }}>{chart.key.context.label}</span><span style={{ display: 'block' }}>{chart.key.context.text}</span></li>
        {chart.key.asOf !== null ? <li>{chart.key.asOf}</li> : null}
        <li>{chart.labels.entry}</li>
        <li>{chart.labels.today}</li>
        <li>{chart.labels.review}</li>
        {chart.line ? <li>{chart.line.label}</li> : null}
        {pins.map((pin, k) => <li key={`f${k}`}>{pin.fact}</li>)}
      </ul>
    </div>
  );
}
