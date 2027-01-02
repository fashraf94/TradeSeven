// src/components/Flagship/gameStyle.js
//
// THE FLAGSHIP GAME'S LOOK, in one place. Every color is one of the app's
// --ft-* tokens or a mix of them (docs/BUILD_RULES.md §10), so a change of
// theme reaches the game too. No screen of the game names a color itself.

import { cssVar } from '../../theme/cssTokens';

const WHITE = 'var(--ft-white)', BLACK = 'rgb(var(--ft-shadow-rgb))';
const mix = (name, pct, into) => `color-mix(in srgb, var(--ft-${name}) ${pct}%, ${into})`;
/** A token at part strength over whatever is behind it: tint('gold', 45). White haze is the app's 'white'. */
export const tint = (name, pct) => mix(name, pct, 'transparent');

export const C = Object.freeze({
  ground: mix('bg-dashboard', 80, BLACK), panel: cssVar('bg-dashboard'), card: cssVar('bg-card'), line: cssVar('border-strong'),
  // three inks: what counts, what explains it, and what is only there to find your way
  ink: cssVar('ink'), ink2: mix('ink-2', 72, WHITE), ink3: mix('ink-3', 86, WHITE),
  // who is speaking: Shadow is teal, the coach is gold, the player is violet, the rival is copper
  shadow: cssVar('teal'), coach: cssVar('gold'), you: mix('purple', 57, WHITE), rival: cssVar('copper'), pewter: cssVar('agent-unlit-near'),
  up: mix('pos', 82, WHITE), down: mix('neg', 75, WHITE), bank: cssVar('pos'), out: mix('neg', 90, WHITE), gold: cssVar('gold'), teal: cssVar('teal'), amber: cssVar('amber'), white: cssVar('white'),
  // text on a filled button
  onTeal: mix('teal', 14, BLACK), onGold: mix('gold', 17, BLACK), onYou: mix('purple', 25, BLACK), onInk: mix('bg-dashboard', 80, BLACK),
  // the two sides of the match
  mine: mix('teal', 36, BLACK), mineMid: mix('teal', 19, BLACK), mineDeep: mix('teal', 9, BLACK), mineInk: mix('teal', 62, WHITE),
  theirs: mix('copper', 45, BLACK), theirsMid: mix('copper', 24, BLACK), theirsDeep: mix('copper', 10, BLACK), theirsInk: mix('copper', 52, WHITE),
  seamTop: mix('teal', 24, WHITE), seamEnd: mix('copper', 24, WHITE),
  theirsBar: mix('copper', 52, BLACK), starTop: mix('gold', 13, 'var(--ft-bg-dashboard)'),
  // what comes up from below, and the two halves of the team's own button
  sheet: mix('bg-card', 97, 'var(--ft-white)'), shadowSide: mix('teal', 26, 'var(--ft-bg-dashboard)'), coachSide: mix('gold', 28, 'var(--ft-bg-dashboard)'), coachDim: mix('gold', 15, 'var(--ft-bg-dashboard)'),
  // shadows: behind the scores, and under what floats
  shade: 'color-mix(in srgb, rgb(var(--ft-shadow-rgb)) 86%, transparent)', drop: 'rgba(var(--ft-shadow-rgb), 0.45)',
});
/** The color of a move or of points by their way, 1, 0 or -1 (words.js wayOf): a move that reads 0.0% is neither green nor red. */
export const WAY = Object.freeze({ 1: C.up, 0: C.ink2, [-1]: C.down });
/** The same where the game counts points that are in: banked, or lost. */
export const PAID = Object.freeze({ 1: C.bank, 0: C.ink2, [-1]: C.out });
/** Any of the colors above at part strength. */
export const soft = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
/** The color of a side by name: 'shadow', 'coach', 'you', 'rival', 'pewter' for the other teams, and plain ink for both agents together. */
export const inkOf = (who) => ({ shadow: C.shadow, coach: C.coach, you: C.you, rival: C.rival, pewter: C.pewter }[who] || C.ink);
/** A ground washed with a color: the cards of Shadow, the coach and the player. */
export const wash = (name, pct = 12) => mix(name, pct, C.ground);
/** The ground both agents stand on together: Shadow's side teal, the coach's gold. */
export const BOTH = `linear-gradient(112deg, ${wash('teal', 16)} 0%, ${wash('white', 3)} 48%, ${wash('gold', 17)} 100%)`;

export const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
export const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
/** size, line, weight and letter spacing as one style. */
export const type = (size, line, weight = 500, spacing) => ({ fontSize: size, lineHeight: `${line}px`, fontWeight: weight, ...(spacing ? { letterSpacing: `${spacing}em` } : null) });
/** A size for words that must stay whole on their line: it shrinks with a phone narrower than `from`, which is the one the game is drawn for if nothing else is said. */
const PHONE = 390;
export const fits = (size, from = PHONE) => `min(${size}px, ${((size / from) * 100).toFixed(2)}vw)`;
/** The size of a stock's symbol with others beside it: full as long as it has the room, a length in vw and px. Its capitals are three quarters as wide as they are high. */
export const symbolFits = (size, symbol, room) => `min(${size}px, (${room}) / ${symbol.length * 0.75})`;
/** A number: monospaced, or in the text font with digits of one width. */
export const digits = (size, line, weight = 700, spacing = 0) => ({ ...type(size, line, weight, spacing), fontFamily: MONO });
export const figures = { fontVariantNumeric: 'tabular-nums' };
/** The big numbers of a score. */
export const DIGITS_TIGHT = { ...figures, fontWeight: 800, letterSpacing: '-0.045em' };
/** The small capitals that name a part of a page. */
export const EYEBROW = { ...digits(10.5, 14, 700, 0.11), textTransform: 'uppercase', whiteSpace: 'nowrap' };
/** A few words beside a heading. */
export const META = { ...digits(11, 14, 500), color: C.ink3, whiteSpace: 'nowrap' };
/** Said to a screen reader, seen by nobody. */
export const HIDDEN = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };
/** Still there, as it was, but out of sight and out of reach. An agent's canvas says of itself that it is visible, so hiding what it stands on is not enough. */
export const AWAY = { visibility: 'hidden', opacity: 0 };
/** A large button that cannot be pressed yet. */
export const WAITS = { background: tint('white', 7), color: C.ink2 };
export const ONE_LINE = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
/** Words that take a second row where one is too narrow, and no third. */
export const TWO_LINES = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };

/** The smallest thing a thumb should have to hit. */
export const TOUCH = 44;
/** Layers: inside the game; the game itself among what the app keeps at the foot of a phone, over its Season strip (49) and under its bar, which has 50 too and comes later; and full pages over all of it. */
export const LAYER = Object.freeze({ stage: 3, bar: 4, game: 50, over: 1000 });

/** The app's bottom bar on a phone. The game ends above it. */
export const APP_BAR = 'calc(64px + env(safe-area-inset-bottom, 0px))';

/**
 * The game lays itself out by the room it has, in px (parts/useMedia.js
 * useLayout): a phone's page, never wider than `phone`; from `docked` on the
 * Huddle stands beside every screen; from `roomy` on what is left beside it
 * takes two columns.
 */
export const ROOM = Object.freeze({ phone: 560, docked: 940, roomy: 1260 });
/** How wide the docked Huddle is. Beside it a roomy screen keeps 820 px or more. */
export const DOCK = 'clamp(380px, 31%, 440px)';
/** The widest the screens beside it grow on a very wide window. */
export const PAGE = 1180;
/** The largest an agent's figure is drawn while it moves, in px. Where one stands larger it is that picture, scaled. */
export const LIVING = 560;

const EASE = 'cubic-bezier(.2, .8, .2, 1)';
/** One movement for everything that glides: 'width', 'left, width'. The scoped rule below stops it for people who asked for less motion. */
export const glide = (what, seconds = 0.4) => what.split(', ').map((prop) => `${prop} ${seconds}s ${EASE}`).join(', ');

const ROOT = '[data-flagship]';
/**
 * The game's one style tag. The app has no box model rule and no focus ring of
 * its own, so both are set here, for the game alone.
 */
export const GAME_CSS = `
${ROOT}, ${ROOT} *, ${ROOT} *::before, ${ROOT} *::after { box-sizing: border-box; }
${ROOT} { font-family: ${FONT}; font-size: 14px; line-height: 20px; color: var(--ft-ink); -webkit-font-smoothing: antialiased; }
${ROOT} button { font-family: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }
${ROOT} :focus-visible { outline: 2px solid var(--ft-ink); outline-offset: 2px; }
${ROOT}[tabindex="-1"]:focus, ${ROOT} [tabindex="-1"]:focus { outline: none; }
${ROOT} button:active:not(:disabled, [aria-disabled]) { transform: scale(.985); }
${ROOT} [data-scroll] { position: relative; scrollbar-width: none; }
${ROOT} [data-scroll]::-webkit-scrollbar { display: none; }
${ROOT} [data-scroll="bar"] { scrollbar-width: thin; scrollbar-color: ${tint('white', 16)} transparent; }
${ROOT} [data-scroll="bar"]::-webkit-scrollbar { display: block; }
@keyframes fg-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes fg-sheet { from { transform: translateY(26px); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes fg-rise { from { transform: translateY(26px) } to { transform: none } }
@keyframes fg-nudge { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(4px) } }
@keyframes fg-live { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
@keyframes fg-burst { 0% { transform: scale(.2); opacity: 1 } 100% { transform: scale(1.5); opacity: 0 } }
@keyframes fg-seek { from { transform: translateX(-30%) } to { transform: translateX(150%) } }
@keyframes fg-flow { to { stroke-dashoffset: -32 } }
@keyframes fg-need { 0%, 100% { box-shadow: 0 0 0 0 ${tint('gold', 55)}, 0 0 26px ${tint('gold', 55)} } 50% { box-shadow: 0 0 0 9px ${tint('gold', 0)}, 0 0 38px ${tint('gold', 85)} } }
@keyframes fg-call { 0%, 100% { box-shadow: 0 0 0 0 ${tint('purple', 60)}, 0 0 24px ${tint('purple', 55)} } 50% { box-shadow: 0 0 0 11px ${tint('purple', 0)}, 0 0 34px ${tint('purple', 90)} } }
${ROOT}[data-calm="true"], ${ROOT}[data-calm="true"] * { animation: none !important; transition: none !important; }
@media (prefers-reduced-motion: reduce) { ${ROOT}, ${ROOT} * { animation: none !important; transition: none !important; } }
`;
