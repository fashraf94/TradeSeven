// src/components/CommandCenter/hub/planBoardModel.js
//
// The Plans tab, session 2 — THE BOARD'S LANES, pure (the go of 23 Dec 2026, section 4). `rows` are the server's, in its order, which is
// kept inside every lane. Two halves (plans to choose from; plans followed) and three ways to arrange either:
//   - Confidence   a lane for each level, the most research first, named with the server's own word; a plan led by the archetype in a lane
//                  of its own; no evidence: "Not known yet";
//   - Time span    Short, Medium, Longer; then "No end date yet" (the server's `none`); no span: "Not known yet";
//   - Risk         a lane for each word as the server sent it: calm, average, jumpy, then any other in the order it comes; no risk:
//                  "Not known yet".
// Only a lane that holds a plan is drawn. Nothing here counts for a screen: the halves' numbers are the server's `counts`.
// Reads only its arguments. No clock, no I/O.

import { PLANS_HUB_COPY as PLANS } from './hubCopy';

export const BOARD_HALVES = /* @__PURE__ */ Object.freeze({ CHOOSE: 'choose', FOLLOWED: 'followed' });
export const BOARD_SORTS = /* @__PURE__ */ Object.freeze(['confidence', 'span', 'risk']);

/** The one id of a row: a plan's id is its research session's, so it is the same before and after it is followed. */
export const rowIdOf = (row) => (row.kind === BOARD_HALVES.FOLLOWED ? row.planId : row.sessionId);

const LEVELS = /* @__PURE__ */ Object.freeze(['well', 'supported', 'thin']);
const SPANS = /* @__PURE__ */ Object.freeze(['short', 'medium', 'longer', 'none']);
const RISKS = /* @__PURE__ */ Object.freeze(['calm', 'average', 'jumpy']);
/** After every known lane, then the last one. */
const OTHER = 50;
const LAST = 99;

/** A row's lane: its key, its name and its place. */
function laneOf(row, sort) {
  const unknown = { key: 'unknown', title: PLANS.board.notKnown, place: LAST };
  if (sort === 'span') return row.span ? { key: row.span.group, title: PLANS.board.spans[row.span.group], place: SPANS.indexOf(row.span.group) } : unknown;
  if (sort === 'risk') {
    if (!row.risk) return unknown;
    const word = row.risk.word.toLowerCase();
    const place = RISKS.indexOf(word);
    return { key: `word-${word}`, title: row.risk.word, place: place < 0 ? OTHER : place };
  }
  if (row.lead === 'archetype') return { key: 'archetype', title: PLANS.board.fromArchetype, place: OTHER };
  return row.evidence ? { key: row.evidence.level, title: row.evidence.words, place: LEVELS.indexOf(row.evidence.level) } : unknown;
}

/** The lanes of one half, arranged. */
export function lanesOf(rows, sort) {
  const lanes = new Map();
  for (const row of rows) {
    const lane = laneOf(row, sort);
    if (!lanes.has(lane.key)) lanes.set(lane.key, { ...lane, rows: [] });
    lanes.get(lane.key).rows.push(row);
  }
  return [...lanes.values()].sort((a, b) => a.place - b.place);
}

/** What the arrangement measures, said on the board. The confidence line is on every one (the go's board, point 6). */
export function measuresOf(sort) {
  return sort === 'confidence' ? [PLANS.board.confidence] : [PLANS.board[sort], PLANS.board.confidence];
}

/** How many of the ring's three parts are lit: the level, never a number drawn. None without evidence. */
export function ringLitOf(evidence) {
  return evidence ? LEVELS.length - LEVELS.indexOf(evidence.level) : 0;
}

/** The small chart: the index as one line in a `width` by `height` box, or null with no path. No price is known here. */
export function chartLineOf(path, width, height, pad = 3) {
  if (!Array.isArray(path) || path.length < 2) return null;
  const low = Math.min(...path);
  const range = Math.max(...path) - low;
  return path.map((v, i) => {
    const x = (i / (path.length - 1)) * width;
    const y = range === 0 ? height / 2 : pad + (1 - (v - low) / range) * (height - 2 * pad);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}
