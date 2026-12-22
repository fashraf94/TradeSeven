// scripts/experiments/setup-scan-2026/ranges.mjs
//
// Beta task 5.2, session 2, SPREADS AND RANGES, pure. Every choice here was fixed before the read.
//
// PERCENTILES are nearest-rank: the smallest value with at least that share of the values at or under it. The median is
// the 50th of them, so it is always a value that happened.
//
// RANGES (Astra, 21 Dec 2026). Two resamplings, both descriptive, neither a test:
//   blocks   the primary one. Blocks of 12 consecutive signal sessions, all stocks kept together, because nights beside
//            each other share holding periods. Blocks are drawn with replacement until there are at least as many sessions
//            as there were. A session with no setup is a session all the same. A block may also begin before the first
//            session or run past the last, and then holds the sessions there are: so every session is as likely as any
//            other. With whole blocks only, the first and last eleven nights would hardly be drawn, and the first nights
//            hold more independent cases than the rest, since no stock is covered yet.
//   stocks   the separate check: whole stocks drawn with replacement, as many as there were.
// The range is the middle 90% of 10,000 draws from a fixed seed. A case keeps the independence mark it was given: no mark
// is worked out again inside a draw.

export const BLOCK_SESSIONS = 12;
export const DRAWS = 10_000;
export const SEED = 20261222;
export const LEVEL = 0.9;

const ascending = (a, b) => a - b;

/** The nearest-rank percentile of values already in ascending order, or null for none. */
export const percentileOf = (sorted, q) => (sorted.length === 0 ? null : sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)]);

/** A list of numbers in one line: how many, the middle, the 10th and 90th percentiles, the mean and the ends. */
export function spreadOf(values) {
  const s = [...values].sort(ascending);
  return { n: s.length, median: percentileOf(s, 0.5), p10: percentileOf(s, 0.1), p90: percentileOf(s, 0.9), mean: s.length === 0 ? null : s.reduce((a, b) => a + b, 0) / s.length, min: s[0] ?? null, max: s.at(-1) ?? null };
}

const fmix32 = (h) => {
  let x = h >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
};
/** Whole numbers from 0 to n − 1, one after another, the same for a seed. */
function drawer(seed) {
  let at = 0;
  return (n) => { at += 1; return Math.floor((fmix32(Math.imul(at, 0x9e3779b1) ^ seed) / 4294967296) * n); };
}

/** How often each of `units` sessions is in one draw of blocks. */
export function drawBlocks(units, pick, block = BLOCK_SESSIONS) {
  const times = new Uint32Array(units);
  for (let laid = 0; laid < units;) {
    const start = pick(units + block - 1) - (block - 1);
    for (let u = Math.max(0, start); u < Math.min(units, start + block); u += 1, laid += 1) times[u] += 1;
  }
  return times;
}
/** How often each of `units` stocks is in one draw. */
export function drawWhole(units, pick) {
  const times = new Uint32Array(units);
  for (let i = 0; i < units; i += 1) times[pick(units)] += 1;
  return times;
}

const STATS = Object.freeze({
  mean: (items, units) => {
    const sum = new Float64Array(units);
    const count = new Uint32Array(units);
    for (const { unit, value } of items) { sum[unit] += value; count[unit] += 1; }
    return (times) => {
      let s = 0;
      let n = 0;
      for (let u = 0; u < units; u += 1) { s += times[u] * sum[u]; n += times[u] * count[u]; }
      return n === 0 ? null : s / n;
    };
  },
  median: (items, units) => {
    const sorted = [...items].sort((a, b) => a.value - b.value);
    const count = new Uint32Array(units);
    for (const { unit } of items) count[unit] += 1;
    return (times) => {
      let n = 0;
      for (let u = 0; u < units; u += 1) n += times[u] * count[u];
      if (n === 0) return null;
      const want = Math.ceil(n / 2);
      let seen = 0;
      for (const { unit, value } of sorted) { seen += times[unit]; if (seen >= want) return value; }
      return null;
    };
  },
});

/**
 * The middle `level` of a statistic over resampled units.
 * @param {{ items: Array<{ unit: number, value: number }>, units: number, stat: 'mean'|'median', by: 'blocks'|'stocks' }} a
 *   `unit`: which session, or which stock, the value belongs to; `units`: how many there are, those with no value included
 * @returns {{ lo: number, hi: number, units: number, empty: number }|null} null with no value; `empty`: draws that held none
 */
export function rangeOf({ items, units, stat, by }, { draws = DRAWS, seed = SEED, level = LEVEL } = {}) {
  if (items.length === 0) return null;
  const pick = drawer(seed);
  const draw = { blocks: drawBlocks, stocks: drawWhole }[by];
  const measure = STATS[stat](items, units);
  const out = [];
  for (let i = 0; i < draws; i += 1) { const v = measure(draw(units, pick)); if (v !== null) out.push(v); }
  out.sort(ascending);
  const tail = (1 - level) / 2;
  return { lo: percentileOf(out, tail), hi: percentileOf(out, 1 - tail), units, empty: draws - out.length };
}
