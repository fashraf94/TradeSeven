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
//   wide     the root from 900 px: the design's desktop frame. At 900 its right column is 316 px, about the phone's
//            pin panel, and its chart column 556 px, near the design's 610.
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

/** The page's scoped rules: the two containers, the three widths' measures, the names' and figures' grids, the two
 * grids of the wide layout, and focus. */
export const IP_CSS = `
.ip-root { container-type: inline-size; container-name: ${NAME}; width: 100%; min-width: 0; box-sizing: border-box; }
.ip-page {
  --ip-gap: 13px; --ip-subject: 21px; --ip-mark-word: 14.5px; --ip-fig-label: 10.5px; --ip-fig: 12.5px; --ip-held: 16px;
  --ip-fig-gap: 10px; --ip-marks-gap: 8px; --ip-cell-pad: 10px 12px; --ip-box-pad: 11px 13px 12px; --ip-box-gap: 8px;
  --ip-key: 13px; --ip-chart-gap: 7px; --ip-legend-gap: 3px 14px;
  --ip-panel-pad: 14px 16px; --ip-panel-gap: 11px;
  display: flex; flex-direction: column; gap: var(--ip-gap); min-width: 0;
}
.ip-row, .ip-col { display: flex; flex-direction: column; gap: var(--ip-gap); min-width: 0; }
.ip-names { display: grid; grid-template-columns: repeat(var(--ip-names-many), minmax(0, 1fr)); gap: 6px; }
.ip-so-far { container-type: inline-size; container-name: ${CELL}; }
.ip-figures { display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto; justify-content: start; column-gap: var(--ip-fig-gap); row-gap: 1px; }
.ip-figure { display: grid; grid-row: span 2; grid-template-rows: subgrid; row-gap: 1px; align-items: start; min-width: 0; }
${AT_RULE} ${CELL} (max-width: ${FIGURES_STACK_BELOW_PX - 0.02}px) {
  .ip-figures { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; row-gap: var(--ip-fig-gap); }
}
.ip-pin:focus-visible { outline: 2px solid ${IB.teal}; outline-offset: 2px; border-radius: 50%; }
${AT_RULE} ${NAME} (max-width: ${NARROW_BELOW_PX - 0.02}px) {
  .ip-page {
    --ip-gap: 9px; --ip-subject: 19px; --ip-mark-word: 12.5px; --ip-fig-label: 9.5px; --ip-fig: 11.5px; --ip-held: 14px;
    --ip-fig-gap: 6px; --ip-marks-gap: 6px; --ip-cell-pad: 8px 8px; --ip-box-pad: 9px 11px 10px; --ip-box-gap: 6px;
    --ip-key: 12.5px; --ip-chart-gap: 5px; --ip-legend-gap: 3px 10px;
    --ip-panel-pad: 11px 12px 12px; --ip-panel-gap: 9px;
  }
  .ip-names { grid-template-columns: repeat(var(--ip-names-narrow), minmax(0, 1fr)); }
}
${AT_RULE} ${NAME} (min-width: ${WIDE_FROM_PX}px) {
  .ip-page { --ip-gap: 20px; --ip-subject: 26px; }
  .ip-row { display: grid; gap: 28px; align-items: start; }
  .ip-row-top { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .ip-row-low { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); }
  .ip-col { gap: 14px; }
  .ip-side { padding-top: 28px; }
  .ip-names-box { max-width: 420px; }
  .ip-last-box { max-width: 520px; }
}
`;
