// src/components/CommandCenter/sections/MonitorDig.jsx
//
// Monitoring in tabs — THE DIG DEEPER TAB'S TWO SLIDES: what is still open in the plan's idea, as a gap between two pictures, and the sources its
// research stands on. What is said is hub/monitorDigModel.js's. Nothing here digs yet, and no button says so.
//   - A dashed wire and a question mark are a part with no source, a whole wire and a check one that has it, as on the first slide.
//   - A source is a button that says in the box what it was cited for, its site and its day. It leads nowhere.
// No effect, timer, listener or observer.

import React, { useState } from 'react';
import { cssVar } from '../../../theme/cssTokens';
import { C, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { openSlideOf, sourcesSlideOf } from '../hub/monitorDigModel';
import { gapPlacesOf, insideOf } from '../hub/monitorDrawings';
import { Label } from '../HubParts';
import { Alone, Fitted, Light, Mark, Reading, Slide } from './MonitorParts';
import { IdeaPicture } from './MonitorPicture';

// ── what is still open ──────────────────────────────────────────────────────

const toneOf = (state) => cssVar(state === 'open' ? 'amber' : 'teal');
const markOf = (state) => (state === 'open' ? 'open' : 'check');

/** A mark in a ring of its state's color. */
function Ring({ x, y, r, state, size, weight = 2.4 }) {
  return (
    <g style={{ color: toneOf(state) }}>
      <circle cx={x} cy={y} r={r} strokeWidth={weight} style={{ fill: C.surface, stroke: 'currentColor' }} />
      <g transform={`translate(${x - size / 2} ${y - size / 2})`}><Mark name={markOf(state)} size={size} weight={2.4} /></g>
    </g>
  );
}

/** A picture that stands on a line inside its circle; without one, the mark of its state. */
function Circle({ x, y, r, id, state }) {
  const inside = id ? insideOf(id, r) : null;
  return (
    <>
      <circle cx={x} cy={y} r={r} strokeWidth={state ? 1.8 : 1} strokeDasharray={state === 'open' ? '3 6' : undefined} strokeLinecap="round" style={{ fill: C.surface, stroke: state ? toneOf(state) : tint('scrim', 0.16) }} />
      {inside ? <path d={`M${x - inside.ground} ${y + inside.y}h${inside.ground * 2}`} style={{ stroke: tint('scrim', 0.16) }} /> : null}
      {inside ? <g data-hub-dig-drawn={id} transform={`translate(${x + inside.x} ${y + inside.y}) scale(${inside.scale})`}><IdeaPicture id={id} /></g> : null}
      {!inside && state ? <g transform={`translate(${x - r / 2} ${y - r / 2})`} style={{ color: toneOf(state) }}><Mark name={markOf(state)} size={r} weight={2} /></g> : null}
      {inside && state ? <Ring x={x + r * 0.72} y={y - r * 0.72} r={r * 0.23} state={state} size={r * 0.3} weight={1.6} /> : null}
    </>
  );
}

function Gap({ gap, form, reducedMotion }) {
  const { width, height, y, r, ring, left, middle, right } = gapPlacesOf(form);
  const { left: happening, ring: state, company } = gap;
  const from = happening ? left + r : left + ring;
  const [a, b] = [from + 2, right - r - 2];
  const label = (x, words, color) => (words ? <span style={{ position: 'absolute', left: `${(x / width) * 100}%`, top: `${((y + r) / height) * 100}%`, transform: 'translateX(-50%)', marginTop: 8, width: 'max-content', maxWidth: `${(Math.min(2 * x, 2 * (width - x), middle) / width) * 100}%`, fontSize: form.isPhone ? 13 : 15, fontWeight: 600, lineHeight: 1.25, textAlign: 'center', textWrap: 'balance', overflowWrap: 'anywhere', color }}>{words}</span> : null);
  return (
    <Fitted width={width} height={height}>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-hub-dig-gap={state ?? ''} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
        {state === null ? <path d={`M${a} ${y}H${b}`} style={{ stroke: tint('scrim', 0.2) }} /> : <path d={`M${a} ${y}H${b}`} strokeWidth={2.4} strokeDasharray={state === 'open' ? '3 9' : undefined} strokeLinecap="round" style={{ stroke: toneOf(state) }} />}
        {state === 'sourced' ? <Light points={[[a, y], [b, y]]} color={C.white} r={3.2} reducedMotion={reducedMotion} /> : null}
        {happening ? <Circle x={left} y={y} r={r} id={happening.id} state={happening.state} /> : null}
        <Circle x={right} y={y} r={r} id={company.id} state={null} />
        {state === null ? null : <Ring x={happening ? middle : left} y={y} r={ring} state={state} size={ring * 1.12} />}
      </svg>
      {happening ? label(left, happening.label, C.ink2) : null}
      {label(right, company.label, C.ink)}
    </Fitted>
  );
}

function OpenSlide({ row, panel, form, reducedMotion }) {
  const { lines, gap } = openSlideOf({ row, panel });
  if (gap === null) return <Slide form={form} title={M.idea.open} least={0} picture={<Alone>{lines[0].text}</Alone>} />;
  return (
    <Slide form={form} title={M.idea.open} least={150} picture={<Gap gap={gap} form={form} reducedMotion={reducedMotion} />}>
      {lines.length > 0 ? <Reading form={form} lines={lines} /> : null}
    </Slide>
  );
}

// ── what the research stands on ─────────────────────────────────────────────

function Source({ source, form, isChosen, onChoose }) {
  const { isPhone } = form;
  return (
    <button
      type="button" aria-pressed={isChosen} onClick={onChoose} data-hub-dig-source={source.site}
      style={{ appearance: 'none', font: 'inherit', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, padding: isPhone ? '10px 12px' : '14px 16px', borderRadius: 12, border: `1px solid ${tint('teal', 0.24)}`, background: tint('teal', 0.06), color: C.ink, boxShadow: isChosen ? `0 0 0 2px ${C.ink}` : 'none' }}
    >
      {source.title === null ? null : <Label size={isPhone ? 14 : 15.5} weight={600} style={{ lineHeight: 1.35, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{source.title}</Label>}
      <Label size={12} style={{ marginTop: 'auto', lineHeight: 1.35, color: C.ink3, overflowWrap: 'anywhere' }}>
        <span aria-hidden="true" style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', marginRight: 6, background: C.ink3 }} />
        {source.foot}
      </Label>
    </button>
  );
}

function SourcesSlide({ row, panel, form, today }) {
  const { sources, alone } = sourcesSlideOf({ row, panel, today });
  const [chosen, setChosen] = useState(0);
  if (alone !== null) return <Slide form={form} title={M.dig.standsOn} least={0} picture={<Alone>{alone}</Alone>} />;
  const said = sources[chosen] ?? sources[0];
  return (
    <Slide
      form={form} title={M.dig.standsOn} least={null}
      picture={(
        // One column on a phone: a site's name has no room in half of one, and what it was cited for takes as many lines more as it saves.
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${form.isPhone ? 1 : 2}, minmax(0, 1fr))`, gridAutoRows: form.isPhone ? 'auto' : 'minmax(min-content, 1fr)', alignContent: 'start', gap: form.isPhone ? 8 : 10, height: '100%', padding: 2 }}>
          {sources.map((source, i) => <Source key={source.site} source={source} form={form} isChosen={source === said} onChoose={() => setChosen(i)} />)}
        </div>
      )}
    >
      <Reading form={form} lines={[said.line]} all={sources.map((source) => [source.line])} />
    </Slide>
  );
}

/** One slide of the tab: 'open' or 'sources'. */
export default function MonitorDig({ id, ...own }) {
  return id === 'open' ? <OpenSlide {...own} /> : <SourcesSlide {...own} />;
}
