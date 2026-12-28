// src/components/CommandCenter/sections/MonitorPicture.jsx
//
// Monitoring in tabs — THE IDEA'S PICTURE, in its plain form: the company as a building, with a wire and a badge for each part of the idea the plan
// has. What has to be true stands on the left and how it reaches the stock on the right; a part the plan does not have is not drawn, so a plan
// without parts shows the company alone.
//   - The approved pictures of what an idea is about come with the build's second session; this is the one they fall back to.
//   - A part with a source has a whole wire with a light running along it, an open one a dashed wire. The badge says it in words, on a phone to a
//     screen reader alone.
//   - The company can be pressed where its row says what it sells: its name is the button, and the building over it is a part of that button. Else
//     the name is a name.
// No effect, timer, listener or observer.

import React from 'react';
import { cssVar } from '../../../theme/cssTokens';
import { C, HAIR_2, tint } from '../hub/hubStyle';
import { picturePlacesOf } from '../hub/monitorDrawings';
import { Label } from '../HubParts';
import { companyColor, Light, Mark } from './MonitorParts';

const block = (x, y, width, height, fill, rx = 3) => <rect key={`${x} ${y} ${height}`} x={x} y={y} width={width} height={height} rx={rx} style={{ fill }} />;

/** The company's building, on a field of 200 across that stands on 0. */
function Building() {
  const isLit = (i, j) => (i * 5 + j * 3) % 7 < 3;
  return (
    <g>
      {block(34, -104, 132, 104, tint('ink-2', 0.3), 4)}
      {block(34, -104, 132, 12, C.raised, 4)}
      {[0, 1, 2, 3, 4].flatMap((i) => [0, 1].map((j) => block(46 + i * 23, -82 + j * 22, 14, 13, isLit(i, j) ? C.gold : C.bg, 1.5)))}
      {block(64, -34, 72, 34, C.bg)}
      <path d="M100 -34V0M100 -104V-132" fill="none" strokeWidth={3} strokeLinecap="round" style={{ stroke: C.ink3 }} />
      {block(56, -42, 88, 9, companyColor(), 2)}
      <path d="M102 -132H132L124 -122L132 -112H102Z" style={{ fill: companyColor() }} />
      {[20, 182].map((x) => <circle key={x} cx={x} cy={-14} r={12} style={{ fill: tint('emerald', 0.6) }} />)}
    </g>
  );
}

/** What is said under the picture has a rim. */
const rimOf = (isChosen) => (isChosen ? `0 0 0 3px ${tint('scrim', 0.13)}` : 'none');

/**
 * @param {object} p.slide        ideaSlideOf(...)'s
 * @param {string|null} p.chosen  what is said under the picture: a part's id, or 'company'
 * @param {function} p.onChoose   the player asks for another one
 */
export default function MonitorPicture({ slide, form, chosen, onChoose, reducedMotion }) {
  const places = picturePlacesOf(slide.parts, form);
  const { width, height, floor, scale } = places;
  const at = (v, of) => `${(v / of) * 100}%`;
  // A length of the drawing in the room it has: the picture is as wide and as high as that room lets its shape be.
  const [across, down] = [(v) => `min(100cqw, calc(100cqh * ${width / height})) * ${v / width}`, (v) => `min(100cqh, calc(100cqw * ${height / width})) * ${v / height}`];
  const nameStyle = { position: 'absolute', left: '50%', top: at(floor, height), transform: 'translateX(-50%)', marginTop: 5, width: 'max-content', maxWidth: '86%', fontWeight: 600, lineHeight: 1.25, textAlign: 'center', color: C.ink };
  // The app gives every button 16 px (src/index.css), whatever its own style says: the name's size stands on the words.
  const name = <span style={{ display: 'block', fontSize: form.isPhone ? 13 : 14 }}>{slide.stock}</span>;
  return (
    <div style={{ position: 'absolute', inset: 0, containerType: 'size' }}>
      {/* Its own shape in whatever room there is, so nothing in it is ever stretched. */}
      <div style={{ position: 'absolute', inset: 0, margin: 'auto', width: `min(100cqw, calc(100cqh * ${width / height}))`, aspectRatio: `${width} / ${height}` }}>
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
          {places.badges.map(({ part, path, points }) => (part.open
            ? <path key={part.id} d={path} fill="none" strokeWidth={2.2} strokeDasharray="3 7" strokeLinecap="round" style={{ stroke: cssVar('amber') }} />
            : (
              <g key={part.id}>
                <path d={path} fill="none" strokeWidth={5} style={{ stroke: tint('teal', 0.16) }} />
                <path d={path} fill="none" strokeWidth={2} style={{ stroke: C.teal }} />
                <Light points={points} color={C.white} r={3.2} reducedMotion={reducedMotion} />
              </g>
            )))}
          <g transform={`translate(${places.x} ${floor}) scale(${scale})`}><Building /></g>
        </svg>
        {slide.sells ? (
          <button
            type="button"
            aria-pressed={chosen === 'company'}
            onClick={() => onChoose('company')}
            data-hub-monitor-company=""
            style={{ ...nameStyle, appearance: 'none', fontFamily: 'inherit', cursor: 'pointer', padding: '2px 10px', borderRadius: 99, background: 'none', border: `1px solid ${HAIR_2}`, boxShadow: rimOf(chosen === 'company') }}
          >
            <span data-hub-monitor-building="" style={{ position: 'absolute', left: '50%', bottom: '100%', transform: 'translateX(-50%)', width: `calc(${across(132 * scale)})`, height: `calc(${down(134 * scale)} + 6px)` }} />
            {name}
          </button>
        ) : <span data-hub-monitor-company="" style={nameStyle}>{name}</span>}
        {/* A badge has its own width: near the picture's edge it would be squeezed into what is left of the room. */}
        {places.badges.map(({ part, x, y }) => {
          const tone = part.open ? 'amber' : 'teal';
          return (
            <button
              key={part.id}
              type="button"
              aria-pressed={part.id === chosen}
              aria-label={form.isPhone ? part.badge : undefined}
              onClick={() => onChoose(part.id)}
              data-hub-monitor-badge={part.id}
              style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'absolute', left: at(x, width), top: at(y, height), transform: 'translate(-50%, -50%)', width: 'max-content', display: 'flex', alignItems: 'center', gap: 7, padding: form.isPhone ? 6 : '7px 12px 7px 8px', borderRadius: 99, whiteSpace: 'nowrap', color: C.ink, background: `linear-gradient(${tint(tone, 0.12)}, ${tint(tone, 0.12)}), ${C.surface}`, border: part.open ? `1px dashed ${cssVar('amber')}` : `1px solid ${tint('teal', 0.5)}`, boxShadow: rimOf(part.id === chosen) }}
            >
              <span style={{ color: cssVar(tone) }}><Mark name={part.open ? 'open' : 'check'} size={form.isPhone ? 24 : 18} weight={2.4} /></span>
              {form.isPhone ? null : <Label size={13} weight={600}>{part.badge}</Label>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
