// src/components/CommandCenter/hub/bandModel.js
//
// The portfolio hub's slice 2 — THE BAND'S MODEL, pure (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §4
// slice 2, §5; Amendment C, docs/specs/20261127_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_C.md, PH-37 to PH-41). What the two-agent
// band and its split bar draw (BookBand.jsx), from the book scope's view and the hub's own agent read, and nothing else:
//   - the agent's name: the hub's own agent's (PH-38), shown only when it is usable by the rule the view's server uses for the desks'
//     names (B5 report §2: trimmed, 1 to 20 code points, plain text that draws something; api/_utils/practiceField/bookView.js
//     plainGivenName, mirrored here and pinned equal by bandModel.test.js), else "Your agent";
//   - the archetype's name: the view's `archetype.name`, the archetype the book runs under, never the battle archetype; else
//     "Your archetype". Its figure is the view's `archetype.codeId`;
//   - each status line: that desk's own strip text, matched by the desk's id (the view's `strip[].desk`; the ids are the one table,
//     hub/bookTabs.js BOOK_DESK_IDS, since the cleanup after the flip). Nothing is counted (PH-41);
//   - the split (PH-39): the view's `split.parts`, matched by `key`, never by position. A part's width is its `share.number`, a desk's
//     fill its `use.bar`, and every word and figure is the server's text. A split that cannot be drawn whole is no split.
// The layout's sizes are the design's (Band6, ccp6-parts.jsx) by shape: the phone under 360 px, the phone and the compositions the
// design draws no band for (tablet, stacked), and the desktop. The width is the hub's own, handed in; nothing here measures.
// Reads only its arguments. No clock, no I/O.

import { HUB_COMPOSITIONS } from './composition';
import { PORTFOLIO_HUB_COPY as BOOK } from './hubCopy';
import { BOOK_DESK_IDS } from './bookTabs';

/** The most code points an agent's name may have to be shown: the server's AGENT_GIVEN_NAME_MAX (the creation form's maxLength). */
export const BAND_AGENT_NAME_MAX = 20;
/** A control, a lone surrogate, a line or paragraph separator. */
const NOT_PLAIN_TEXT = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u;
/** A format character (bidi controls, zero-width spaces, soft hyphens, tag characters); the two joiners are taken out first. */
const FORMAT_CHARACTER = /\p{Cf}/u;
/** What draws nothing on its own: default-ignorable code points, combining marks, white space. */
const DRAWS_NOTHING = /[\p{Default_Ignorable_Code_Point}\p{M}\p{White_Space}]/gu;

/** The agent's given name as the band may show it, or null: the server's plainGivenName rule, mirrored (B5 report §2, R-1, R-2). */
export function bandAgentName(v) {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (t.length === 0 || [...t].length > BAND_AGENT_NAME_MAX) return null;
  // The zero-width joiner (an emoji sequence) and non-joiner (Persian) are allowed; every other format character is not.
  const joinersOut = t.split(String.fromCodePoint(0x200d)).join('').split(String.fromCodePoint(0x200c)).join('');
  if (NOT_PLAIN_TEXT.test(t) || FORMAT_CHARACTER.test(joinersOut)) return null;
  // At least one character that draws something; the braille blank draws nothing either.
  if (t.replace(DRAWS_NOTHING, '').split(String.fromCodePoint(0x2800)).join('').length === 0) return null;
  return t;
}

/** The agent's name from the hub's own agent read ({ status, agent }; HubAgentForm.jsx HubAgentFormContext), or null. */
export function bandAgentNameOf(agentRead) {
  const agent = agentRead && agentRead.status === 'ready' && agentRead.agent && typeof agentRead.agent === 'object' ? agentRead.agent : null;
  return agent ? bandAgentName(agent.name) : null;
}

/** The view's archetype (the book's epoch's), as the band reads it: its catalogue id and its name, each or null. */
export function bandArchetypeOf(book) {
  const a = book && typeof book === 'object' && book.archetype && typeof book.archetype === 'object' ? book.archetype : null;
  return {
    codeId: a && typeof a.codeId === 'string' && a.codeId ? a.codeId : null,
    name: a && typeof a.name === 'string' && a.name.trim() ? a.name : null,
  };
}

/** A desk's own strip text, matched by the desk's id, or null when the view has no line for it. */
export function bandStatusOf(book, deskId) {
  const strip = book && typeof book === 'object' && Array.isArray(book.strip) ? book.strip : [];
  const line = strip.find((s) => s && typeof s === 'object' && s.desk === deskId && typeof s.text === 'string' && s.text);
  return line ? line.text : null;
}

const isShareNumber = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
const isText = (s) => typeof s === 'string' && s.length > 0;

/** One part of the split by its key, as the bar draws it, or null. A desk's `use` is null when the view gives none (B3-11). */
function splitPartOf(parts, key, desk) {
  const p = parts.find((x) => x && typeof x === 'object' && x.key === key);
  if (!p || !isText(p.name) || !p.share || typeof p.share !== 'object' || !isText(p.share.text) || !isShareNumber(p.share.number)) return null;
  const part = { name: p.name, share: { text: p.share.text, number: p.share.number } };
  if (!desk) return part;
  const u = p.use && typeof p.use === 'object' ? p.use : null;
  const use = u && isText(u.pct) && typeof u.bar === 'number' && Number.isFinite(u.bar) && u.bar >= 0 ? { pct: u.pct, bar: u.bar } : null;
  return { ...part, use };
}

/** PH-39: the split as the bar draws it, by key — `{ agent, cash, archetype }` — or null (no split, or one that cannot be drawn whole). */
export function bandSplitOf(book) {
  const parts = book && typeof book === 'object' && book.split && typeof book.split === 'object' && Array.isArray(book.split.parts) ? book.split.parts : null;
  if (!parts) return null;
  const agent = splitPartOf(parts, 'agent', true);
  const archetype = splitPartOf(parts, 'archetype', true);
  const cash = splitPartOf(parts, 'cash', false);
  return agent && archetype && cash ? { agent, cash, archetype } : null;
}

/**
 * The band, whole: each half's name, role and status, the archetype's figure id, and the split. `book` is the view
 * (the scope's `read.book`); `agentRead` the hub's own agent read.
 */
export function bandOf({ book = null, agentRead = null } = {}) {
  const archetype = bandArchetypeOf(book);
  return {
    agent: { name: bandAgentNameOf(agentRead) ?? BOOK.band.agentFallback, role: BOOK.band.agentRole, status: bandStatusOf(book, BOOK_DESK_IDS.agent) },
    archetype: { codeId: archetype.codeId, name: archetype.name ?? BOOK.band.archetypeFallback, role: BOOK.band.archetypeRole, status: bandStatusOf(book, BOOK_DESK_IDS.archetype) },
    split: bandSplitOf(book),
  };
}

/**
 * The band region's accessible name ("Atlas and Trend Follower"), from the book scope (`{ read: { book } }`) and the agent read. The
 * archetype's fallback sits mid-sentence there, so it is lower-cased ("Atlas and your archetype"; review S2G-10).
 */
export function bandRegionLabel(scope, agentRead) {
  const book = scope && scope.read ? scope.read.book : null;
  return BOOK.band.label(bandAgentNameOf(agentRead) ?? BOOK.band.agentFallback, bandArchetypeOf(book).name ?? BOOK.band.archetypeFallbackMid);
}

/** The agent figure's accessible name in the band (HubAgentForm.jsx): its name and its state, with no "Shadow" (PH-29). */
export function bandAgentFigureLabel(agentRead, state) {
  return BOOK.band.agentFigure(bandAgentNameOf(agentRead) ?? BOOK.band.agentFallback, state);
}

/**
 * Whether the shell handed both halves' open handlers (hub/hubBookRead.js BookBandOpenContext's value): only then are the band's halves
 * buttons, and their drawn words and both figures' image names hidden from screen readers, which hear each half once, in its button's
 * name (slice 4; the round before the flip, the slice 4 report's R-7).
 */
export function bandOpensOf(open) {
  return typeof open?.agent === 'function' && typeof open?.archetype === 'function';
}

/** The band's three shapes: the phone under 360 px, the phone (and the tablet and stacked compositions), the desktop. */
export const BAND_SHAPES = /* @__PURE__ */ Object.freeze({ P320: 'p320', P390: 'p390', DESK: 'desk' });
/** The phone's 320 shape below this hub width (the design's `w < 360`). */
export const BAND_P320_BELOW = 360;

/** The band's shape for a composition and the hub's measured width. The design draws no tablet or stacked band: they take the phone's. */
export function bandShapeOf(composition, width = null) {
  if (composition === HUB_COMPOSITIONS.DESKTOP) return BAND_SHAPES.DESK;
  if (composition === HUB_COMPOSITIONS.PHONE && typeof width === 'number' && width > 0 && width < BAND_P320_BELOW) return BAND_SHAPES.P320;
  return BAND_SHAPES.P390;
}

/**
 * The archetype figure's rate (spec PH-15): on the phone a still until two live figures are timed on the founder's phone; live on the
 * desktop site's compositions. The agent's figure keeps today's hero rate (HubAgentForm.jsx hubFormRate).
 */
export function bandArchetypeRate(phone) {
  return phone ? 'still' : 'live';
}

/**
 * Slice 4 (the design's Band6): whether a half's name carries the design's chevron — always on the desktop; at the phone's 390 shape
 * (and the tablet and stacked compositions, which take it) when the archetype's name has two or more words (the design's 390 band drew
 * those on two lines; since Amendment G PH-75 the name is drawn whole above the figure, and the rule is kept as it was); never at 320.
 */
export function bandChevronOf(shape, archetypeName) {
  if (shape === BAND_SHAPES.DESK) return true;
  if (shape === BAND_SHAPES.P320) return false;
  return String(archetypeName ?? '').split(' ').filter(Boolean).length > 1;
}

/**
 * Slice 4: the grid cells each half's button lies over (BookBand.jsx BandHalfButton), as `row / column / row-end / column-end`. On the
 * desktop the wide stage's one row is the grid ("afig atext bar xtext xfig"). Everywhere else — the phone stage's section and the tablet
 * and stacked rows — it is Amendment G PH-75's: each half a column of its name, its figure and its status ("atext xtext" / "afig xfig" /
 * "astat xstat"), over the bar's row ("bar bar"). The split bar's cells are never covered.
 */
export function bandHalfAreasOf(shape, phone) {
  if (!phone && shape === BAND_SHAPES.DESK) return { agent: '1 / 1 / 2 / 3', archetype: '1 / 4 / 2 / 6' };
  return { agent: '1 / 1 / 4 / 2', archetype: '1 / 2 / 4 / 3' };
}

/** The phone stage's band shape, from the hub's measured width (the phone armory's scope carries it). */
export function bandPhoneShape(width) {
  return bandShapeOf(HUB_COMPOSITIONS.PHONE, width);
}

/**
 * The design's sizes for a shape (Band6): the figure's box, the gap beside it, the gap between the halves, the name's size and its two
 * line heights, the role's size, the text's top padding, the gap under the text, the status's size and least height. A function of
 * literals, not a table. The figures are larger than the design's (Amendment F PH-69, the founder's walk): 64 px under 360 (the design's
 * 52), 96 px in the 390 shape (76) and 144 px on the desktop (120); Amendment G PH-75 keeps them. Since PH-75 the name block sits above
 * its figure off the desktop: it has no top padding there (no figure's top to meet beside it) and a gap of its own under it, before the
 * figure's row. The desktop's block keeps its top padding beside the figure and needs no gap under it.
 */
export function bandSizesOf(shape) {
  if (shape === BAND_SHAPES.DESK) return { figure: 144, gap: 16, halves: 28, name: 22, line1: 28, line2: 20, role: 14, textTop: 12, textGap: 0, status: 13.5, statusMin: 37 };
  if (shape === BAND_SHAPES.P320) return { figure: 64, gap: 6, halves: 6, name: 13.5, line1: 17, line2: 15, role: 10.5, textTop: 0, textGap: 4, status: 11, statusMin: 31 };
  return { figure: 96, gap: 8, halves: 10, name: 16, line1: 20, line2: 17, role: 12, textTop: 0, textGap: 6, status: 11.5, statusMin: 31 };
}

/** A hyphenated word, and the word after it when there is one: the run a name or role keeps on one line. */
const KEPT_RUN = /\S+-\S+(?:\s+\S+)?/g;

/**
 * Amendment G PH-75: the parts of a name or role as the band draws them, `{ text, keep }` in order. A `keep` part is kept together: a
 * hyphenated word with the word after it, so a role never splits at its hyphen ("short-term slot" stays whole) and a hyphenated name
 * never breaks inside itself while it fits. The band draws it as one inline block, which still wraps inside when it alone is wider than
 * the half (BookBand.jsx Whole). Every other part is drawn as written and wraps only between words. The parts joined are the text exactly.
 * The band draws every name whole on its first line and the role on its second, at every shape: the old split of a two-word name over
 * both lines, with the role off screen, is gone.
 */
export function bandKeepWhole(text) {
  const s = String(text ?? '');
  const parts = [];
  let at = 0;
  for (const m of s.matchAll(KEPT_RUN)) {
    if (m.index > at) parts.push({ text: s.slice(at, m.index), keep: false });
    parts.push({ text: m[0], keep: true });
    at = m.index + m[0].length;
  }
  if (at < s.length) parts.push({ text: s.slice(at), keep: false });
  return parts;
}
