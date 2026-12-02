// src/components/CommandCenter/BandPulse.jsx
//
// The portfolio hub's pulse slice — THE PULSE (Amendment H PH-87, PH-88; spec PH-3, Amendment F PH-70; the design of record's
// ccp3-pulse.jsx, docs/design/20261125_COMMAND_CENTER_PORTFOLIO_HUB_MOCKUP.html). The plain beat, with no colour yet (colour waits for a
// "last looked" record): the two side filaments, a beat from both agents, and the halo behind each figure.
//   - the halo     a soft round light behind each figure (the design's `halo-l` / `halo-r`: 16 % past the figure's box), drawn as
//                  the figure's cell's own ::before under everything the band draws (the band is its own stacking context: BookBand.jsx
//                  bandSectionStyle), so it never covers a word;
//   - a filament   one per side (the design's Rails): a 1 px line 9 px outside the band's edge on the phone shapes (5 px from the
//                  screen's edge, the design's `inset 5`) and 14 px outside it on the desktop (`inset -14`), from its figure's middle
//                  down to the foot of the page's content, joined to its figure by a short tick (and, off the desktop, to the split
//                  bar by another);
//   - the beat     one every 10 seconds (the design's P3.period), the first 0.9 s after the band arrives (P3.first): both halos rise
//                  and fall over 1.3 s (P3.halo; the design's ease-out over the whole run, so the peak lands 181 ms in — its curve
//                  sampled into the keyframes' stops, linear between them), and 0.2 s in (P3.lead) a light runs down each filament over 2 s and fades.
// The plain beat is neutral and comes from both sides (the design's `p3Fire(root, null, dim)`: P3.neutral 0.6); while the market is not
// open the same beat is drawn at 0.3 of its strength (P3.after), from the hub's own render-time market read (hub/bandModel.js bandBeatOf).
// Not drawn at all for a player who asks for reduced motion (the hub's one source, framer-motion's useReducedMotion, handed in; the sheet
// also stops itself under the media query). Paused, holding its frame, while the figures pause or a sheet is open (BookBand.jsx hands
// `paused`). The design's share-bar brightening (a `filter`) and the rings on the rows an agent touched (a coloured beat) are not built.
//
// HOW IT MOVES, AND NOTHING ELSE MOVES (Amendment H PH-88, signed by the founder): CSS keyframe animations, animating only opacity and
// transform, defined here and nowhere else in the hub — BAND_PULSE_KEYFRAMES names them, and commandCenterHub.mount.guard.test.js allows
// exactly this file and these keyframes. No timer, listener, observer or effect, and nothing measures: the filaments are placed by CSS
// anchor positioning (the band, each figure's box and the bar are named anchors), so where the browser has no anchor positioning the
// filaments and ticks are not drawn and the halos beat alone.
// Everything is drawn only in the book layout (BookBand.jsx BandRest is reached only there), so with the switch off none of it ships.

import React from 'react';
import { BAND_BEATS } from './hub/bandModel';
import { tint } from './hub/hubStyle';

/** PH-88: the pulse's keyframes, by name — the only keyframes in the hub (the motion guard reads this list and this file). */
export const BAND_PULSE_KEYFRAMES = /* @__PURE__ */ Object.freeze(['hubBandHalo', 'hubBandLight']);

/**
 * The design's timings (ccp3-pulse.jsx P3), in ms: the period, the first beat, the halo's rise and fall, the light's lead and run. The
 * keyframes' stops are these as offsets of the period, written as literals (the halo's 1.3 s is 0 to 13 %, the light's 2 s run 0 to 20 %),
 * so the motion guard reads every stop; CommandCenterHub.bandPulse.jsdom.test.jsx holds the two together.
 */
export const BAND_PULSE_TIMING = /* @__PURE__ */ Object.freeze({ period: 10000, first: 900, halo: 1300, lead: 200, run: 2000 });

/** The beat's strength (P3.neutral; P3.after while the market is not open), carried by the paint, so one set of keyframes draws both. */
const STRENGTH = /* @__PURE__ */ Object.freeze({ open: 1, quiet: 0.3 });

/** The parts' selectors: the agent's figure cell (the hero's box's parent), the archetype's drawn figure and its box, the bar's segments. */
const AGENT_CELL = '[data-hub-stage] :has(> [data-hub-agent-form])';
const ARCHETYPE_FIGURE = '[data-hub-stage] [data-hub-band-figure-state]';
const ARCHETYPE_BOX = '[data-hub-stage] [data-hub-band-figure="archetype"]';
const BAR_SEGMENTS = '[data-hub-stage] [data-hub-band-bar] > :first-child';


/**
 * The pulse's style sheet. `wide`: the desktop's filaments (14 px outside the band, to the page's foot, no bar ticks); otherwise the phone
 * shapes' (9 px outside, 10 px above the screen's foot, with bar ticks). `beat`: BAND_BEATS. `paused`: hold every frame where it is.
 * A function, so nothing of it is built at module load (a switch-off build keeps no string).
 */
export function bandPulseCss({ wide = false, beat = BAND_BEATS.OPEN, paused = false } = {}) {
  const { period, first, lead } = BAND_PULSE_TIMING;
  const k = beat === BAND_BEATS.QUIET ? STRENGTH.quiet : STRENGTH.open;
  const state = paused ? 'paused' : 'running';
  const out = wide ? 14 : 9;
  // The filament's foot: on the desktop the page's own (the hub's root is the page); on the phone shapes 10 px above the foot of the tab
  // panel (the design's content wrap), since the phone's root is its scroller and a bare `bottom` there is one screen down; with no
  // panel (the timing page), 10 px above the screen's foot.
  const foot = wide ? '0px' : 'calc(anchor(--hub-band-foot bottom, 0px) + 10px)';
  const footAnchor = wide ? '' : '\n  [data-hub-book-panel] { anchor-name: --hub-band-foot; }';
  const line = tint('scrim', 0.14);
  const ticks = wide ? '' : `
  [data-hub-band-tick="bar-agent"] { top: anchor(--hub-band-bar center); left: calc(anchor(--hub-band left) - ${out}px); right: anchor(--hub-band-bar left); }
  [data-hub-band-tick="bar-archetype"] { top: anchor(--hub-band-bar center); right: calc(anchor(--hub-band right) - ${out}px); left: anchor(--hub-band-bar right); }`;
  return `${AGENT_CELL}::before, ${ARCHETYPE_FIGURE}::before {
  content: ""; position: absolute; inset: -16%; border-radius: 50%; pointer-events: none; z-index: -1; opacity: 0;
  background: radial-gradient(circle, ${tint('scrim', +(0.6 * k).toFixed(2))} 0%, ${tint('scrim', 0)} 68%);
  animation: hubBandHalo ${period}ms linear ${first}ms infinite; animation-play-state: ${state};
}
@keyframes hubBandHalo { 0% { opacity: 0; } 0.91% { opacity: 0.294; } 1.81% { opacity: 0.57; } 2.86% { opacity: 0.485; } 3.9% { opacity: 0.405; } 5.2% { opacity: 0.314; } 6.5% { opacity: 0.23; } 7.8% { opacity: 0.157; } 9.1% { opacity: 0.095; } 10.4% { opacity: 0.046; } 11.7% { opacity: 0.012; } 13% { opacity: 0; } 100% { opacity: 0; } }
[data-hub-band-rail], [data-hub-band-tick] { display: none; }
@supports (anchor-name: --hub-band) {
  [data-hub-stage] { anchor-name: --hub-band; }
  ${AGENT_CELL} { anchor-name: --hub-band-a; }
  ${ARCHETYPE_BOX} { anchor-name: --hub-band-x; }
  ${BAR_SEGMENTS} { anchor-name: --hub-band-bar; }${footAnchor}
  [data-hub-band-rail] {
    display: block; position: absolute; width: 3px; bottom: ${foot}; overflow: hidden; pointer-events: none;
    background: linear-gradient(to bottom, ${line}, ${tint('scrim', 0.03)}) 1px 0 / 1px 100% no-repeat;
  }
  [data-hub-band-rail="agent"] { top: anchor(--hub-band-a center); left: calc(anchor(--hub-band left) - ${out + 1}px); }
  [data-hub-band-rail="archetype"] { top: anchor(--hub-band-x center); right: calc(anchor(--hub-band right) - ${out + 1}px); }
  [data-hub-band-rail] > i {
    position: absolute; left: 0; top: 0; width: 3px; height: 100%; opacity: 0; transform: translateY(-45px);
    background: linear-gradient(to bottom, ${tint('scrim', 0)}, ${tint('scrim', k)} 45px, ${tint('scrim', 0)} 90px) 0 0 / 3px 90px no-repeat;
    animation: hubBandLight ${period}ms linear ${first + lead}ms infinite; animation-play-state: ${state};
  }
  [data-hub-band-tick] { display: block; position: absolute; height: 1px; pointer-events: none; background: ${line}; }
  [data-hub-band-tick="agent"] { top: anchor(--hub-band-a center); left: calc(anchor(--hub-band left) - ${out}px); right: anchor(--hub-band-a left); }
  [data-hub-band-tick="archetype"] { top: anchor(--hub-band-x center); right: calc(anchor(--hub-band right) - ${out}px); left: anchor(--hub-band-x right); }${ticks}
}
@keyframes hubBandLight {
  0% { opacity: 0; transform: translateY(-45px); }
  0.6% { opacity: 0.54; transform: translateY(calc(3% - 45px)); }
  7% { opacity: 0.3; transform: translateY(calc(35% - 45px)); }
  14% { opacity: 0.12; transform: translateY(calc(70% - 45px)); }
  20% { opacity: 0; transform: translateY(calc(100% - 45px)); }
  100% { opacity: 0; transform: translateY(calc(100% - 45px)); }
}
@media (prefers-reduced-motion: reduce) {
  ${AGENT_CELL}::before, ${ARCHETYPE_FIGURE}::before, [data-hub-band-rail] > i { animation: none; opacity: 0; }
}`;
}

/**
 * The pulse, drawn by the band (BookBand.jsx BandRest) in the book layout: its sheet, the two filaments (each with its light) and the
 * ticks — every part hidden from screen readers and from the pointer. Nothing under reduced motion.
 */
export default function BandPulse({ wide = false, beat = BAND_BEATS.OPEN, paused = false, reducedMotion = false }) {
  if (reducedMotion) return null;
  return (
    <>
      <style data-hub-band-pulse={paused ? 'paused' : beat}>{bandPulseCss({ wide, beat, paused })}</style>
      <span aria-hidden="true" data-hub-band-rail="agent"><i /></span>
      <span aria-hidden="true" data-hub-band-rail="archetype"><i /></span>
      <span aria-hidden="true" data-hub-band-tick="agent" />
      <span aria-hidden="true" data-hub-band-tick="archetype" />
      {wide ? null : <span aria-hidden="true" data-hub-band-tick="bar-agent" />}
      {wide ? null : <span aria-hidden="true" data-hub-band-tick="bar-archetype" />}
    </>
  );
}
