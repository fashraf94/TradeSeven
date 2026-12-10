// src/components/IdeaPage/ideaPageStyle.js
//
// THE IDEA'S PAGE, slice I2 — the page's few shared styles (build prompt IC-3, IC-10). Data only: no read, no effect.
//
// COLOUR. Every colour on the page is one of the book's tokens (IB, ideaBookStyle.js, through the bridge's cssVar:
// BUILD_RULES §10). Green and red sit only on a figure with a `dir`, through the book's signColor (spec RP-5). In the SVG,
// strokes and fills are set through `style`, never through presentation attributes (BUILD_RULES §10, H8).
//
// LAYOUT. The page never measures itself (spec RP-7). Its three widths come from CSS alone: a container query on the
// page's own root (IC-3), read from the design's frames (docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html, F9Run):
//   narrow   the root under 340 px: the design's 320 phone, whose content is 292 px wide
//   phone    the root from 340 px: the design's 390 phone, whose content is 362 px wide
//   wide     the root from 900 px: the design's desktop frame. At 900 its right column is 317 px, about the phone's
//            pin panel, and its chart column 555 px, near the design's 610. The top row takes the lower row's columns
//            (Amendment C, ID-11), where the design splits it evenly.
// Each measure the widths change is a custom property set on the page and read by the inline styles, so one tree serves
// all three. The quoted words do not change: they take the book's Quote, whose size is a number, so the thesis and its
// later parts are 13.5 px and a night's words 15 px at every width, the design's sizes on its 390 phone (on its 320 phone
// it draws them 13 and 14). The design's measures are recorded in the build report (F3).
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it. The container rule's at-word is joined
// from two pieces below, because written whole it is also the name of a style rule the scanner would add to the app.

import { IB } from '../PracticeField/ideaBookStyle';

/** The container's name, and the at-word of its rules (see the note above). */
const AT_RULE = '@' + 'container';
const NAME = 'idea-page';
/** The first mark's cell is a container too, so its two figures go one under the other when the cell, not the page, is
 * too narrow for both side by side: under 128 px of content, where two dollar figures of ten characters ("+$1,034.50")
 * and the first label no longer fit beside each other in a mono font of 0.55 em a figure (Consolas, measured). In one
 * of 0.6 em they need about 136 px, so a cell of 128 to 136 px lets ten characters reach into its 12 px padding, and
 * eleven (a sum of $10,000 or more) can meet by about 2 px (Courier New, measured; the build report, IQ-48).
 * Side by side, the two figures share the cell's two rows, labels in the first and values in the second, so the values
 * stay level when one label takes two lines. */
const CELL = 'ip-so-far';
export const FIGURES_STACK_BELOW_PX = 128;
/** The widths at which the layout changes, in px of the page's own root (IC-3). */
export const NARROW_BELOW_PX = 340;
export const WIDE_FROM_PX = 900;

/** Text kept for assistive technology only: out of sight, still read. */
export const UNSEEN = {
  position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, border: 0, overflow: 'hidden',
  clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap',
};

/** A small label above a part (the design's r7Label). */
export const LABEL = { fontSize: 11.5, fontWeight: 700, color: IB.ink2, lineHeight: 1.3 };

/** A panel's skin: the book's card and hairline. */
export const PANEL = { boxSizing: 'border-box', minWidth: 0, borderRadius: 14, background: IB.surface, border: `1px solid ${IB.hair}` };

/**
 * The page's scoped rules: the two containers, the three widths' measures, the names' and figures' grids, the wide
 * layout's grid, the chart's points, focus, and the forced palette.
 *
 * THE CHART'S POINTS (Amendment C, ID-19). The dots, the rings and the gap above the chosen pin's guide hold the design's
 * sizes in px at every width: each is a measure set here, read by a rule for its point (`r`) or by the guide's style. The
 * design draws each frame's chart with a box as wide as the frame, so its sizes are px in all three: the end dot 3.4, the
 * comparison's end ring 3 and the guide's gap 14. The point that is not final is the page's own (ID-9): a dashed ring
 * smaller than the comparison's, its size for each width chosen so that a run of them, one session apart in a chart of 60
 * sessions (sample 9), never touch: 1.5 px narrow, 2 on a phone, 2.4 wide. Each point keeps a size in its own `r` too,
 * for a browser that sets no `r` from a rule: the phone's, but the point that is not final keeps the narrowest page's, so
 * a run of them never touch there either.
 *
 * THE WIDE LAYOUT (Amendment C, ID-11). From 900 px the page is one grid of two columns and three rows, its two rows of
 * groups (IdeaPage.jsx) let through so their four groups are its items, in their order: the head and marks in the first
 * row; the thesis beside them, over the first two rows; the chart's group under the marks, over the last two; and the
 * side under the thesis. So the chart starts under the marks however long the thesis is. Both columns take the lower
 * row's shares, so the thesis is as wide as the side.
 *
 * THE FORCED PALETTE (Amendment C, ID-15). With the system's colours forced, the chosen pin's ring becomes an outline in
 * the system's colour for a chosen item, and the chart's strokes and dots take its text colour, on its ground; the chosen
 * pin's guide is a stroke of the chart too (Amendment D, IE-6), and its span takes the chosen item's colour, as the ring
 * does, so the two read as one thing (Amendment E, IF-6). Amendment D (IE-8) extends the one rule outside the chart, to
 * the page's own marks: the second mark's ring and centre take the text colour, and the foot's bar keeps its pieces
 * apart, the filled in the text colour and the empty in the ground colour inside a 1 px line of the text colour, so the
 * two differ in any palette (IF-6). That line is a border with a margin of -1 px, so an empty piece takes the same room
 * as a filled one and the bar's pieces keep their widths. A forced palette would paint each piece's ground in its own
 * ground colour, so each piece opts out of that (forced-color-adjust) and takes its own.
 * The book's LineGauge, on a held name's tile, is the book's and is not touched here. The system colours in that one rule
 * are the only colours this stylesheet writes but the focus ring's teal.
 *
 * THE LINK TO THE PANEL (Amendment D, IE-9; Amendment E, IF-4). Drawn below 900 px, on the narrow and the phone
 * layouts, where the panel stands below the names: one rule draws it, under the wide layout's edge. On the wide layout
 * the panel stands beside the chart, and the link is hidden. Its tap area is 44 px tall (IF-5; IdeaPageChart.jsx).
 */
export const IP_CSS = `
.ip-root { container-type: inline-size; container-name: ${NAME}; width: 100%; min-width: 0; box-sizing: border-box; }
.ip-page {
  --ip-gap: 13px; --ip-subject: 21px; --ip-mark-word: 14.5px; --ip-fig-label: 10.5px; --ip-fig: 12.5px; --ip-held: 16px;
  --ip-fig-gap: 10px; --ip-marks-gap: 8px; --ip-cell-pad: 10px 12px; --ip-box-pad: 11px 13px 12px; --ip-box-gap: 8px;
  --ip-key: 13px; --ip-chart-gap: 7px; --ip-legend-gap: 3px 14px;
  --ip-panel-pad: 14px 16px; --ip-panel-gap: 11px;
  --ip-dot-r: 3px; --ip-context-dot-r: 2.4px; --ip-ring-r: 3px; --ip-end-r: 3.4px; --ip-hollow-r: 2px; --ip-guide-gap: 14px;
  display: flex; flex-direction: column; gap: var(--ip-gap); min-width: 0;
}
.ip-row, .ip-col { display: flex; flex-direction: column; gap: var(--ip-gap); min-width: 0; }
.ip-page [data-ip-dot="idea"] { r: var(--ip-dot-r); }
.ip-page [data-ip-dot="context"] { r: var(--ip-context-dot-r); }
.ip-page [data-ip-context-end] { r: var(--ip-ring-r); }
.ip-page [data-ip-end] { r: var(--ip-end-r); }
.ip-page [data-ip-hollow] { r: var(--ip-hollow-r); }
.ip-names { display: grid; grid-template-columns: repeat(var(--ip-names-many), minmax(0, 1fr)); gap: 6px; }
.ip-so-far { container-type: inline-size; container-name: ${CELL}; }
.ip-figures { display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto; justify-content: start; column-gap: var(--ip-fig-gap); row-gap: 1px; }
.ip-figure { display: grid; grid-row: span 2; grid-template-rows: subgrid; row-gap: 1px; align-items: start; min-width: 0; }
${AT_RULE} ${CELL} (max-width: ${FIGURES_STACK_BELOW_PX - 0.02}px) {
  .ip-figures { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; row-gap: var(--ip-fig-gap); }
}
.ip-pin:focus-visible { outline: 2px solid ${IB.teal}; outline-offset: 2px; border-radius: 50%; }
.ip-to-panel { display: none; }
${AT_RULE} ${NAME} (max-width: ${WIDE_FROM_PX - 0.02}px) {
  .ip-to-panel { display: block; }
}
${AT_RULE} ${NAME} (max-width: ${NARROW_BELOW_PX - 0.02}px) {
  .ip-page {
    --ip-gap: 9px; --ip-subject: 19px; --ip-mark-word: 12.5px; --ip-fig-label: 9.5px; --ip-fig: 11.5px; --ip-held: 14px;
    --ip-fig-gap: 6px; --ip-marks-gap: 6px; --ip-cell-pad: 8px 8px; --ip-box-pad: 9px 11px 10px; --ip-box-gap: 6px;
    --ip-key: 12.5px; --ip-chart-gap: 5px; --ip-legend-gap: 3px 10px;
    --ip-panel-pad: 11px 12px 12px; --ip-panel-gap: 9px;
    --ip-hollow-r: 1.5px;
  }
  .ip-names { grid-template-columns: repeat(var(--ip-names-narrow), minmax(0, 1fr)); }
}
${AT_RULE} ${NAME} (min-width: ${WIDE_FROM_PX}px) {
  .ip-page {
    --ip-gap: 20px; --ip-subject: 26px; --ip-hollow-r: 2.4px;
    display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); grid-template-rows: auto auto 1fr;
    column-gap: 28px; row-gap: 0; align-items: start;
  }
  .ip-row { display: contents; }
  .ip-lead { grid-column: 1; grid-row: 1; margin-bottom: var(--ip-gap); }
  .ip-thesis-col { grid-column: 2; grid-row: 1 / span 2; margin-bottom: var(--ip-gap); }
  .ip-run { grid-column: 1; grid-row: 2 / span 2; }
  .ip-side { grid-column: 2; grid-row: 3; padding-top: 28px; }
  .ip-col { gap: 14px; }
  .ip-names-box { max-width: 420px; }
  .ip-last-box { max-width: 520px; }
}
@media (forced-colors: active) {
  .ip-page [data-ip-ring] { box-shadow: none !important; }
  .ip-page .ip-pin[aria-pressed="true"] [data-ip-ring] { outline: 2px solid Highlight; outline-offset: 2.5px; }
  .ip-page [data-ip-part="chart"] svg line, .ip-page [data-ip-part="chart"] svg path, .ip-page [data-ip-part="chart"] svg [data-ip-fill="ground"], .ip-page [data-ip-held-ring] { stroke: CanvasText !important; }
  .ip-page [data-ip-part="chart"] svg [data-ip-fill="ink"], .ip-page [data-ip-held-mark] [data-ip-fill="ink"] { fill: CanvasText !important; }
  .ip-page [data-ip-part="chart"] svg [data-ip-fill="ground"] { fill: Canvas !important; }
  .ip-page [data-ip-guide] { opacity: 1 !important; }
  .ip-page [data-ip-part="chart"] svg [data-ip-span] { stroke: Highlight !important; }
  .ip-page [data-ip-bar] [data-ip-piece] { forced-color-adjust: none; }
  .ip-page [data-ip-bar] [data-ip-piece="filled"] { background: CanvasText !important; }
  .ip-page [data-ip-bar] [data-ip-piece="empty"] { background: Canvas !important; border: 1px solid CanvasText; margin: -1px; }
}
`;
