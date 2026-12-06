// src/components/Research/ChartRead/ruleMarksPrimitive.js
//
// The Chart view's read — THE RULE'S MARKS ON THE CANDLES (build prompt §4, MK-4 – MK-6, CR-4; Phase 0 point 5;
// spec docs/specs/CHART_READ_SPEC_V1.md). lightweight-charts 5 draws a marker (a shape at a bar) and a price line
// (full width), never a short tick, a bracket or a numbered square. So the marks are a SERIES PRIMITIVE
// (series.attachPrimitive): the library calls its pane view inside its own render pass, after every pan, zoom,
// resize and price-scale drag, and the view places every mark with the library's own timeToCoordinate /
// priceToCoordinate at that moment — a mark cannot drift off its bar, because nothing positions it but the chart.
//
// STYLE (MK-4, CR-4): neutral ink, solid, never red and never dashed. A tick is about seven bars wide, centred
// on its bar, on the record's day (never a line to the chart's edge). Each carries its number in a small square;
// a lit mark is thicker, its square filled, and its value shows on the price scale. The touch is a bracket under
// its three sessions with a short tick at the lowest low. On the Battle chart nothing but one labelled stub at
// the right edge (MK-5): "20-day · daily · Tue close".
//
// THE SETUP'S PLAN LINES (build prompt of 3 Dec 2026, LV-9; round 7 D, E): while the levels card is shown, two lines that
// are NOT marks — Stop and Target, solid (never dashed: the idea line is red-dashed, 💣's rungs gold-dashed), in the plan's
// own colours (the stop's and the target's tokens), each starting at the record's day's bar with a short cap and running to
// the pane's right edge, each labelled with its word, a tinted band between them (split at the close: the reward side and
// the risk side), and a tag on the price scale in its colour. A plan line is never a numbered square, and a mark never
// carries a plan word. With no target (LV-6) the stop line alone, no band. The squares keep off the plan's words and
// lines. A scene without `plan` draws exactly what it drew before (the levels flag off).
//
// Two parts: layoutRuleMarks (pure geometry, Node-testable) and RuleMarksPrimitive (the library's interface).

/** A tick spans this many bars, centred on its own (MK-4). */
export const TICK_BARS = 7;
/** The touch's low tick spans fewer bars, so it sits inside its bracket. */
export const LOW_TICK_BARS = 3;
export const SQUARE = 13;
export const LINE = Object.freeze({ plain: 1.3, lit: 2.4 });
/** The bracket hangs this far under the lowest low (px). */
export const BRACKET_DROP = 8;
/** The Battle chart's stub: this long, at the right edge (px). */
export const STUB_LEN = 34;
/**
 * A lit mark's value label on the price scale is about this tall (px): the library's 12 px axis font with its own
 * paddings (about 21 px), and a pixel to spare. Two labels closer than this overlap (FX-8 fault 2).
 */
export const AXIS_LABEL_H = 22;
/** A moved label's leader runs this far into the pane from the price scale, starting at its own price (px). */
export const LEADER = 10;
/** A square keeps this gap from anything it must not touch (px). */
const GAP = 1;
/**
 * SE-2 (build prompt of 4 Dec 2026): while any mark is lit, every unlit mark — its tick, its square and its number — is drawn
 * at this strength (its ink mixed this far over the paper, opaque); the lit marks in full.
 */
export const UNLIT_STRENGTH = 0.4;
/** SE-3: the hairline joining a square that cannot touch its tick to the tick's end (px wide). */
export const HAIRLINE = 1;
/** FA-7: a numbered square keeps this far (px) along its row from a plan word. */
export const WORD_ROW_CLEAR = 16;
/** NR-4 (build prompt of 5 Dec 2026): a record-day dot keeps at least this far (px) from a mark's tick, square and hairline. */
export const DOT_CLEAR = 3;
/** NR-4: a dot moved off a side goes back to it only once that side clears by this much more (px) — no flicker as the scale settles. */
export const DOT_HYST = 3;
/** NR-5: the 20-day stub's words keep this far (px) from the open pin's caption. */
export const STUB_CAPTION_CLEAR = 2;
/** The stub's words: their box's height and side padding (px), as drawn (9.5 px type). */
export const STUB_WORD_H = 14;
export const STUB_WORD_PAD = 3;
/** NR-4: at most this many hand-backs of the dots' sides in a row with nothing but the price scale changed. */
export const DOT_PUSH_MAX = 3;

/** LV-9: a plan line's width (px) — solid, a little heavier than an unlit mark. */
export const PLAN_LINE = 1.6;
/** The cap marking where a plan line starts, on the record's day (px tall). */
export const PLAN_CAP = 8;
/** The band between the plan lines: its tint. */
export const PLAN_BAND_ALPHA = 0.12;
/** A plan word's centre sits this far off its line (px): clear of a square centred on the line. */
export const PLAN_WORD_OFF = 14;
/** A plan word's box: its height (px), its padding, and a character's width at its font (10 px mono) for placing it. */
export const PLAN_WORD_H = 14;
export const PLAN_WORD_PAD = 3;
export const PLAN_CHAR_W = 6.2;
/** A plan tag's fill on the price scale: its colour at this opacity over the paper, mixed to one opaque colour so the scale's
 * own numbers never show through (review LB1-1 / LB2-3); its text in the colour itself (round 7 D). */
export const PLAN_TAG_ALPHA = 0.22;
/** A plan word's box keeps this far (px) off another line (review LB2-2). */
const WORD_CLEAR = 2;
/** A line of the chart's this close to a plan line reads as one with it (px): neither under its word nor between. */
const SAME_LINE = 3;
/** The plan's room past the last bar keeps this much beyond its widest word and the cap (px). */
const PLAN_ROOM_SPARE = 4;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** A '#rrggbb' (or '#rgb') colour's three channels, or null for any other form. */
const rgbOf = (color) => {
  if (typeof color !== 'string') return null;
  const s = color.trim();
  const long = /^#([0-9a-f]{6})$/i.exec(s);
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  const hex = long ? long[1] : short ? `${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : null;
  return hex ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null;
};

/** `color` at `alpha` over `under` (each '#rrggbb' or '#rgb') as one opaque '#rrggbb', or null for any other form. Pure. */
export function mixHex(color, under, alpha) {
  const a = rgbOf(color);
  const b = rgbOf(under);
  if (!a || !b || !isNum(alpha)) return null;
  const t = clamp(alpha, 0, 1);
  return `#${a.map((v, i) => Math.round(b[i] + (v - b[i]) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Where the plan's lines start — the record's day's bar, kept inside the pane — or null when no plan line is in view. Pure. */
export function planStartX(plan, { toX, width }) {
  if (!plan || !isNum(plan.stop) || typeof toX !== 'function') return null;
  const x = toX(plan.time);
  if (!isNum(x)) return null;
  const W = isNum(width) && width > 0 ? width : null;
  if (W !== null && x > W) return null;
  return Math.max(0, x);
}

/**
 * The plan's drawing (LV-9), in media pixels. Pure.
 * `under`: the band (the reward side, close → target; the risk side, close → stop), each line from the record's day to the
 * right edge, and its cap; drawn before the marks. `words`: Target above its line, Stop below its own, at the right end and
 * inside the pane under the top inset (else on the line's other side); drawn over the marks' lines, and no square is placed
 * on one. `segments`: the plan's strokes, for the squares to keep off. `chartLines`: the ys of the lines the chart draws itself
 * across the pane (its price lines, today's price line), which a word keeps off and never has between it and its own line
 * (review LB2-2).
 * @param {{ stop: number, target: number|null, close?: number, time: number, words?: { stop?: string, target?: string } } | null} plan
 */
export function layoutPlan(plan, { toX, toY, width, height = null, top = 0, chartLines = null }) {
  const none = { under: [], words: [], segments: [] };
  const W = isNum(width) && width > 0 ? width : null;
  if (!plan || W === null) return none;
  const xs = planStartX(plan, { toX, width: W });
  if (xs === null) return none;
  const x = toX(plan.time);
  const ys = toY(plan.stop);
  if (!isNum(ys)) return none;
  const yt = isNum(plan.target) ? toY(plan.target) : null;
  const yc = isNum(plan.close) ? toY(plan.close) : null;
  const H = isNum(height) && height > 0 ? height : null;
  const T = isNum(top) && top > 0 ? top : 0;
  const levels = [{ tone: 'stop', y: ys, word: plan.words?.stop, side: 1 }];
  if (isNum(yt)) levels.unshift({ tone: 'target', y: yt, word: plan.words?.target, side: -1 });
  const under = [];
  if (isNum(yt) && isNum(yc)) {
    under.push({ op: 'band', x0: xs, x1: W, y0: Math.min(yt, yc), y1: Math.max(yt, yc), tone: 'target' });
    under.push({ op: 'band', x0: xs, x1: W, y0: Math.min(yc, ys), y1: Math.max(yc, ys), tone: 'stop' });
  }
  const segments = [];
  for (const l of levels) {
    under.push({ op: 'planLine', x0: xs, x1: W, y: l.y, w: PLAN_LINE, tone: l.tone });
    segments.push({ n: 'plan', x0: xs, x1: W, y0: l.y, y1: l.y, w: PLAN_LINE });
    if (x >= 0 && x <= W) {
      under.push({ op: 'planCap', x, y0: l.y - PLAN_CAP / 2, y1: l.y + PLAN_CAP / 2, w: PLAN_LINE, tone: l.tone });
      segments.push({ n: 'plan', x0: x, x1: x, y0: l.y - PLAN_CAP / 2, y1: l.y + PLAN_CAP / 2, w: PLAN_LINE });
    }
  }
  const lo = T + PLAN_WORD_H / 2;
  const hi = H === null ? Infinity : Math.max(lo, H - PLAN_WORD_H / 2);
  const others = Array.isArray(chartLines) ? chartLines.filter(isNum) : [];
  const planYs = levels.map((l) => l.y);
  const words = [];
  for (const l of levels) {
    if (typeof l.word !== 'string' || !l.word) continue;
    // Review LB2-10 (a): a line off the pane (the price scale dragged) has no word — never one pulled in with no line.
    if (H !== null && (l.y < 0 || l.y > H)) continue;
    let cy = l.y + l.side * PLAN_WORD_OFF;
    if (cy < lo || cy > hi) cy = l.y - l.side * PLAN_WORD_OFF;
    cy = clamp(cy, lo, hi);
    const x1 = W - 1;
    const w = l.word.length * PLAN_CHAR_W + 2 * PLAN_WORD_PAD;
    const box = { x0: x1 - w, x1, y0: cy - PLAN_WORD_H / 2, y1: cy + PLAN_WORD_H / 2 };
    // Two words never on one another (the levels a few pixels apart, or one pushed in from an edge): the later steps clear.
    const prev = words.find((o) => o.y0 < box.y1 && o.y1 > box.y0);
    if (prev) {
      const down = prev.y1 + PLAN_WORD_H / 2;
      cy = down <= hi ? down : prev.y0 - PLAN_WORD_H / 2;
      Object.assign(box, { y0: cy - PLAN_WORD_H / 2, y1: cy + PLAN_WORD_H / 2 });
    }
    // Review LB2-2: a word on another line the chart draws (the idea's lines, S/R, a rung, today's price line), or with one
    // between it and its own line, reads as that line's title. Then the first place with none of those lines under it or
    // between — its other side, centred on its own line, a word's height further out either side — inside the pane, off the
    // other plan line and the other word; where none is, centred on its own line, which runs into it.
    const half = PLAN_WORD_H / 2;
    const cross = (y0, y1, ys) => ys.some((y) => y > y0 - WORD_CLEAR && y < y1 + WORD_CLEAR);
    const parted = (c) => {
      const [a, b] = c > l.y ? [l.y, c + half + WORD_CLEAR] : c < l.y ? [c - half - WORD_CLEAR, l.y] : [c - half - WORD_CLEAR, c + half + WORD_CLEAR];
      return others.some((y) => Math.abs(y - l.y) > SAME_LINE && y > a && y < b);
    };
    const onWord = (c) => words.some((o) => o.y0 < c + half && o.y1 > c - half);
    if (others.length > 0 && parted(cy)) {
      const planOthers = planYs.filter((y) => y !== l.y);
      const free = [l.y - l.side * PLAN_WORD_OFF, l.y, ...[2, 3].flatMap((k) => [l.side, -l.side].map((s) => l.y + s * (PLAN_WORD_OFF + (k - 1) * PLAN_WORD_H)))]
        .find((c) => c >= lo && c <= hi && !parted(c) && !cross(c - half, c + half, planOthers) && !onWord(c));
      const mid = clamp(l.y, lo, hi);
      const at = free ?? (onWord(mid) ? undefined : mid);
      if (at !== undefined) { cy = at; Object.assign(box, { y0: cy - half, y1: cy + half }); }
    }
    words.push({ op: 'planText', x: x1 - PLAN_WORD_PAD, y: cy, text: l.word, tone: l.tone, align: 'right', ...box });
  }
  return { under, words, segments };
}

/**
 * LV-9 (V1.3's reading, review LV2-1): the room the 1D / 1W range leaves past its last bar while the record's levels can
 * be drawn (px) — the widest word with its padding, the cap's half and a little spare — so the plan lines run from the
 * record's day into it and their words sit there, clear of the candles. Round 7 D and J draw that margin. Pure.
 * @param {string[]} words  the plan's words (chartReadCopy.js: Stop, Target)
 */
export function planRoomPx(words) {
  const n = Math.max(0, ...(Array.isArray(words) ? words : []).filter((w) => typeof w === 'string').map((w) => w.length));
  return n > 0 ? Math.ceil(n * PLAN_CHAR_W + 2 * PLAN_WORD_PAD + PLAN_CAP / 2 + PLAN_ROOM_SPARE) : 0;
}

/** SE-3: the gap (px) between a square at (x, cy) and an axis-aligned segment; 0 where they meet. */
function rectToSegment(x, cy, g) {
  const dx = Math.max(Math.min(g.x0, g.x1) - (x + SQUARE), 0, x - Math.max(g.x0, g.x1));
  const dy = Math.max(Math.min(g.y0, g.y1) - (cy + SQUARE / 2), 0, cy - SQUARE / 2 - Math.max(g.y0, g.y1));
  return Math.hypot(dx, dy);
}

/** SE-3: the gap (px) between a square at (x, cy) and a point; 0 where the square touches or holds it. */
function rectToPoint(x, cy, [px, py]) {
  return Math.hypot(Math.max(x - px, 0, px - (x + SQUARE)), Math.max(cy - SQUARE / 2 - py, 0, py - (cy + SQUARE / 2)));
}

/** SE-3: the hairline from a square at [x, cy] to the nearer of its tick's ends: { x0, y0 } the end, { x1, y1 } the square's edge. */
function hairOf([x, cy], ends) {
  const [ex, ey] = ends.map((e) => [e, rectToPoint(x, cy, e)]).sort((p, q) => p[1] - q[1])[0][0];
  return { x0: ex, y0: ey, x1: clamp(ex, x, x + SQUARE), y1: clamp(ey, cy - SQUARE / 2, cy + SQUARE / 2) };
}

/**
 * SE-3: does a hairline pass within an axis-aligned segment's drawn width (and a gap)? Checked a pixel at a time. Review
 * L1-2: along its first (half-width + gap) px — where its own tick's end can sit that close to another mark's stroke — it
 * may pass beside that stroke, never through it (the drawn width alone); before, such an end could have no hairline at all,
 * and the mark no square. Review L1-4: a segment whose box the hairline's box does not reach is never sampled.
 */
function hairMeets(h, g) {
  const bare = g.w / 2;
  const near = bare + GAP;
  const gx0 = Math.min(g.x0, g.x1); const gx1 = Math.max(g.x0, g.x1);
  const gy0 = Math.min(g.y0, g.y1); const gy1 = Math.max(g.y0, g.y1);
  if (Math.max(h.x0, h.x1) <= gx0 - near || Math.min(h.x0, h.x1) >= gx1 + near || Math.max(h.y0, h.y1) <= gy0 - near || Math.min(h.y0, h.y1) >= gy1 + near) return false;
  const len = Math.hypot(h.x1 - h.x0, h.y1 - h.y0);
  for (let i = 0, n = Math.max(1, Math.ceil(len)); i <= n; i += 1) {
    const x = h.x0 + ((h.x1 - h.x0) * i) / n;
    const y = h.y0 + ((h.y1 - h.y0) * i) / n;
    const half = (len * i) / n < near ? bare : near;
    if (x > gx0 - half && x < gx1 + half && y > gy0 - half && y < gy1 + half) return true;
  }
  return false;
}

/**
 * Review L1-1: does a hairline pass inside a square's box at (x, cy)? The squares are drawn last, so a hairline there is
 * hidden under another mark's number (or seems to start from it). A hairline's own square's edge is not inside.
 */
function hairInSquare(h, x, cy) {
  const in0 = 0.5;
  const bx0 = x + in0; const bx1 = x + SQUARE - in0; const by0 = cy - SQUARE / 2 + in0; const by1 = cy + SQUARE / 2 - in0;
  if (Math.max(h.x0, h.x1) <= bx0 || Math.min(h.x0, h.x1) >= bx1 || Math.max(h.y0, h.y1) <= by0 || Math.min(h.y0, h.y1) >= by1) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(h.x1 - h.x0, h.y1 - h.y0) * 4));
  for (let i = 0; i <= n; i += 1) {
    const px = h.x0 + ((h.x1 - h.x0) * i) / n;
    const py = h.y0 + ((h.y1 - h.y0) * i) / n;
    if (px > bx0 && px < bx1 && py > by0 && py < by1) return true;
  }
  return false;
}

/** Does an axis-aligned segment, drawn `w` wide, meet a square at (x, cy)? (FX-8 fault 1) */
function segmentMeetsSquare(s, x, cy) {
  const half = s.w / 2 + GAP;
  return Math.min(s.x0, s.x1) - half < x + SQUARE && Math.max(s.x0, s.x1) + half > x
    && Math.min(s.y0, s.y1) - half < cy + SQUARE / 2 && Math.max(s.y0, s.y1) + half > cy - SQUARE / 2;
}

// ── NR-4: the record-day dots (the library's own series markers) ──────────────────────────────────────────────────────
// lightweight-charts 5.1's marker geometry (series-markers: size, shapeSize, calculateShapeHeight, shapeMargin,
// fillSizeAndY): a marker's shape height and margin from the bar spacing, its circle's drawn radius, and where
// 'aboveBar' / 'belowBar' put it — the bar's high (low) less (plus) half the shape and the bar's running offset.
const ceiledOdd = (x) => { const c = Math.ceil(x); return c % 2 === 0 ? c - 1 : c; };
const ceiledEven = (x) => { const c = Math.ceil(x); return c % 2 !== 0 ? c - 1 : c; };
const markerSize = (barSpacing, k) => ceiledOdd(clamp(barSpacing, 12, 30) * k);
/** A marker's shape height (px) at this bar spacing and size multiplier (the library's calculateShapeHeight × size). Pure. */
export const markerShapeH = (barSpacing, size = 1) => ceiledEven(markerSize(barSpacing, 1)) * (isNum(size) ? Math.max(size, 0) : 1);
/** The margin (px) between a bar and its first marker, and between stacked markers (the library's shapeMargin). Pure. */
export const markerMargin = (barSpacing) => Math.max(markerSize(barSpacing, 0.1), 3);
/** A circle marker's drawn radius (px) for its shape height (the library's drawCircle). Pure. */
export const markerRadius = (shapeH) => (markerSize(shapeH, 0.8) - 1) / 2;
/**
 * NR-4 (the build's browser run): the price scale's margins (px) the library's markers ask for at this bar spacing — the
 * library's series-markers autoscale: a side holding any marker ('aboveBar' / 'belowBar') the whole margin (one and a half
 * shapes and two margins, whatever a marker's size), a side holding none half of it rounded up where any marker is
 * 'inBar', else none (an 'atPrice…' marker asks nothing); null for no markers or no spacing (the library asks nothing).
 * Pure.
 */
export function markersMargins(list, barSpacing) {
  if (!Array.isArray(list) || list.length === 0 || !isNum(barSpacing)) return null;
  const has = (p) => list.some((m) => m?.position === p);
  const whole = markerShapeH(barSpacing, 1) * 1.5 + markerMargin(barSpacing) * 2;
  const side = (p) => (has(p) ? whole : has('inBar') ? Math.ceil(whole / 2) : 0);
  return { above: side('aboveBar'), below: side('belowBar') };
}

/** NR-4: the gap (px) between a dot (a disc) and a mark's axis-aligned stroke drawn `w` wide; negative where they overlap. */
function dotToSegment(d, g) {
  const dx = Math.max(Math.min(g.x0, g.x1) - d.x, 0, d.x - Math.max(g.x0, g.x1));
  const dy = Math.max(Math.min(g.y0, g.y1) - d.y, 0, d.y - Math.max(g.y0, g.y1));
  return Math.hypot(dx, dy) - d.r - (g.w || 0) / 2;
}

/** NR-4: the gap (px) between a dot and any straight segment (a hairline), drawn `w` wide. */
function dotToLine(d, h, w) {
  const vx = h.x1 - h.x0; const vy = h.y1 - h.y0; const L = vx * vx + vy * vy;
  const t = L > 0 ? clamp(((d.x - h.x0) * vx + (d.y - h.y0) * vy) / L, 0, 1) : 0;
  return Math.hypot(d.x - (h.x0 + t * vx), d.y - (h.y0 + t * vy)) - d.r - w / 2;
}

/**
 * NR-4 (build prompt of 5 Dec 2026; founder ruling of 5 Dec): where each bar's record-day dots go while marks are drawn — no
 * dot within DOT_CLEAR of a mark's stroke. First where the library puts them today ('aboveBar'); else the bar's other side
 * ('belowBar'); where both are taken, lifted clear above the bar ('lift': each at its own price, the library's
 * 'atPriceTop', the stack kept) — the first lift, a pixel at a time, that clears every stroke, inside the pane under the
 * top inset; where none does, the place of the three that clears most. No dot is ever dropped. A bar moved off a side
 * goes back to it only once it clears by DOT_HYST more (`was`: its side now). The squares and hairlines keep off the
 * dots placed here (layoutRuleMarks). Below its bar is a place only where the stack stays inside the pane (`bottom`, the
 * pane's height): while a dot is moved the price scale keeps the markers' margins as built (StockChart), so no room is
 * made under the lowest bar for a dot moved there (the build's browser run). Pure.
 * @param {Array<{ x: number, hiY: number, loY: number, dots: Array<{ id: string, size?: number }>, was?: string, liftYs?: number[] }>} bars
 *   each bar's dots in the library's stacking order, at the bar's x, its high's and low's y; `was` its side now, and
 *   lifted, `liftYs` its dots' ys now
 * @param {Array<{ x0, x1, y0, y1, w }>} strokes  every mark's strokes (ticks, brackets)
 * @returns {Array<{ id, side: 'aboveBar'|'belowBar'|'lift', x, y, r, S }>}
 */
export function placeDots(bars, strokes, { spacing, top = 0, bottom = null } = {}) {
  const bs = isNum(spacing) && spacing > 0 ? spacing : 6;
  const margin = markerMargin(bs);
  const T = isNum(top) && top > 0 ? top : 0;
  const B = isNum(bottom) && bottom > 0 ? bottom : Infinity;
  const out = [];
  for (const b of Array.isArray(bars) ? bars : []) {
    if (!isNum(b?.x) || !isNum(b.hiY) || !isNum(b.loY) || !Array.isArray(b.dots) || b.dots.length === 0) continue;
    const geo = b.dots.map((d) => { const S = markerShapeH(bs, d.size); return { id: d.id, S, r: markerRadius(S) }; });
    // The stack on a side, as the library lays it: the first a margin off the bar, each next a shape and a margin further.
    const stack = (side, lift = 0) => {
      let off = margin;
      return geo.map((g) => {
        const y = side === 'belowBar' ? b.loY + g.S / 2 + off : b.hiY - g.S / 2 - off - lift;
        off += g.S + margin;
        return { id: g.id, x: b.x, y, r: g.r, S: g.S };
      });
    };
    const clearOf = (ds) => Math.min(...ds.flatMap((d) => (strokes.length ? strokes.map((g) => dotToSegment(d, g)) : [Infinity])));
    const above = stack('aboveBar');
    const below = stack('belowBar');
    const ca = clearOf(above);
    // Below the bar only where the stack's lowest dot stays inside the pane.
    const cb = Math.max(...below.map((d) => d.y + d.r)) <= B ? clearOf(below) : -Infinity;
    const need = (side) => DOT_CLEAR + (b.was && b.was !== side ? DOT_HYST : 0);
    const topOf = (ds) => Math.min(...ds.map((d) => d.y - d.r));
    let side = null; let at = null;
    if (ca >= need('aboveBar')) { side = 'aboveBar'; at = above; }
    else if (cb >= need('belowBar')) { side = 'belowBar'; at = below; }
    else {
      // Lifted: the least lift that clears every stroke, the stack's top dot staying inside the pane under the inset.
      let best = { c: Math.max(ca, cb), side: ca >= cb ? 'aboveBar' : 'belowBar', ds: ca >= cb ? above : below, lift: null };
      for (let lift = 1; ; lift += 1) {
        const ds = stack('aboveBar', lift);
        if (topOf(ds) < T) break;
        const c = clearOf(ds);
        if (c >= DOT_CLEAR) { best = { c, side: 'lift', ds, lift }; break; }
        if (c > best.c) best = { c, side: 'lift', ds, lift: null };
      }
      // A bar lifted now keeps its lift (`liftYs`: its dots' ys where the library draws them) while it still clears, stays
      // under the inset, and is still a stack on its own bar (review RT1-7): every dot lifted alike over the library's
      // place for it (within a pixel — the price scale has not pressed the stack together or spread it apart), at least
      // not under that place, and no more than DOT_HYST over the least lift that clears now (not spread off its bar).
      // Else lifted afresh. No redraw re-picks a lift that is still the bar's own.
      const kept = b.was === 'lift' && Array.isArray(b.liftYs) && b.liftYs.length === geo.length && b.liftYs.every(isNum)
        ? geo.map((g, i) => ({ id: g.id, x: b.x, y: b.liftYs[i], r: g.r, S: g.S })) : null;
      const lifts = kept ? kept.map((d, i) => above[i].y - d.y) : null;
      const keep = kept !== null && clearOf(kept) >= DOT_CLEAR && topOf(kept) >= T && lifts[0] >= 0
        && lifts.every((l) => Math.abs(l - lifts[0]) <= 1) && (best.lift === null || lifts[0] <= best.lift + DOT_HYST);
      if (keep) { side = 'lift'; at = kept; } else { side = best.side; at = best.ds; }
    }
    for (const d of at) out.push({ op: 'dot', id: d.id, side, x: d.x, y: d.y, r: d.r, S: d.S });
  }
  return out;
}

/** NR-4: a dot's key — its id, else its bar's time and its place in the list. */
export const dotKey = (m, i) => (typeof m?.id === 'string' && m.id ? m.id : `${m?.time}#${i}`);

/**
 * NR-4: the markers as the library is handed them — each where the marks' layout put it (`sides`: key → { side, price }:
 * 'belowBar', or 'lift' at its own price, the library's 'atPriceTop'), else exactly as built (today's place). Pure.
 */
export function dotMarkers(list, sides) {
  if (!(sides instanceof Map) || sides.size === 0 || !Array.isArray(list)) return list;
  return list.map((m, i) => {
    const s = sides.get(dotKey(m, i));
    if (s?.side === 'belowBar') return { ...m, position: 'belowBar' };
    if (s?.side === 'lift' && isNum(s.price)) return { ...m, position: 'atPriceTop', price: s.price };
    return m;
  });
}

/**
 * NR-4: the bars holding a dot the library puts above its bar today, each with its high and low and its dots in the
 * library's stacking order (the list's) — what the marks' layout places. `bars` the chart's ({ time, high, low }). Pure.
 */
export function dotBarsOf(list, bars) {
  const byTime = new Map((Array.isArray(bars) ? bars : []).map((b) => [b?.time, b]));
  const out = new Map();
  (Array.isArray(list) ? list : []).forEach((m, i) => {
    if (!m || (m.position && m.position !== 'aboveBar')) return;
    const b = byTime.get(m.time);
    if (!b || !isNum(b.high) || !isNum(b.low)) return;
    if (!out.has(m.time)) out.set(m.time, { time: m.time, high: b.high, low: b.low, dots: [] });
    out.get(m.time).dots.push({ id: dotKey(m, i), ...(isNum(m.size) ? { size: m.size } : {}) });
  });
  return [...out.values()];
}

/**
 * NR-4: dotBarsOf's bars in the pane's pixels, for placeDots — each with its side now (`sides`) and, lifted, its dots' ys
 * where the library draws them (atPriceTop: the price's y less half the shape). Pure.
 */
export function dotPxBars({ bars, sides }, { toX, toY, spacing }) {
  const s = sides instanceof Map ? sides : new Map();
  return (Array.isArray(bars) ? bars : []).map((b) => {
    const x = toX(b.time);
    const first = s.get(b.dots[0]?.id);
    const was = first?.side === 'belowBar' || first?.side === 'lift' ? first.side : 'aboveBar';
    const liftYs = was === 'lift' ? b.dots.map((d) => { const p = s.get(d.id)?.price; const y = isNum(p) ? toY(p) : null; return isNum(y) ? y - markerShapeH(spacing, d.size) / 2 : null; }) : null;
    return { x, hiY: toY(b.high), loY: toY(b.low), dots: b.dots, was, ...(liftYs ? { liftYs } : {}) };
  });
}

/**
 * The drawing for one scene, in media (CSS) pixels. Pure.
 *
 * FX-8 (the founder's PANW screenshot, 19 Nov): every line and bracket is drawn first and every square last, so a square
 * always sits over a line, never under one; a square goes at its preferred side of its own mark (a tick: left of the
 * tick, else right; the touch: right of its bracket, else left), on the first side that stays inside the pane and meets
 * neither another square nor ANOTHER mark's line — else it steps left from its first side inside the pane until it is
 * clear (review L2-8's rule); a square and a bracket never leave the pane (a square under the price scale is cut off).
 * @param {{ items: Array<{ n, kind: 'tick'|'bracket', time, value, lit, times?: number[] }>, stub?: { value, label } | null }} scene
 * FU-6 (build prompt of 2 Dec 2026): `top`, the height under the pane's top edge that the chart's own overlays cover (the
 * OHLC row, the basis note) — no square is placed above it.
 * @param {{ toX: (time) => number|null, toY: (price) => number|null, spacing: number, width: number, height?: number, top?: number }} at
 * NR-4 (build prompt of 5 Dec 2026): `dots`, each bar's record-day dots (placeDots' bars) — placed first, off the marks'
 * strokes, and taken places for every square and hairline (none within DOT_CLEAR of a dot); returned as { op: 'dot' }
 * ops (the library draws them, StockChart hands it their sides). NR-5: `caption`, the open pin's caption's box in the
 * pane ({ x0, x1, y0, y1 }), which the stub's words never meet (`textWidth` measures them).
 * @returns {Array<object>} ops: { op: 'line', x0, x1, y, w } | { op: 'path', points, w } | { op: 'square', x, y, n, lit } | { op: 'text', x, y, text, align } | { op: 'dot', id, side, x, y, r, S }
 */
export function layoutRuleMarks(scene, { toX, toY, spacing, width, height = null, top = 0, chartLines = null, dots = null, dotSpacing = null, caption = null, textWidth = null }) {
  const W = isNum(width) && width > 0 ? width : null;
  const H = isNum(height) && height > 0 ? height : null;
  const T = isNum(top) && top > 0 ? top : 0;
  // LV-9: the plan (absent: nothing, and the marks are laid out exactly as before); its words off the chart's own lines.
  const plan = layoutPlan(scene?.plan ?? null, { toX, toY, width: W, height: H, top: T, chartLines });
  const lines = [];
  const segments = [...plan.segments]; // { n, x0, x1, y0, y1, w } — every mark's strokes (and the plan's), for the squares to keep off
  const wants = []; // { n, lit, y, sides: [x, …] } — each square's candidate places, in preference
  const pitch = isNum(spacing) && spacing > 0 ? spacing : 6;
  // Review L2B-1: does any of a mark's own strokes fall in the pane? One that does not (panned or zoomed away, or its value
  // off the price scale) draws no square and is never pulled in — the library clips its strokes, as before FX-8.
  const inPane = (x0, x1, y0, y1) => (W === null || (x1 >= 0 && x0 <= W)) && (H === null || (y1 >= 0 && y0 <= H));
  // SE-2: while any mark is lit, every unlit one is drawn at UNLIT_STRENGTH (its tick, square, number and hairline).
  const anyLit = (scene?.items || []).some((m) => m.lit);
  for (const m of scene?.items || []) {
    const y = toY(m.value);
    if (!isNum(y)) continue;
    const w = m.lit ? LINE.lit : LINE.plain;
    const dimmed = anyLit && !m.lit ? { dim: true } : {};
    if (m.kind === 'bracket') {
      const xs = (m.times || []).map(toX);
      const x = toX(m.time);
      if (xs.length !== 3 || !xs.every(isNum) || !isNum(x)) continue;
      const yb = y + BRACKET_DROP;
      const lx0 = x - (LOW_TICK_BARS / 2) * pitch;
      const lx1 = x + (LOW_TICK_BARS / 2) * pitch;
      const rx0 = Math.min(...xs) - pitch / 2;
      const rx1 = Math.max(...xs) + pitch / 2;
      const seen = inPane(Math.min(rx0, lx0), Math.max(rx1, lx1), y, yb);
      // A bracket in view stays inside the pane: the latest bar's half pitch can reach under the price scale.
      const x0 = W === null || !seen ? rx0 : clamp(rx0, 0.5, W - 0.5);
      const x1 = W === null || !seen ? rx1 : clamp(rx1, 0.5, W - 0.5);
      lines.push({ op: 'line', x0: lx0, x1: lx1, y, w, n: m.n, ...dimmed });
      lines.push({ op: 'path', points: [[x0, yb - 4], [x0, yb], [x1, yb], [x1, yb - 4]], w, n: m.n, ...dimmed });
      segments.push({ n: m.n, x0: lx0, x1: lx1, y0: y, y1: y, w }, { n: m.n, x0, x1, y0: yb, y1: yb, w },
        { n: m.n, x0, x1: x0, y0: yb - 4, y1: yb, w }, { n: m.n, x0: x1, x1, y0: yb - 4, y1: yb, w });
      if (seen) wants.push({ n: m.n, lit: !!m.lit, ...dimmed, y: yb, touch: [[x1, yb], [x0 - SQUARE, yb]], ends: [[x1, yb], [x0, yb]] });
      continue;
    }
    const x = toX(m.time);
    if (!isNum(x)) continue;
    const x0 = x - (TICK_BARS / 2) * pitch;
    const x1 = x + (TICK_BARS / 2) * pitch;
    lines.push({ op: 'line', x0, x1, y, w, n: m.n, ...dimmed });
    segments.push({ n: m.n, x0, x1, y0: y, y1: y, w });
    if (inPane(x0, x1, y, y)) wants.push({ n: m.n, lit: !!m.lit, ...dimmed, y, touch: [[x0 - SQUARE, y], [x1, y]], ends: [[x0, y], [x1, y]] });
  }
  // NR-4: the record-day dots, off every mark's stroke (the plan's lines are not marks) — each stroke taken at its lit width,
  // whether it is lit or not, so a card's step (which lights other marks) never moves a dot, and the markers' scale with it.
  const dotOps = Array.isArray(dots) && dots.length > 0
    ? placeDots(dots, segments.filter((g) => typeof g.n === 'number').map((g) => ({ ...g, w: LINE.lit })), { spacing: isNum(dotSpacing) ? dotSpacing : spacing, top: T, bottom: H }) : [];
  const STEP = SQUARE + 2;
  const S2 = SQUARE / 2;
  // SE-3's joined places: the rows tried (the mark's own, then one above and below, … four off), and how many squares out.
  const JOIN_ROWS = [0, -1, 1, -2, 2, -3, 3, -4, 4];
  const JOIN_OUT = 40;
  const fit = (y) => (H === null ? (T > 0 ? Math.max(y, T + S2) : y) : clamp(y, T + S2, H - S2));
  const inside = (x) => x >= 0 && (W === null || x + SQUARE <= W);
  // FA-7 (build prompt of 4 Dec 2026): a square never shares a row with a plan word within WORD_ROW_CLEAR of it (LV-9: the
  // word names a plan line; a square names a mark).
  const nearWord = (x, cy) => plan.words.some((b) => cy - S2 < b.y1 + GAP && cy + S2 > b.y0 - GAP && x < b.x1 + WORD_ROW_CLEAR && x + SQUARE > b.x0 - WORD_ROW_CLEAR);
  const marksOnly = segments.filter((g) => typeof g.n === 'number');
  // Each square's places, in preference — none depends on where another square went.
  const plans = wants.map((s) => {
    const own = marksOnly.filter((g) => g.n === s.n);
    const others = marksOnly.filter((g) => g.n !== s.n);
    const onLine = (x, cy) => segments.some((g) => g.n !== s.n && segmentMeetsSquare(g, x, cy));
    const offPlan = ([px, py]) => inside(px) && !nearWord(px, py) && !plan.segments.some((g) => segmentMeetsSquare(g, px, py));
    const clear = (p) => offPlan(p) && !onLine(p[0], p[1]);
    // SE-3: never where it could be read as another mark's — no other mark's stroke nearer the square than its own.
    const owned = ([px, py]) => { const d = Math.min(...own.map((g) => rectToSegment(px, py, g))); return others.every((g) => rectToSegment(px, py, g) >= d); };
    // SE-3: touching an end of its own tick, at its height — the far side from a plan word on its row first (FA-7), else the
    // mark's own first side (a tick: left; the touch's bracket: right). A touching square is its own and needs no hairline.
    const row = plan.words.filter((b) => s.y - S2 < b.y1 && s.y + S2 > b.y0);
    const fromWords = ([px]) => Math.min(...row.map((b) => Math.max(b.x0 - (px + SQUARE), px - b.x1, 0)));
    const [ta, tb] = s.touch;
    const touch = (row.length > 0 && fromWords(tb) > fromWords(ta) ? [tb, ta] : [ta, tb]).filter(([, py]) => fit(py) === py);
    // Else the nearest place by its distance to an end of the tick, joined to that end by one hairline: out along the row
    // from either end, then a row above and below (over the tick too), up to four rows off and forty squares out — only
    // where it is the mark's own and its hairline crosses no other mark's line (it would join the square to that mark).
    // Review L1-4: the candidates are ordered once; each is judged (its own, off the plan, its hairline clear of every other
    // mark) only when a pass reaches it, and the judgment is kept for the next pass. A pan or a pinch lays out again every
    // frame, and a pass needs only the first few.
    let joinedPlaces = null;
    const joined = () => {
      if (joinedPlaces) return joinedPlaces;
      const xl = Math.min(ta[0], tb[0]);
      const xr = Math.max(ta[0], tb[0]);
      const mids = [];
      for (let x = xl + SQUARE + GAP; x + SQUARE <= xr - GAP; x += STEP) mids.push(x);
      const out = [];
      const add = (x, cy) => {
        for (const [tx, ty] of touch) if (tx === x && ty === cy) return;
        let d = Infinity;
        for (const e of s.ends) d = Math.min(d, rectToPoint(x, cy, e));
        out.push({ p: [x, cy], i: out.length, d, ok: undefined, hair: null, clear: false, joined: true });
      };
      for (const j of JOIN_ROWS) {
        const cy = fit(s.y + j * STEP);
        for (let k = 0; k < JOIN_OUT; k += 1) {
          if (!(j === 0 && k === 0)) { add(xl - k * STEP, cy); add(xr + k * STEP, cy); }
        }
        if (j !== 0) for (const x of mids) add(x, cy);
      }
      joinedPlaces = out.sort((p, q) => p.d - q.d || p.i - q.i);
      return joinedPlaces;
    };
    const judged = (c) => {
      if (c.ok === undefined) {
        c.hair = hairOf(c.p, s.ends);
        c.ok = offPlan(c.p) && owned(c.p) && !others.some((g) => hairMeets(c.hair, g));
        if (c.ok) c.clear = clear(c.p);
      }
      return c.ok;
    };
    // Clear of every square, every other mark's line and the plan (touching, else joined); else with another mark's line
    // passing under it (the squares are drawn last, so no line crosses a number) — touching, else joined. Never on another
    // square, never near a plan word, never another mark's: where no such place is left, no square (a question, V1.4).
    const places = (free) => {
      const t = touch.filter(([px, py]) => free(px, py)).map((p) => ({ p, clear: clear(p), joined: false }));
      const touchClear = t.find((c) => c.clear);
      if (touchClear) return touchClear;
      // The nearest free joined place that is clear; else the first free one (j0), after a touching place off the plan.
      let j0 = null;
      for (const c of joined()) {
        if (!judged(c) || !free(c.p[0], c.p[1], c.hair)) continue;
        if (c.clear) return c;
        j0 ??= c;
      }
      // a plan stroke under a touching square only where nothing else is left (review LB1-3)
      return t.find((c) => offPlan(c.p)) ?? j0 ?? t.find((c) => inside(c.p[0]) && !nearWord(c.p[0], c.p[1])) ?? null;
    };
    return { s, places };
  });
  // SE-3: one pass places the squares in an order — the lit marks first (the shown card cites them), then the rest. Where a
  // pass leaves squares with no place of their own, those go first in the next pass (at most one pass a square): the pass
  // that leaves fewest squares off (the lit ones first), then fewest hairlines, is drawn.
  const litFirst = (list) => [...list.filter((p) => p.s.lit), ...list.filter((p) => !p.s.lit)];
  const pass = (order) => {
    const placed = [];
    const hairs = [];
    // Review L1-1: a place is free when it meets no square placed before it, covers no hairline drawn before it, and — joined
    // — its own hairline runs under no square placed before it.
    // NR-4: and it keeps DOT_CLEAR off every record-day dot, its hairline too.
    const free = (x, cy, hair = null) => !placed.some((p) => Math.abs(p.x - x) < SQUARE + GAP && Math.abs(p.y - cy) < SQUARE + GAP)
      && !hairs.some((h) => hairInSquare(h, x, cy))
      && !(hair && placed.some((p) => hairInSquare(hair, p.x, p.y)))
      && !dotOps.some((d) => rectToPoint(x, cy, [d.x, d.y]) < d.r + DOT_CLEAR)
      && !(hair && dotOps.some((d) => dotToLine(d, hair, HAIRLINE) < DOT_CLEAR));
    const out = [];
    for (const { s, places } of order) {
      const c = places(free);
      if (!c) continue;
      const [x, cy] = c.p;
      placed.push({ x, y: cy });
      if (c.joined) hairs.push(hairOf(c.p, s.ends));
      out.push({ s, x, cy, joined: c.joined });
    }
    const off = order.filter(({ s }) => !out.some((o) => o.s === s));
    return { out, off, score: [off.filter(({ s }) => s.lit).length, off.length, out.filter((o) => o.joined).length] };
  };
  const fewer = (a, b) => { const i = a.score.findIndex((v, k) => v !== b.score[k]); return i >= 0 && a.score[i] < b.score[i]; };
  let order = litFirst(plans);
  let best = pass(order);
  for (let last = best, k = 0; k < plans.length && last.off.length > 0; k += 1) {
    order = [...last.off, ...order.filter((p) => !last.off.includes(p))];
    last = pass(order);
    if (fewer(last, best)) best = last;
  }
  const hairs = best.out.filter((o) => o.joined).map(({ s, x, cy }) => ({ op: 'hair', ...hairOf([x, cy], s.ends), w: HAIRLINE, n: s.n, ...(s.dim ? { dim: true } : {}) }));
  const squares = best.out.map(({ s, x, cy }) => ({ op: 'square', x, y: cy, n: s.n, lit: s.lit, ...(s.dim ? { dim: true } : {}) }))
    .sort((p, q) => wants.findIndex((s) => s.n === p.n) - wants.findIndex((s) => s.n === q.n));
  // The plan under every mark; the hairlines over the marks' lines, under the plan's words; the squares last (FX-8).
  const ops = [...plan.under, ...lines, ...hairs, ...plan.words, ...squares, ...dotOps];
  if (scene?.stub && isNum(scene.stub.value)) {
    const y = toY(scene.stub.value);
    if (isNum(y) && isNum(width)) {
      ops.push({ op: 'line', x0: width - STUB_LEN, x1: width, y, w: LINE.plain, n: 'stub' });
      // NR-5 (build prompt of 5 Dec 2026): where the words would meet the open pin's caption, they go to their line's other
      // side from the caption (wholly off the line), and above the caption where that side still meets it or leaves the
      // pane; the caption keeps its place.
      const x = width - STUB_LEN - 6;
      let ty = y;
      const cap = caption && [caption.x0, caption.x1, caption.y0, caption.y1].every(isNum) ? caption : null;
      const tw = typeof textWidth === 'function' ? textWidth(scene.stub.label) : null;
      if (cap && isNum(tw)) {
        const K = STUB_CAPTION_CLEAR;
        const meets = (cy) => x - tw - STUB_WORD_PAD < cap.x1 + K && x + STUB_WORD_PAD > cap.x0 - K && cy - STUB_WORD_H / 2 < cap.y1 + K && cy + STUB_WORD_H / 2 > cap.y0 - K;
        if (meets(y)) {
          const half = LINE.plain / 2 + K + STUB_WORD_H / 2;
          const away = y <= (cap.y0 + cap.y1) / 2 ? y - half : y + half;
          const inPaneY = (cy) => cy - STUB_WORD_H / 2 >= 0 && (H === null || cy + STUB_WORD_H / 2 <= H);
          // Where the other side still meets it (the line runs through the caption) or leaves the pane: above the caption.
          ty = !meets(away) && inPaneY(away) ? away : Math.min(y - half, cap.y0 - K - STUB_WORD_H / 2);
        }
      }
      ops.push({ op: 'text', x, y: ty, text: scene.stub.label, align: 'right', ...(ty !== y ? { moved: true } : {}) });
    }
  }
  return ops;
}

/**
 * The lit marks' values on the price scale (MK-4): [{ n, y, labelY, text }], highest first. Pure.
 *
 * FX-8 fault 2: labels closer than AXIS_LABEL_H overlap, and the library's own stacking moves a label's tick with it (it
 * then points at no price). So each run of close labels is stacked here, a full label apart and centred on its prices'
 * mean, kept inside the pane's height; `y` stays the value's own coordinate, and a moved label gets a leader from it
 * (leaderOps), so each label still points at its own price.
 *
 * `fixed` (review LV2-2; NR-3, build prompt of 5 Dec 2026): the coordinates of labels the library draws itself and never
 * moves — today's price (the series' last value), and any price line's own tag — handed with or without a plan in the
 * scene: a run of labels that reaches one is laid around it (that label keeps its place), so no tag or mark's label ever
 * covers today's price; where the pane cannot hold the run around it, the run runs past the pane's edge (the scale clips
 * it) rather than over it. Never returned.
 *
 * LT-2 (build prompt of 5 Dec 2026): while the plan's Target tag shows and the target is mark 5's value to the cent, the
 * scale carries that price once — the Target's tag; mark 5's own label goes (its square, tick and number stay).
 */
export function axisLabels(scene, { toY, format, height = null, toX = null, width = null, fixed = null }) {
  const H = isNum(height) && height > 0 ? height : null;
  const out = [];
  // LV-9: the plan's tags, while its lines are in view — first, so at one price (the target IS mark 5's value) the tag
  // sits above the mark's label; both are stacked like any two close labels, each with its own leader.
  const plan = scene?.plan;
  let targetTag = null;
  if (plan && planStartX(plan, { toX, width }) !== null) {
    for (const [tone, v] of [['target', plan.target], ['stop', plan.stop]]) {
      const y = isNum(v) ? toY(v) : null;
      if (isNum(y)) { out.push({ n: tone, y, labelY: y, text: format(v), tone }); if (tone === 'target') targetTag = v; }
    }
  }
  const cents = (v) => Math.round(v * 100);
  for (const m of scene?.items || []) {
    if (!m.lit) continue;
    // LT-2: one tag for one price — the Target's, while it shows and mark 5 is its price to the cent.
    if (m.n === 5 && targetTag !== null && isNum(m.value) && cents(m.value) === cents(targetTag)) continue;
    const y = toY(m.value);
    if (isNum(y)) out.push({ n: m.n, y, labelY: y, text: format(m.value) });
  }
  out.sort((a, b) => a.y - b.y);
  const pinned = out.length > 0 && Array.isArray(fixed) ? fixed.filter(isNum).map((y) => ({ y, labelY: y, pinned: true })) : [];
  const all = [...out, ...pinned].sort((a, b) => a.y - b.y);
  let groups = all.map((l) => [l]);
  const S = AXIS_LABEL_H;
  // A run holding labels the library draws keeps every one of them where it is (review LV2-2); the rest go into the gaps
  // between them and the pane's edges, in order, a full label apart — the split over the gaps that moves them least
  // (review LB2-4: they were laid a full label from the first pin alone, with no clamp to the pane). False where no
  // split fits.
  // NR-3: `edges` false — the first and last gaps run past the pane's edges, so a split always exists.
  const layPinned = (g, edges = true) => {
    const pins = g.filter((l) => l.pinned).map((l) => l.y).sort((a, b) => a - b);
    const free = g.filter((l) => !l.pinned);
    const gaps = [];
    let from = H === null || !edges ? -Infinity : S / 2;
    for (const p of pins) { gaps.push([from, p - S]); from = p + S; }
    gaps.push([from, H === null || !edges ? Infinity : H - S / 2]);
    let best = null;
    const place = (k, start, ys, cost) => {
      if (k === gaps.length) { if (start === free.length && (best === null || cost < best.cost)) best = { cost, ys }; return; }
      for (let n = 0; start + n <= free.length; n++) {
        if (n === 0) { place(k + 1, start, ys, cost); continue; }
        const [a, b] = gaps[k];
        const span = (n - 1) * S;
        if (b - a < span - 1e-9) break;
        const run = free.slice(start, start + n);
        const top = clamp(run.reduce((s, l) => s + l.y, 0) / n - span / 2, a, b - span);
        const at = run.map((_, i) => top + i * S);
        place(k + 1, start + n, [...ys, ...at], cost + run.reduce((s, l, i) => s + Math.abs(at[i] - l.y), 0));
      }
    };
    place(0, 0, [], 0);
    if (!best) return false;
    free.forEach((l, i) => { l.labelY = best.ys[i]; });
    return true;
  };
  const lay = (g) => {
    // NR-3: a run holding a label the library draws is always laid around it — inside the pane where it fits, else past its edge.
    if (g.some((l) => l.pinned) && (layPinned(g) || layPinned(g, false))) return;
    // Stacked about their mean, inside the pane (a pinned label, where no split fits, is passed over).
    const m = g.filter((l) => !l.pinned);
    if (m.length === 0) return;
    const mean = m.reduce((s, l) => s + l.y, 0) / m.length;
    let top = mean - ((m.length - 1) * S) / 2;
    if (H !== null) top = clamp(top, S / 2, Math.max(S / 2, H - S / 2 - (m.length - 1) * S));
    m.forEach((l, i) => { l.labelY = m.length === 1 && H === null ? l.y : top + i * S; });
  };
  const ends = (g) => { const ys = g.map((l) => l.labelY); return [Math.min(...ys), Math.max(...ys)]; };
  for (let merged = true; merged;) {
    merged = false;
    groups.forEach(lay);
    for (let i = 0; i + 1 < groups.length; i++) {
      if (ends(groups[i])[1] + S > ends(groups[i + 1])[0]) {
        groups = [...groups.slice(0, i), [...groups[i], ...groups[i + 1]], ...groups.slice(i + 2)];
        merged = true;
        break;
      }
    }
  }
  return out;
}

/** A leader for each moved label (FX-8 fault 2): from its own price at the pane's right edge to its label. Pure. */
export function leaderOps(labels, width) {
  if (!isNum(width)) return [];
  return (labels || []).filter((l) => Math.abs(l.labelY - l.y) > 0.5)
    .map((l) => ({ op: 'path', points: [[width - LEADER, l.y], [width - LEADER / 2, l.y], [width, l.labelY]], w: 1, n: l.n, ...(l.tone ? { tone: l.tone } : {}) }));
}

/**
 * The draw order with the leaders (review LB2-10 b): before the first plan word, so a word's paper box sits over a leader
 * that runs under it; with no plan word, last, as before. Pure.
 */
export function withLeaders(ops, leaders) {
  const i = ops.findIndex((o) => o.op === 'planText');
  return i < 0 ? [...ops, ...leaders] : [...ops.slice(0, i), ...leaders, ...ops.slice(i)];
}

/** The library's interface. One instance per candle series; setScene + requestUpdate, never a rebuild. */
export class RuleMarksPrimitive {
  /**
   * `plan`: the plan lines' colours, { stop, target } (LV-9); absent, the ink. `fixedPrices`: () => the prices of the price
   * lines whose own tags show (review LV2-2), read while the plan is drawn. `linePrices`: () => the prices of every price
   * line the chart draws across the pane, for the plan's words to keep off (review LB2-2), read while the plan is drawn.
   */
  // NR-4: `dots`: () => { bars, sides } (dotBarsOf's bars; the sides the library draws them at now) while the dots are
  // the layout's to place, else null; `onDots(sides)` hands back new sides (deferred, only on a change). NR-5: `caption`:
  // () => the open pin's caption's box in the pane, or null; `stubBack`: { fill, stroke }, the caption's backing for the
  // stub's words (absent: the paper at 0.84, as before).
  constructor({ ink, paper, font, format, plan = null, fixedPrices = null, linePrices = null, dots = null, onDots = null, caption = null, stubBack = null }) {
    this.colors = { ink, paper };
    this.dots = typeof dots === 'function' ? dots : null;
    this.onDots = typeof onDots === 'function' ? onDots : null;
    this.caption = typeof caption === 'function' ? caption : null;
    this.stubBack = stubBack && typeof stubBack.fill === 'string' ? stubBack : null;
    this.planColors = { stop: plan?.stop || ink, target: plan?.target || ink };
    this.fixedPrices = typeof fixedPrices === 'function' ? fixedPrices : null;
    this.linePrices = typeof linePrices === 'function' ? linePrices : null;
    this.font = font;
    this.format = format;
    this.scene = { items: [], stub: null };
    this.attachedTo = null;
    const self = this;
    this._paneView = {
      zOrder: () => 'top',
      renderer: () => ({ draw: (target) => self._draw(target) }),
    };
  }

  attached(param) { this.attachedTo = param; }

  detached() {
    this.attachedTo = null;
    if (this._dotTimer) { clearTimeout(this._dotTimer); this._dotTimer = null; this._dotNext = null; }
  }

  setScene(scene) {
    this.scene = scene || { items: [], stub: null };
    this._layoutCache = null;
    if (this.attachedTo && typeof this.attachedTo.requestUpdate === 'function') this.attachedTo.requestUpdate();
  }

  /** FU-6: the height under the pane's top edge that the chart's overlays cover; no square is placed above it. */
  setTopInset(px) {
    const next = isNum(px) && px > 0 ? px : 0;
    if (next === (this.topInset || 0)) return;
    this.topInset = next;
    if (this.attachedTo && typeof this.attachedTo.requestUpdate === 'function') this.attachedTo.requestUpdate();
  }

  /** NR-4 / NR-5: the dots or the caption changed — the next draw lays out afresh. */
  refresh() {
    this._layoutCache = null;
    if (this.attachedTo && typeof this.attachedTo.requestUpdate === 'function') this.attachedTo.requestUpdate();
  }

  updateAllViews() {}

  /**
   * The price scale takes in the shown marks that are drawn in view, and the Battle stub always (review L2-5: a value
   * outside the bars' own range was drawn off the pane — the stub vanished). The Battle chart's scale already takes in
   * its entry and rung lines the same way (StockChart BC2-5).
   *
   * Review L2-1 of the follow-up build (2 Dec 2026): a mark is drawn while any of its strokes is in view — a tick spans
   * TICK_BARS bars centred on its own bar, the touch its three sessions' bracket and its low tick — so the scale takes it
   * in for exactly as long. Taking in only marks whose OWN bar was in view left a tick half in view after a pan drawn
   * off the scale (under the OHLC row, FU-6), and its square pushed down below the inset, apart from it.
   */
  autoscaleInfo(start, end) {
    const a = this.attachedTo;
    const ts = a?.chart?.timeScale?.();
    const index = (t) => (ts && typeof ts.timeToIndex === 'function' ? ts.timeToIndex(t, false) : null);
    const values = [];
    for (const m of this.scene.items || []) {
      const i = index(m.time);
      if (!isNum(m.value) || !isNum(i)) continue;
      let lo = i - TICK_BARS / 2;
      let hi = i + TICK_BARS / 2;
      if (m.kind === 'bracket') {
        const js = (m.times || []).map(index).filter(isNum);
        lo = Math.min(i - LOW_TICK_BARS / 2, ...js.map((j) => j - 0.5));
        hi = Math.max(i + LOW_TICK_BARS / 2, ...js.map((j) => j + 0.5));
      }
      if (hi >= start && lo <= end) values.push(m.value);
    }
    if (this.scene.stub && isNum(this.scene.stub.value)) values.push(this.scene.stub.value);
    // LV-9: the plan's lines run from the record's day to the right edge — in view while that day is not past the right
    // edge, and the scale takes in both levels for exactly as long (a target above every bar is never drawn off the pane).
    // FA-9 (build prompt of 4 Dec 2026): where the levels card exists the scene carries its levels for the scale on every
    // card (`planScale`), drawn or not — one rule for both, so the range is the same on every card.
    const plan = this.scene.planScale ?? this.scene.plan;
    if (plan && isNum(plan.stop)) {
      const i = index(plan.time);
      if (isNum(i) && i <= end) values.push(plan.stop, ...(isNum(plan.target) ? [plan.target] : []));
    }
    return values.length ? { priceRange: { minValue: Math.min(...values), maxValue: Math.max(...values) } } : null;
  }

  paneViews() { return [this._paneView]; }

  /** The pane's height from the library (FX-8: a label is kept inside it), or null. */
  _paneHeight() {
    try {
      const h = this.attachedTo?.chart?.paneSize?.()?.height;
      return isNum(h) ? h : null;
    } catch {
      return null;
    }
  }

  /** The pane's width from the library (LV-9: a plan tag shows while its line is in view), or null. */
  _paneWidth() {
    try {
      const w = this.attachedTo?.chart?.paneSize?.()?.width;
      return isNum(w) ? w : null;
    } catch {
      return null;
    }
  }

  /**
   * Review LV2-2; NR-3 (build prompt of 5 Dec 2026): with or without a plan in the scene, where the labels the library
   * draws itself sit — its last-value tag (the last bar in view's price: review RT1-3) and each price line's own tag — so
   * the tags and the marks' labels stack around them.
   */
  _fixedYs(toY) {
    return this._pricedYs(toY, this.fixedPrices, true, true);
  }

  /** Review LB2-2: while the plan is in the scene, the lines the chart draws itself — today's price line (the series' last
   * bar) and every price line — for the plan's words to keep off. Else none. */
  _lineYs(toY) {
    return this._pricedYs(toY, this.linePrices);
  }

  /**
   * The last price and `more`'s prices as ys — while the plan is in the scene (or `always`); else none. The last price is
   * the tag's (`tag`: the library's last-value tag shows the last bar in view, lastValueData(false) — panned back, not the
   * series' last bar; nothing in view, no tag; review RT1-3), else the price line's (the series' last bar).
   */
  _pricedYs(toY, more, always = false, tag = false) {
    if (!always && !this.scene?.plan) return [];
    const prices = [];
    try {
      const series = this.attachedTo?.series;
      let v = null;
      if (tag) {
        const d = series?.lastValueData?.(false);
        v = d && d.noData !== true ? d.price : null;
      } else {
        const last = series?.dataByIndex?.(Number.MAX_SAFE_INTEGER, -1);
        v = last && (isNum(last.close) ? last.close : last.value);
      }
      if (isNum(v)) prices.push(v);
    } catch { /* no bar */ }
    try {
      for (const p of more?.() || []) if (isNum(p)) prices.push(p);
    } catch { /* none */ }
    return prices.map(toY).filter(isNum);
  }

  /** A plan tag's colours (LV-9; review LB1-1): opaque — the tone's colour at PLAN_TAG_ALPHA over the paper, its text in the
   * colour; else (a paper or colour that is not hex) filled with the colour, paper text. */
  _tagColors(tone) {
    const c = this.planColors[tone] || this.colors.ink;
    const back = mixHex(c, this.colors.paper, PLAN_TAG_ALPHA);
    return back ? { textColor: c, backColor: back } : { textColor: this.colors.paper, backColor: c };
  }

  /**
   * The lit marks' labels, already stacked (FX-8 fault 2): each at a FIXED coordinate, so the library's own overlap
   * fixing never moves it (and its tick) again; a moved label shows no library tick — its leader, drawn in the pane,
   * runs from its own price to it.
   */
  priceAxisViews() {
    const a = this.attachedTo;
    if (!a) return [];
    const toY = (p) => a.series.priceToCoordinate(p);
    // The time scale and the pane's width only for the plan (review LB3-5: no read PR A never made, while off).
    const ts = this.scene.plan ? a.chart?.timeScale?.() : null;
    const toX = ts && typeof ts.timeToCoordinate === 'function' ? (t) => ts.timeToCoordinate(t) : null;
    return axisLabels(this.scene, { toY, format: this.format, height: this._paneHeight(), toX, width: this.scene.plan ? this._paneWidth() : null, fixed: this._fixedYs(toY) }).map((l) => {
      const c = l.tone ? this._tagColors(l.tone) : { textColor: this.colors.paper, backColor: this.colors.ink };
      return {
        coordinate: () => l.labelY, fixedCoordinate: () => l.labelY, text: () => l.text, textColor: () => c.textColor, backColor: () => c.backColor,
        visible: () => true, tickVisible: () => Math.abs(l.labelY - l.y) <= 0.5,
      };
    });
  }

  /** The current spacing between two bars, from the library itself (it changes with every zoom). */
  _spacing() {
    const ts = this.attachedTo?.chart?.timeScale?.();
    if (!ts || typeof ts.logicalToCoordinate !== 'function') return null;
    const a = ts.logicalToCoordinate(0);
    const b = ts.logicalToCoordinate(1);
    return isNum(a) && isNum(b) ? Math.abs(b - a) : null;
  }

  /**
   * SE-3: the layout for this draw — reused while nothing it read has changed (the scene, the pane, the inset, the bars'
   * spacing, the chart's own lines and every coordinate the layout asked the library for), so a crosshair's move does not
   * lay the squares out again (pinched out, about 1.5 ms). Any change lays them out afresh. `_layouts` counts the layouts.
   */
  _layoutOps(at, width, height, chartLines, textWidth = null) {
    const top = this.topInset || 0;
    const c = this._layoutCache;
    // NR-4: the dots only while marks are drawn; NR-5: the caption only with the stub.
    const dotIn = (this.scene.items || []).length > 0 && this.dots ? this.dots() : null;
    const caption = this.scene.stub && this.caption ? this.caption() : null;
    const sameLines = (p, q) => p.length === q.length && p.every((v, i) => Object.is(v, q[i]));
    if (c && c.scene === this.scene && c.width === width && c.height === height && c.top === top && Object.is(c.spacing, at.spacing)
      && c.dotIn === dotIn && c.caption === caption && Object.is(c.dotSpacing, dotIn ? at.dotSpacing : null)
      && sameLines(c.chartLines, chartLines) && c.calls.every(([f, arg, v]) => Object.is(at[f](arg), v))) return c.ops;
    const calls = [];
    const ask = (f) => (arg) => { const v = at[f](arg); calls.push([f, arg, v]); return v; };
    const dotSpacing = dotIn ? at.dotSpacing : null;
    const dots = dotIn ? dotPxBars(dotIn, { toX: ask('toX'), toY: ask('toY'), spacing: isNum(dotSpacing) ? dotSpacing : at.spacing }) : null;
    const ops = layoutRuleMarks(this.scene, { toX: ask('toX'), toY: ask('toY'), spacing: at.spacing, width, height, top, chartLines, dots, dotSpacing, caption, textWidth });
    this._layouts = (this._layouts || 0) + 1;
    this._layoutCache = { scene: this.scene, width, height, top, spacing: at.spacing, dotIn, caption, dotSpacing, chartLines: [...chartLines], calls, ops };
    if (dotIn) this._syncDots(ops, dotIn, at, width, height);
    return ops;
  }

  /**
   * NR-4: hands the dots' new sides back (once, deferred) where the layout moved any. A lifted dot's price is where the
   * library's 'atPriceTop' draws it at the layout's y. A run of hand-backs with nothing else changed (the scene, the dots,
   * the bars in view, the pane) stops at DOT_PUSH_MAX — a change of side moves the price scale, and the scale the sides.
   */
  _syncDots(ops, dotIn, at, width, height) {
    const toPrice = (y) => { try { return this.attachedTo?.series?.coordinateToPrice?.(y) ?? null; } catch { return null; } };
    const next = new Map();
    for (const o of ops) {
      if (o.op !== 'dot' || o.side === 'aboveBar') continue;
      if (o.side === 'belowBar') { next.set(o.id, { side: 'belowBar' }); continue; }
      const price = toPrice(o.y + o.S / 2);
      if (isNum(price)) next.set(o.id, { side: 'lift', price });
    }
    const cur = dotIn.sides instanceof Map ? dotIn.sides : new Map();
    const same = next.size === cur.size && [...next].every(([k, v]) => {
      const c = cur.get(k);
      if (!c || c.side !== v.side) return false;
      return v.side !== 'lift' || Math.abs(at.toY(c.price) - at.toY(v.price)) < 0.5;
    });
    // A side that takes ends the run (review RT1-4): only hand-backs that never take, one after another, count to the stop.
    if (same) { this._dotRun = null; return; }
    let range = null;
    try { range = this.attachedTo?.chart?.timeScale?.()?.getVisibleLogicalRange?.() ?? null; } catch { range = null; }
    const key = [range?.from, range?.to, width, height].join('|');
    const run = this._dotRun;
    const n = run && run.scene === this.scene && run.bars === dotIn.bars && run.key === key ? run.n + 1 : 1;
    this._dotRun = { scene: this.scene, bars: dotIn.bars, key, n };
    if (n > DOT_PUSH_MAX || !this.onDots) return;
    this._dotNext = next;
    if (this._dotTimer) return;
    this._dotTimer = setTimeout(() => {
      this._dotTimer = null;
      const sides = this._dotNext;
      this._dotNext = null;
      if (sides && this.attachedTo && this.onDots) this.onDots(sides);
    }, 0);
  }

  _draw(target) {
    const a = this.attachedTo;
    if (!a) return;
    const ts = a.chart.timeScale();
    // NR-4: the markers' own bar spacing (the time scale's option, as the library sizes them).
    let dotSpacing = null;
    try { dotSpacing = ts.options?.()?.barSpacing ?? null; } catch { dotSpacing = null; }
    const at = { toX: (t) => ts.timeToCoordinate(t), toY: (p) => a.series.priceToCoordinate(p), spacing: this._spacing(), dotSpacing };
    target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
      // The marks, then each moved axis label's leader (FX-8 fault 2), placed with the same pane height as the labels.
      const labels = axisLabels(this.scene, { toY: at.toY, format: this.format, height: mediaSize.height, toX: at.toX, width: mediaSize.width, fixed: this._fixedYs(at.toY) });
      // NR-5: the stub's words measured in their own type, for the caption to keep off.
      const textWidth = (t) => { ctx.font = `9.5px ${this.font}`; return ctx.measureText(t).width; };
      const ops = withLeaders(this._layoutOps(at, mediaSize.width, mediaSize.height, this._lineYs(at.toY), textWidth), leaderOps(labels, mediaSize.width));
      const { ink, paper } = this.colors;
      // SE-2: an unlit mark's ink while another is lit — mixed over the paper (opaque); where a colour is not hex, at that alpha.
      const faint = mixHex(ink, paper, UNLIT_STRENGTH);
      const inkOf = (o) => (o.dim && faint ? faint : ink);
      const fade = (o) => { ctx.globalAlpha = o.dim && !faint ? UNLIT_STRENGTH : 1; };
      const toneOf = (o) => (o.tone ? this.planColors[o.tone] || ink : inkOf(o));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([]); // never dashed (MK-4; LV-9: the plan lines are solid too)
      for (const o of ops) {
        if (o.op === 'line') {
          fade(o);
          ctx.strokeStyle = inkOf(o); ctx.lineWidth = o.w;
          ctx.beginPath(); ctx.moveTo(o.x0, o.y); ctx.lineTo(o.x1, o.y); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (o.op === 'path') {
          fade(o);
          ctx.strokeStyle = toneOf(o); ctx.lineWidth = o.w;
          ctx.beginPath(); o.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (o.op === 'hair') {
          // SE-3: a square that cannot touch its tick, joined to the tick's end.
          fade(o);
          ctx.strokeStyle = inkOf(o); ctx.lineWidth = o.w;
          ctx.beginPath(); ctx.moveTo(o.x0, o.y0); ctx.lineTo(o.x1, o.y1); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (o.op === 'band') {
          ctx.fillStyle = toneOf(o);
          ctx.globalAlpha = PLAN_BAND_ALPHA;
          ctx.fillRect(o.x0, o.y0, o.x1 - o.x0, o.y1 - o.y0);
          ctx.globalAlpha = 1;
        } else if (o.op === 'planLine') {
          ctx.strokeStyle = toneOf(o); ctx.lineWidth = o.w;
          ctx.beginPath(); ctx.moveTo(o.x0, o.y); ctx.lineTo(o.x1, o.y); ctx.stroke();
        } else if (o.op === 'planCap') {
          ctx.strokeStyle = toneOf(o); ctx.lineWidth = o.w;
          ctx.beginPath(); ctx.moveTo(o.x, o.y0); ctx.lineTo(o.x, o.y1); ctx.stroke();
        } else if (o.op === 'planText') {
          ctx.font = `600 10px ${this.font}`;
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          const w = ctx.measureText(o.text).width;
          ctx.fillStyle = paper;
          ctx.globalAlpha = 0.84;
          ctx.fillRect(o.x - w - PLAN_WORD_PAD, o.y - PLAN_WORD_H / 2, w + 2 * PLAN_WORD_PAD, PLAN_WORD_H);
          ctx.globalAlpha = 1;
          ctx.fillStyle = toneOf(o);
          ctx.fillText(o.text, o.x, o.y + 0.5);
        } else if (o.op === 'square') {
          const top = o.y - SQUARE / 2;
          ctx.lineWidth = 1;
          ctx.fillStyle = o.lit ? ink : paper;
          ctx.strokeStyle = inkOf(o);
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') ctx.roundRect(o.x, top, SQUARE, SQUARE, 3); else ctx.rect(o.x, top, SQUARE, SQUARE);
          ctx.fill();
          fade(o);
          ctx.stroke();
          ctx.fillStyle = o.lit ? paper : inkOf(o);
          ctx.font = `700 9px ${this.font}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(o.n), o.x + SQUARE / 2, o.y + 0.5);
          ctx.globalAlpha = 1;
        } else if (o.op === 'text') {
          ctx.font = `9.5px ${this.font}`;
          ctx.textAlign = o.align === 'right' ? 'right' : 'left'; ctx.textBaseline = 'middle';
          const w = ctx.measureText(o.text).width;
          const bx = o.align === 'right' ? o.x - w - STUB_WORD_PAD : o.x - STUB_WORD_PAD;
          if (this.stubBack) {
            // NR-5: the caption's dark backing — opaque, with its hairline border — so no volume bar runs through the words.
            ctx.fillStyle = this.stubBack.fill;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, o.y - STUB_WORD_H / 2, w + 2 * STUB_WORD_PAD, STUB_WORD_H, 4); else ctx.rect(bx, o.y - STUB_WORD_H / 2, w + 2 * STUB_WORD_PAD, STUB_WORD_H);
            ctx.fill();
            if (typeof this.stubBack.stroke === 'string') { ctx.strokeStyle = this.stubBack.stroke; ctx.lineWidth = 1; ctx.stroke(); }
          } else {
            ctx.fillStyle = paper;
            ctx.globalAlpha = 0.84;
            ctx.fillRect(bx, o.y - STUB_WORD_H / 2, w + 2 * STUB_WORD_PAD, STUB_WORD_H);
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = ink;
          ctx.fillText(o.text, o.x, o.y + 0.5);
        }
      }
      ctx.restore();
    });
  }
}
