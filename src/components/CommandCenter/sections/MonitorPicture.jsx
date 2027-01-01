// src/components/CommandCenter/sections/MonitorPicture.jsx
//
// Monitoring in tabs — THE IDEA'S PICTURES: what is happening, and the company, on one ground line, with a wire and a badge for each part of the idea the
// plan has. A part the plan does not have is not drawn.
//   - The drawings are the 54 the founder approved (src/data/ideaPictures.js); hub/monitorPictures.js picks them, hub/monitorDrawings.js places them.
//   - A part with a source has a whole wire with a light running along it, an open one a dashed wire. The badge says it in words, on a phone to a
//     screen reader alone; which part it is, a screen reader is told beside it, because two badges can say the same.
//   - The company can be pressed where its row says what it sells: its name is the button, and the picture over it is a part of that button. Else
//     the name is a name.
// No effect, timer, listener or observer.

import React, { useId } from 'react';
import { IDEA_PICTURES } from '../../../data/ideaPictures';
import { cssVar } from '../../../theme/cssTokens';
import { C, HAIR_2, tint } from '../hub/hubStyle';
import { scenePlacesOf } from '../hub/monitorDrawings';
import { Label } from '../HubParts';
import { Fitted, Light, Mark } from './MonitorParts';

// ── one picture ─────────────────────────────────────────────────────────────

const NONE = 'none';
/** One row of a drawing (src/data/ideaPictures.js says what each place in it is). */
export function shapeOf([kind, ...v], key) {
  if (kind === 'r') return <rect key={key} x={v[0]} y={v[1]} width={v[2]} height={v[3]} rx={v[4]} fill={v[5] ?? NONE} opacity={v[6]} stroke={v[7]} strokeWidth={v[8]} />;
  if (kind === 'c') return <circle key={key} cx={v[0]} cy={v[1]} r={v[2]} fill={v[3] ?? NONE} stroke={v[4]} strokeWidth={v[5]} />;
  if (kind === 'e') return <ellipse key={key} cx={v[0]} cy={v[1]} rx={v[2]} ry={v[3]} fill={v[4] ?? NONE} stroke={v[5]} strokeWidth={v[6]} />;
  if (kind === 'g') return <g key={key} transform={v[0]}>{v[1].map(shapeOf)}</g>;
  return <path key={key} d={v[0]} fill={v[1] ?? NONE} stroke={v[2]} strokeWidth={v[3]} opacity={v[4]} strokeLinecap={v[5] ?? 'round'} strokeLinejoin="round" />;
}

/** One picture by its id, on a field of about 200 across that stands on 0. A press elsewhere on the slide never draws it again. */
export const IdeaPicture = /* @__PURE__ */ React.memo(function IdeaPicture({ id }) {
  return IDEA_PICTURES[id].shapes.map(shapeOf);
});

// ── the scene ───────────────────────────────────────────────────────────────

/** What is said under the picture has a rim. */
const rimOf = (isChosen) => (isChosen ? `0 0 0 3px ${tint('scrim', 0.13)}` : 'none');
/** A name's lines: one on a wide row, two at the most on a phone. */
const linesOf = ({ isPhone }) => (isPhone
  ? { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', textWrap: 'balance' }
  : { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });

/**
 * @param {object} p.slide        ideaSlideOf(...)'s
 * @param {string|null} p.chosen  what is said under the picture: a part's id, or 'company'
 * @param {function} p.onChoose   the player asks for another one
 */
export default function MonitorPicture({ slide, form, chosen, onChoose, reducedMotion }) {
  const names = useId();
  const places = scenePlacesOf(slide, form);
  const { width, height, floor, scale, stations } = places;
  const at = (v, of) => `${(v / of) * 100}%`;
  // A length of the drawing in the room it has: the picture is as wide and as high as that room lets its shape be.
  const [across, down] = [(v) => `min(100cqw, calc(100cqh * ${width / height})) * ${v / width}`, (v) => `min(100cqh, calc(100cqw * ${height / width})) * ${v / height}`];
  const size = form.isPhone ? (form.isNarrow && stations.length === 3 ? 12 : 13) : 14;
  const nameStyle = ({ middle, most }) => ({ position: 'absolute', left: at(middle, width), top: at(floor, height), transform: 'translateX(-50%)', marginTop: 5, width: 'max-content', maxWidth: at(most, width), fontWeight: 600, lineHeight: 1.25, textAlign: 'center' });
  return (
    <Fitted width={width} height={height}>
      <svg viewBox={`0 ${-floor} ${width} ${height}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
        <path d={`M0 0.5H${width}`} style={{ stroke: tint('scrim', 0.16) }} />
        {stations.map(({ id, x }, i) => <g key={`${i} ${id}`} data-hub-monitor-drawn={id} transform={`translate(${x} 0) scale(${scale})`}><IdeaPicture id={id} /></g>)}
        {places.badges.map(({ part, path, points }) => (part.open
          ? <path key={part.id} d={path} fill="none" strokeWidth={2.2} strokeDasharray="3 7" strokeLinecap="round" style={{ stroke: cssVar('amber') }} />
          : (
            <g key={part.id}>
              <path d={path} fill="none" strokeWidth={5} style={{ stroke: tint('teal', 0.16) }} />
              <path d={path} fill="none" strokeWidth={2} style={{ stroke: C.teal }} />
              {points ? <Light points={points} color={C.white} r={3.2} reducedMotion={reducedMotion} /> : null}
            </g>
          )))}
      </svg>
      {stations.map((one, i) => {
        // The app gives every button 16 px (src/index.css), whatever its own style says: the name's size stands on the words.
        const name = <span style={{ fontSize: size, ...linesOf(form) }}>{one.label}</span>;
        if (i < stations.length - 1) return <span key={i} data-hub-monitor-happening={one.id} style={{ ...nameStyle(one), color: C.ink2 }}>{name}</span>;
        return slide.sells ? (
          <button
            key={i}
            type="button"
            aria-pressed={chosen === 'company'}
            onClick={() => onChoose('company')}
            data-hub-monitor-company={one.id}
            style={{ ...nameStyle(one), color: C.ink, appearance: 'none', fontFamily: 'inherit', cursor: 'pointer', padding: form.isPhone ? '2px 7px' : '2px 10px', borderRadius: form.isPhone ? 14 : 99, background: 'none', border: `1px solid ${HAIR_2}`, boxShadow: rimOf(chosen === 'company') }}
          >
            <span data-hub-monitor-building="" style={{ position: 'absolute', left: '50%', bottom: '100%', transform: 'translateX(-50%)', width: `calc(${across(one.across)})`, height: `calc(${down(-one.top)} + 6px)` }} />
            {name}
          </button>
        ) : <span key={i} data-hub-monitor-company={one.id} style={{ ...nameStyle(one), color: C.ink }}>{name}</span>;
      })}
      {/* A badge has its own width: near the picture's edge it would be squeezed into what is left of the room. */}
      {places.badges.map(({ part, x, y }) => {
        const tone = part.open ? 'amber' : 'teal';
        return (
          <button
            key={part.id}
            type="button"
            aria-pressed={part.id === chosen}
            aria-label={form.isPhone ? part.badge : undefined}
            aria-describedby={`${names}${part.id}`}
            onClick={() => onChoose(part.id)}
            data-hub-monitor-badge={part.id}
            style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'absolute', left: at(x, width), top: at(floor + y, height), transform: 'translate(-50%, -50%)', width: 'max-content', display: 'flex', alignItems: 'center', gap: 7, padding: form.isPhone ? 6 : '7px 12px 7px 8px', borderRadius: 99, whiteSpace: 'nowrap', color: C.ink, background: `linear-gradient(${tint(tone, 0.12)}, ${tint(tone, 0.12)}), ${C.surface}`, border: part.open ? `1px dashed ${cssVar('amber')}` : `1px solid ${tint('teal', 0.5)}`, boxShadow: rimOf(part.id === chosen) }}
          >
            <span style={{ color: cssVar(tone) }}><Mark name={part.open ? 'open' : 'check'} size={form.isPhone ? 24 : 18} weight={2.4} /></span>
            {form.isPhone ? null : <Label size={13} weight={600}>{part.badge}</Label>}
          </button>
        );
      })}
      {places.badges.map(({ part }) => <span key={part.id} id={`${names}${part.id}`} hidden>{part.name}</span>)}
    </Fitted>
  );
}
