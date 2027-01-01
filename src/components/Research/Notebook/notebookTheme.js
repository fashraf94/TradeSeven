// src/components/Research/Notebook/notebookTheme.js
//
// The notebook's colors: the app's --ft-* tokens and mixes of them (BUILD_RULES §10). No hex in this directory.
// Each shelf has a shape as well as a color, so nothing is told by color alone.

import { cssVar } from '../../../theme/cssTokens.js';
import { ST, MONO, tint } from '../Sheet/sheetTheme.js';

export { MONO, tint };

const mix = (token, pct, other) => `color-mix(in srgb, ${token} ${pct}%, ${other})`;

export const NB = Object.freeze({
  bg: ST.bg,
  page: ST.surface,
  card: mix(ST.surface, 84, ST.raised),
  line: mix(ST.raised, 92, ST.ink),
  ink: ST.ink,
  ink2: ST.ink2,
  teal: ST.teal,
  gold: ST.gold,
  soft: mix(ST.ink2, 72, ST.ink),
  faint: mix(ST.ink3, 80, ST.ink),
  violet: mix(ST.purple, 58, cssVar('white')),
  up: ST.green,
  down: ST.red,
  downWords: mix(ST.red, 82, ST.ink),                    // a red number on a lit row still reads
  flat: ST.ink2,
  stopped: ST.amber,
  average: cssVar('cyan'),
});

/** What each shelf looks like. The company is a dot, a habit is a diamond, one of our plays is a square. */
export const SHELF_LOOK = Object.freeze({
  company: Object.freeze({ ink: ST.teal, shape: 'dot' }),
  habits: Object.freeze({ ink: ST.gold, shape: 'diamond' }),
  plays: Object.freeze({ ink: NB.violet, shape: 'square' }),
});

/** The notebook's paper: small dots on the page's own ground. */
export const PAPER = Object.freeze({
  backgroundColor: NB.bg,
  backgroundImage: `radial-gradient(circle at 1px 1px, ${tint(ST.ink, 9)} 1px, transparent 1.5px)`,
  backgroundSize: '16px 16px',
});

/** The small capitals over a card: who wrote it. */
export const EYEBROW = Object.freeze({
  fontFamily: MONO, fontSize: 10.5, lineHeight: '14px', fontWeight: 700, letterSpacing: '0.11em', textTransform: 'uppercase', whiteSpace: 'nowrap',
});
