// src/screens/hubBandTimingPulse.js
//
// The band timing page's copy of the pulse's style sheet (Amendment H PH-89: the page draws "the pulse" with both figures). The pulse is
// defined in one hub file (src/components/CommandCenter/BandPulse.jsx bandPulseCss, PH-88), and nothing outside the hub's directory may
// import from it (commandCenterHub.mount.guard.test.js's edge list), so the page holds this copy, which hubBandTiming.jsdom.test.jsx
// pins equal to the hub's, character for character, for every argument the hub can pass. The page draws the same parts with the same
// attributes, so the same sheet places and moves them. Pure; no import.

const tint = (name, alpha) => `rgba(var(--ft-${name}-rgb), ${alpha})`;
const BEATS = Object.freeze({ OPEN: 'open', QUIET: 'quiet' });
const TIMING = Object.freeze({ period: 10000, first: 900, halo: 1300, lead: 200, run: 2000 });
const STRENGTH = Object.freeze({ open: 1, quiet: 0.3 });
const AGENT_CELL = '[data-hub-stage] :has(> [data-hub-agent-form])';
const ARCHETYPE_FIGURE = '[data-hub-stage] [data-hub-band-figure-state]';
const ARCHETYPE_BOX = '[data-hub-stage] [data-hub-band-figure="archetype"]';
const BAR_SEGMENTS = '[data-hub-stage] [data-hub-band-bar] > :first-child';

/** The hub's bandPulseCss, copied: the same text for the same arguments (pinned by hubBandTiming.jsdom.test.jsx). */
export function timingPulseCss({ wide = false, beat = BEATS.OPEN, paused = false } = {}) {
  const { period, first, lead } = TIMING;
  const k = beat === BEATS.QUIET ? STRENGTH.quiet : STRENGTH.open;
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
 * The band's sizes the page draws at, copied from the hub (src/components/CommandCenter/hub/bandModel.js, pinned equal by the page's
 * test): the 390 shape's figure box, and how much larger than its box the agent's form is drawn, by the book's archetype (PH-86).
 */
export const TIMING_FIGURE = 116;
export const TIMING_AGENT_FILL = Object.freeze({ momentum_chaser: 1.75, contrarian: 1.65, degen: 1.45, guardian: 1.65, diversifier: 1.6, analyst: 1.6 });
export const TIMING_AGENT_FILL_DEFAULT = 1.6;

/** The hub's band sheet (src/components/CommandCenter/BookBand.jsx bandSheetCss), copied: the agent's form kept to its box. */
export function timingSheetCss(figure) {
  const fade = `radial-gradient(circle at center, ${tint('scrim', 1)} ${Math.round(figure * 0.42)}px, ${tint('scrim', 0)} ${figure / 2}px)`;
  return `[data-hub-stage] [data-hub-agent-form] { clip-path: inset(calc(50% - ${figure / 2}px)); -webkit-mask-image: ${fade}; mask-image: ${fade}; }`;
}

/** The size the page draws the agent's form at for the book's archetype `codeId` (the hub's bandAgentDrawSize at the 390 shape). */
export function timingAgentDrawSize(codeId) {
  const fill = typeof codeId === 'string' && Object.hasOwn(TIMING_AGENT_FILL, codeId) ? TIMING_AGENT_FILL[codeId] : TIMING_AGENT_FILL_DEFAULT;
  return Math.round(TIMING_FIGURE * fill);
}
