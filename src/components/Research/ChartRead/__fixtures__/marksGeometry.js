// src/components/Research/ChartRead/__fixtures__/marksGeometry.js
//
// SE-3 (build prompt of 4 Dec 2026; spec V1.4): the checks every drawn square must pass, read off layoutRuleMarks's ops
// alone — written apart from the layout's own helpers, so a row judges the drawing and not the code that made it. Shared by
// placeMarks.test.js and marksYouCanSee.test.js, so both judge a layout by one measure.

import { SQUARE } from '../ruleMarksPrimitive.js';

const EPS = 1e-9;

/** Every stroke a numbered mark draws, as axis-aligned segments { n, x0, x1, y0, y1, w } (x0 ≤ x1, y0 ≤ y1). */
export function strokesOf(ops) {
  const out = [];
  for (const o of ops) {
    if (typeof o.n !== 'number') continue;
    if (o.op === 'line') out.push({ n: o.n, x0: Math.min(o.x0, o.x1), x1: Math.max(o.x0, o.x1), y0: o.y, y1: o.y, w: o.w });
    if (o.op === 'path') {
      o.points.slice(1).forEach(([x, y], i) => {
        const [px, py] = o.points[i];
        out.push({ n: o.n, x0: Math.min(x, px), x1: Math.max(x, px), y0: Math.min(y, py), y1: Math.max(y, py), w: o.w });
      });
    }
  }
  return out;
}

/** A mark's ends — where its square touches or its hairline lands: a tick's two ends; the touch's bracket's two lower corners. */
export function endsOf(ops, n) {
  const path = ops.find((o) => o.op === 'path' && o.n === n);
  if (path) return [path.points[1], path.points[2]];
  const line = ops.find((o) => o.op === 'line' && o.n === n);
  return line ? [[line.x0, line.y], [line.x1, line.y]] : [];
}

/** The gap (px) between a square op and a segment: 0 where they touch or overlap. */
export const squareGap = (s, g) => Math.hypot(
  Math.max(g.x0 - (s.x + SQUARE), 0, s.x - g.x1),
  Math.max(g.y0 - (s.y + SQUARE / 2), 0, s.y - SQUARE / 2 - g.y1),
);

/** Does a hairline { x0, y0, x1, y1 } pass within a stroke's drawn half-width? Sampled every quarter pixel. */
export function hairCrosses(h, g) {
  const n = Math.max(1, Math.ceil(Math.hypot(h.x1 - h.x0, h.y1 - h.y0) * 4));
  const half = g.w / 2;
  for (let i = 0; i <= n; i += 1) {
    const x = h.x0 + ((h.x1 - h.x0) * i) / n;
    const y = h.y0 + ((h.y1 - h.y0) * i) / n;
    if (x >= g.x0 - half && x <= g.x1 + half && y >= g.y0 - half && y <= g.y1 + half) return true;
  }
  return false;
}

/**
 * Does a hairline pass inside a square's box — half a pixel in from its edge, so the hairline's own square's edge, where it
 * lands, is not inside? Squares are drawn last: a hairline there is hidden under that square, or seems to leave it (review
 * L1-1). Sampled every quarter pixel.
 */
export function hairUnderSquare(h, s) {
  const n = Math.max(1, Math.ceil(Math.hypot(h.x1 - h.x0, h.y1 - h.y0) * 4));
  for (let i = 0; i <= n; i += 1) {
    const x = h.x0 + ((h.x1 - h.x0) * i) / n;
    const y = h.y0 + ((h.y1 - h.y0) * i) / n;
    if (x > s.x + 0.5 && x < s.x + SQUARE - 0.5 && y > s.y - SQUARE / 2 + 0.5 && y < s.y + SQUARE / 2 - 0.5) return true;
  }
  return false;
}

/** Does a square touch an end of its own mark, at that end's height (its left edge on the end, or its right edge)? */
export const touchesOwnEnd = (ops, s) => endsOf(ops, s.n).some(([ex, ey]) => Math.abs(ey - s.y) < EPS
  && (Math.abs(s.x + SQUARE - ex) < EPS || Math.abs(s.x - ex) < EPS));

/**
 * The SE-3 faults of one layout (an empty list: none). For each square: it touches an end of its own mark at that end's
 * height, else exactly one hairline joins an end of its own mark to the square's edge, crosses no other mark's stroke and
 * runs under no other square (review L1-1);
 * no other mark's stroke is nearer the square than its own nearest (V1.4's ownership measure: the gap between the square
 * and a segment); it lies on no other square; it stays inside the pane (`width`, `height`, below `top`).
 * @returns {string[]}
 */
export function se3Faults(ops, { width = null, height = null, top = 0 } = {}) {
  const strokes = strokesOf(ops);
  const squares = ops.filter((o) => o.op === 'square');
  const faults = [];
  for (const s of squares) {
    const own = strokes.filter((g) => g.n === s.n);
    const others = strokes.filter((g) => g.n !== s.n);
    const ends = endsOf(ops, s.n);
    const hairs = ops.filter((o) => o.op === 'hair' && o.n === s.n);
    if (own.length === 0) faults.push(`${s.n}: a square with no mark`);
    if (touchesOwnEnd(ops, s)) {
      if (hairs.length > 0) faults.push(`${s.n}: touches its tick and has a hairline`);
    } else if (hairs.length !== 1) {
      faults.push(`${s.n}: neither touches its tick nor has one hairline`);
    } else {
      const [h] = hairs;
      if (!ends.some(([ex, ey]) => Math.abs(ex - h.x0) < EPS && Math.abs(ey - h.y0) < EPS)) faults.push(`${s.n}: its hairline leaves no end of its own`);
      if (squareGap(s, { x0: h.x1, x1: h.x1, y0: h.y1, y1: h.y1 }) > EPS) faults.push(`${s.n}: its hairline does not reach its square`);
      for (const g of others) if (hairCrosses(h, g)) faults.push(`${s.n}: its hairline crosses mark ${g.n}`);
      for (const t of squares) if (t !== s && hairUnderSquare(h, t)) faults.push(`${s.n}: its hairline runs under square ${t.n}`);
    }
    const d = Math.min(...own.map((g) => squareGap(s, g)));
    for (const g of others) if (squareGap(s, g) < d - EPS) faults.push(`${s.n}: nearer mark ${g.n} than its own`);
    for (const t of squares) if (t !== s && Math.abs(t.x - s.x) < SQUARE && Math.abs(t.y - s.y) < SQUARE) faults.push(`${s.n}: on square ${t.n}`);
    const out = s.x < -EPS || (width !== null && s.x + SQUARE > width + EPS)
      || s.y - SQUARE / 2 < top - EPS || (height !== null && s.y + SQUARE / 2 > height + EPS);
    if (out) faults.push(`${s.n}: outside the pane`);
  }
  return [...new Set(faults)];
}
