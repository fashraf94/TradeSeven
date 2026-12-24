// scripts/experiments/setup-lab/readings.mjs
//
// The offline setup lab, THE CATALOGUE OF READINGS. A reading is one number about one stock on one night, written
// `{ "id": "<name>", "params": { … } }` and answered `{ id, params, value, from, to }`, or `value: null` with why (rule 4).
//
// WHAT IS IN IT
//   the scan's 17, under the scan's names (`tf1/…`, `facts/…`): each is one of the families below with the Trend
//     Follower rule set's own lengths (thresholds.js) or task 5.1's own windows (constants.js), never a typed number
//   the bar: close, open, high, low, range, volume
//   families with parameters: sma, atr, volume_avg, highest, lowest, plus_ranges, times, distance_pct, distance_ranges,
//     volume_ratio, closes_in_row, move_pct, sector_fund_place
//   the blocks Astra's card count uses: rs_change, rsi, macd_hist, bb_lower, bb_upper, bb_width
//   task 5.1's facts, by its own functions: swing, swing_rank, dollar_volume, liquidity_tier, sector_fund_move
//   LATER, not in this session: swing pivots and retracement levels
//
// EVERY READING TAKES TWO MORE PARAMS: `ago` (K sessions before the night: "the same, K sessions ago") and, on the
// outermost reading only, `on` (stock, sector_fund or spy: whose prices). A reading that is about two symbols by its nature
// (rs_change, sector_fund_place, sector_fund_move, and swing_rank, which is about the whole list) says whose itself, takes
// no `on`, and cannot be used inside another reading: it asks its own prices' questions, so it is compared in a condition
// of its own (a wrapper of the card form may still move that condition back in time).
//
// THE ARITHMETIC IS THE PRODUCT'S, CALLED. An average is calculateSMA, a range calculateATR, the bands
// calculateBollingerBands, the RSI and the MACD the app's own, the relative strength computeRS, the facts task 5.1's
// functions (all through source.mjs). A level made of two numbers (an average plus two ranges, 1.5 times an average volume)
// is made the way the evaluator makes its own: in exact decimals from the numbers as recorded, then the nearest double
// (tfSetupV1.js entryChecks). So where the lab and the scan compute the same reading the two are one number (rule 3).
//
// TIES ARE EXACT (rule 3). `compareValues` answers "is A above, at or below k times B" in exact decimals. A reading that
// is a quotient (a percent, a multiple) keeps its numerator and denominator as exact decimals beside the number it shows,
// and the comparison cross-multiplies them: nothing is divided, so nothing is rounded. Far from a tie the doubles are
// compared (see SAFE): the answer is the same one, reached sooner.
//
// WHAT IS NOT KNOWN IS SAID (rule 4). Before any number is made, the sessions the reading rests on, from its oldest one
// THROUGH THE NIGHT, are put to input.mjs `trust`: a reading from five sessions ago is on tonight's basis only when no
// split sits between. Then a reading's own numbers may still refuse it: an unusable volume, a range of zero.
//
// RAW PRICES (rule 5): a bar's open, high, low, close and volume as kept. Nothing is restated here. Task 5.1's facts
// restate across a stored split; the lab asks its own question first, so a fact is read only where it restated nothing.
//
// NOTHING AFTER THE NIGHT IS READ (rule 1): every family reads bars at or before the session it is asked about.

import { LabError, MAX_SESSIONS, ON, ON_PREFIX, SECTOR_FUND_COUNT, SPY, WHY } from './constants.mjs';
import {
  addDecimal, calculateATR, calculateBollingerBands, calculateMACD, calculateRSISeries, calculateSMA, classifyVolume, compareDecimal, computeRS,
  divideByInteger, dollarVolumeOf, FACT_WINDOWS, liquidityTierOf, multiplyDecimal, sectorFundFactOf, sectorFundOf, subtractDecimal, swingOf,
  TF_SETUP_V1_THRESHOLDS as T, toDecimal, toNumber,
} from './source.mjs';

const D = toDecimal;
const ONE = D(1);
const HUNDRED = D(100);

const whys = new Map();
/** A reading that is not known: one shared object for each reason. */
export function unknown(why) {
  if (!whys.has(why)) whys.set(why, Object.freeze({ why }));
  return whys.get(why);
}
/** A reading's number: `v` as it is shown, `r` its exact [numerator, denominator] when it is a quotient, `lo` to `hi` the sessions read. */
const val = (v, lo, hi, r = null) => ({ v, r, lo, hi });

// ---------------------------------------------------------------- comparing

/**
 * Below this relative distance the comparison is made in exact decimals. A double carries about sixteen digits, and every
 * number here is a handful of exact steps from kept prices, so two that differ in their tenth digit differ the same way exactly.
 */
const SAFE = 1e-9;
const exactOf = (x) => x.r ?? [D(x.v), ONE];

/**
 * −1, 0 or 1 as `a` is below, at or above `factor` times `b`, exactly (see the header). `a` and `b`: a reading's number, or
 * `{ v }` for a constant. Denominators are prices, ranges, volumes or counts: all above zero.
 */
export function compareValues(a, factor, b) {
  const x = a.v;
  const y = factor * b.v;
  if (Math.abs(x - y) > SAFE * Math.max(Math.abs(x), Math.abs(y))) return x < y ? -1 : 1;
  const [an, ad] = exactOf(a);
  const [bn, bd] = exactOf(b);
  return compareDecimal(multiplyDecimal(an, bd), multiplyDecimal(multiplyDecimal(D(factor), bn), ad));
}

// ---------------------------------------------------------------- the form of a reading

const fail = (where, message) => { throw new LabError(`${where}: ${message}`); };
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const INT = (min, max, what, dflt) => ({ kind: 'int', min, max, what, dflt });
const NUM = (what, dflt) => ({ kind: 'num', what, dflt });
const BOOL = (what, dflt) => ({ kind: 'bool', what, dflt });
const ONE_OF = (options, what, dflt) => ({ kind: 'one', options, what, dflt });
const READING = (what) => ({ kind: 'reading', what });

const SESSIONS = (what = 'N, a number of sessions') => INT(1, MAX_SESSIONS, what);
const AGO = INT(0, MAX_SESSIONS, 'K, how many sessions before the night (0 is the night)', 0);
const WHOSE = ONE_OF(Object.values(ON), 'whose prices: stock, sector_fund or spy', ON.stock);

function paramOf(kind, value, where) {
  if (value === undefined) {
    if (kind.dflt === undefined) fail(where, `is missing: write ${kind.what}`);
    return kind.dflt;
  }
  if (kind.kind === 'int') {
    if (!Number.isInteger(value) || value < kind.min || value > kind.max) fail(where, `is ${JSON.stringify(value)}: write a whole number from ${kind.min} to ${kind.max}`);
    return value;
  }
  if (kind.kind === 'num') {
    if (typeof value !== 'number' || !Number.isFinite(value)) fail(where, `is ${JSON.stringify(value)}: write a number`);
    return value;
  }
  if (kind.kind === 'bool') {
    if (typeof value !== 'boolean') fail(where, `is ${JSON.stringify(value)}: write true or false`);
    return value;
  }
  if (kind.kind === 'one') {
    if (!kind.options.includes(value)) fail(where, `is ${JSON.stringify(value)}: write one of ${kind.options.join(', ')}`);
    return value;
  }
  const inner = compile(value, where, false);
  if (inner.label) fail(where, `"${inner.id}" is a label, not a number: it cannot be used inside another reading`);
  // a reading that says itself whose prices it reads asks those prices' own questions (is the fund's window held tonight?):
  // inside another reading it would be put to the outer one's prices and kept from one night to the next, so it is refused
  if (inner.fixed) fail(where, `"${inner.id}" says itself whose prices it reads: it cannot be used inside another reading. Compare it in a condition of its own, or wrap that condition`);
  return inner;
}

/**
 * How far back a reading made of others reaches. `parts`: [reading, how many sessions before the night it is asked about].
 * A reading that starts from the first bar kept (`prefix`) says how many bars it needs at its own deepest point.
 */
function reach(...parts) {
  const back = Math.max(0, ...parts.map(([r, o]) => r.back + o));
  const needs = parts.filter(([r]) => r.prefix).map(([r, o]) => r.need - (back - r.back - o));
  return { back, prefix: needs.length > 0, need: Math.max(1, ...needs) };
}

const usable = (v) => classifyVolume(v).usable;
const NO_VOLUME = unknown(WHY.volume);
const inner = (id, params = {}) => compile({ id, params }, id, false);
const sessionOf = (s, j) => s.input.sessions[j];

/** The series a reading is taken on: the stock's own, its sector fund's, or SPY's. Null when the input has none. */
function seriesOf(input, stock, whose) {
  if (whose === ON.stock) return stock;
  const symbol = whose === ON.spy ? SPY : sectorFundOf(stock.symbol);
  return symbol && input.has(symbol) ? input.reader(symbol) : null;
}
const noSeries = (whose) => unknown(whose === ON.spy ? WHY.noSpy : WHY.noFund);

/** Is the split answer of a window's oldest session missing? The stock's first bar has nothing before it to restate. */
const oldestUnanswered = (s, j) => j !== s.firstIdx && !['none', 'exact'].includes(s.answers.get(sessionOf(s, j))?.kind);

const bar = (field, about) => ({ about, params: {}, make: () => ({ back: 0, at: (s, j) => val(s.bar[j][field], j, j) }) });

/** The highest or the lowest of a reading over N sessions: the most recent wins a tie, as the evaluator's does. */
const extreme = (about, better) => ({
  about,
  params: { of: READING('the reading to take the extreme of, as "high" or { "id": …, "params": … }'), n: SESSIONS(), include_night: BOOL('true to count the night itself among the N', false) },
  make({ of, n, include_night: include }) {
    const start = include ? 0 : 1;
    return {
      ...reach([of, start + n - 1]),
      at(s, j, i, stock) {
        let best = null;
        let lo = j;
        let hi = 0;
        for (let k = start; k < start + n; k += 1) {
          const x = of.at(s, j - k, i, stock);
          if (x.why) return x;
          if (best === null || better(compareValues(x, 1, best))) best = x;
          lo = Math.min(lo, x.lo);
          hi = Math.max(hi, x.hi);
        }
        return val(best.v, lo, hi, best.r);
      },
    };
  },
});

const bands = (about, field) => ({
  about,
  params: { n: SESSIONS(), k: NUM('how many standard deviations', 2) },
  make: ({ n, k }) => ({
    back: n - 1,
    at(s, j) {
      const all = s.keep(`bands:${n}:${k}`, () => []);
      if (all[j] === undefined) all[j] = calculateBollingerBands(s.take('close', j, n), n, k);
      return val(all[j][field], j - n + 1, j);
    },
  }),
});

const SWING_BACK = FACT_WINDOWS.swing - 1;
const DOLLAR_BACK = FACT_WINDOWS.dollarVolume - 1;
const MOVE_BACK = FACT_WINDOWS.move - 1;
const factOf = (f, field, lo, j) => (f.ok ? val(f[field], lo, j) : unknown(f.reason));

const FAMILIES = {
  close: bar('close', 'The closing price.'),
  open: bar('open', 'The opening price.'),
  high: bar('high', 'The high of the session.'),
  low: bar('low', 'The low of the session.'),
  range: {
    about: 'The high less the low.',
    params: {},
    make: () => ({ back: 0, at: (s, j) => val(toNumber(subtractDecimal(D(s.bar[j].high), D(s.bar[j].low))), j, j) }),
  },
  volume: {
    about: 'The volume. Not known when the kept volume is zero or missing.',
    params: {},
    make: () => ({ back: 0, at: (s, j) => (usable(s.bar[j].volume) ? val(s.bar[j].volume, j, j) : NO_VOLUME) }),
  },
  sma: {
    about: 'The average of the last N closes, the night included.',
    params: { n: SESSIONS() },
    make: ({ n }) => ({ back: n - 1, at: (s, j) => val(calculateSMA(s.take('close', j, n), n), j - n + 1, j) }),
  },
  atr: {
    about: 'The average range of the last N sessions: each session\'s range reaches to the close before it.',
    params: { n: SESSIONS() },
    make: ({ n }) => ({
      back: n,
      at: (s, j) => val(calculateATR(s.take('high', j, n + 1), s.take('low', j, n + 1), s.take('close', j, n + 1), n).value, j - n, j),
    }),
  },
  volume_avg: {
    about: 'The average volume of the N sessions before the night. Not known when any of them is unusable.',
    params: { n: SESSIONS() },
    make: ({ n }) => ({
      back: n,
      at(s, j) {
        let sum = D(0);
        for (let k = 1; k <= n; k += 1) {
          const v = s.bar[j - k].volume;
          if (!usable(v)) return NO_VOLUME;
          sum = addDecimal(sum, D(v));
        }
        return val(toNumber(divideByInteger(sum, n)), j - n, j - 1, [sum, D(n)]);
      },
    }),
  },
  highest: extreme('The highest of a reading over the N sessions before the night.', (c) => c > 0),
  lowest: extreme('The lowest of a reading over the N sessions before the night.', (c) => c < 0),
  plus_ranges: {
    about: 'A reading plus K average ranges of N sessions (K below zero takes them away): a level, made the evaluator\'s way from the two numbers as shown.',
    params: { of: READING('the reading the ranges are added to'), k: NUM('K, how many average ranges'), n: SESSIONS('N, the sessions of the average range') },
    make({ of, k, n }) {
      const range = inner('atr', { n });
      return {
        ...reach([of, 0], [range, 0]),
        at(s, j, i, stock) {
          const x = of.at(s, j, i, stock);
          if (x.why) return x;
          const a = range.at(s, j, i, stock);
          return val(toNumber(addDecimal(D(x.v), multiplyDecimal(D(k), D(a.v)))), Math.min(x.lo, a.lo), Math.max(x.hi, a.hi));
        },
      };
    },
  },
  times: {
    about: 'K times a reading: a level. The number shown is made the evaluator\'s way, from the reading\'s own number as shown; a comparison with it is exact, K times the reading\'s exact quotient where it is one.',
    params: { of: READING('the reading to multiply'), k: NUM('K, the multiple') },
    make: ({ of, k }) => ({
      ...reach([of, 0]),
      at(s, j, i, stock) {
        const x = of.at(s, j, i, stock);
        if (x.why) return x;
        // the multiple of a quotient keeps its exact numerator and denominator, so a tie through `times` is still a tie (rule 3)
        return val(toNumber(multiplyDecimal(D(k), D(x.v))), x.lo, x.hi, x.r === null ? null : [multiplyDecimal(D(k), x.r[0]), x.r[1]]);
      },
    }),
  },
  distance_pct: {
    about: 'How far the close is above a level, in percent of the level (below it is a negative number). Measured from the level\'s number as shown.',
    params: { from: READING('the level') },
    make: ({ from }) => ({
      ...reach([from, 0]),
      at(s, j, i, stock) {
        const l = from.at(s, j, i, stock);
        if (l.why) return l;
        if (!(l.v > 0)) return unknown(WHY.zeroLevel);
        const num = multiplyDecimal(subtractDecimal(D(s.bar[j].close), D(l.v)), HUNDRED);
        return val(toNumber(num) / l.v, Math.min(l.lo, j), j, [num, D(l.v)]);
      },
    }),
  },
  distance_ranges: {
    about: 'How far the close is above a level, in average ranges of N sessions (below it is a negative number). Measured from the level\'s number as shown.',
    params: { from: READING('the level'), n: SESSIONS('N, the sessions of the average range') },
    make({ from, n }) {
      const range = inner('atr', { n });
      return {
        ...reach([from, 0], [range, 0]),
        at(s, j, i, stock) {
          const l = from.at(s, j, i, stock);
          if (l.why) return l;
          const a = range.at(s, j, i, stock);
          if (a.v === 0) return unknown(WHY.zeroRange);
          const num = subtractDecimal(D(s.bar[j].close), D(l.v));
          return val(toNumber(num) / a.v, Math.min(l.lo, a.lo), j, [num, D(a.v)]);
        },
      };
    },
  },
  volume_ratio: {
    about: 'The volume as a multiple of the average volume of the N sessions before.',
    params: { n: SESSIONS() },
    make({ n }) {
      const average = inner('volume_avg', { n });
      return {
        back: n,
        at(s, j, i, stock) {
          const v = s.bar[j].volume;
          if (!usable(v)) return NO_VOLUME;
          const avg = average.at(s, j, i, stock);
          return avg.why ? avg : val(v / avg.v, j - n, j, [multiplyDecimal(D(v), D(n)), avg.r[0]]);
        },
      };
    },
  },
  closes_in_row: {
    about: 'How many closes in a row, ending on the night, are above (or below) a level, each against the level as it stood that session; counted up to a most.',
    params: {
      side: ONE_OF(['above', 'below'], 'above or below'),
      or_equal: BOOL('true when a close exactly at the level counts', false),
      level: READING('the level'),
      max: SESSIONS('the most sessions to count'),
    },
    make: ({ side, or_equal: orEqual, level, max }) => ({
      ...reach([level, max - 1]),
      at(s, j, i, stock) {
        let count = 0;
        let lo = j;
        for (let k = 0; k < max; k += 1) {
          const l = level.at(s, j - k, i, stock);
          if (l.why) return l;
          lo = Math.min(lo, l.lo, j - k);
          const c = compareValues({ v: s.bar[j - k].close, r: null }, 1, l);
          const holds = side === 'above' ? c > 0 : c < 0;
          if (!holds && !(orEqual && c === 0)) break;
          count += 1;
        }
        return val(count, lo, j);
      },
    }),
  },
  move_pct: {
    about: 'The move of the close over N sessions, in percent.',
    params: { n: SESSIONS() },
    make: ({ n }) => ({
      back: n,
      at(s, j) {
        const then = s.bar[j - n].close;
        const num = multiplyDecimal(subtractDecimal(D(s.bar[j].close), D(then)), HUNDRED);
        return val(toNumber(num) / then, j - n, j, [num, D(then)]);
      },
    }),
  },
  sector_fund_place: {
    about: 'The place of the stock\'s sector fund among the 11 sector funds by its move over N sessions: 1 is the strongest, and funds level with each other share the better place. Not known unless all 11 are held.',
    params: { n: SESSIONS() },
    series: ON.sectorFund,
    make: ({ n }) => ({
      back: n,
      nomemo: true,
      at(s, j, i) {
        // a place among the sector funds is a place among all of them: with one missing from the input it is not known
        if (s.input.sectorFunds.length !== SECTOR_FUND_COUNT) return unknown(WHY.fundsMissing);
        const funds = s.input.sectorFunds.map((f) => s.input.reader(f));
        for (const f of funds) {
          const why = f.trust(j - n, i);
          if (why) return unknown(`${ON_PREFIX[ON.sectorFund]}${why}`);
        }
        // one fund's move is above another's when its close times the other's old close is the larger: prices are above zero, so nothing is divided
        const mine = D(s.bar[j].close);
        const then = D(s.bar[j - n].close);
        const above = funds.filter((f) => compareDecimal(multiplyDecimal(D(f.bar[j].close), then), multiplyDecimal(mine, D(f.bar[j - n].close))) > 0);
        return val(above.length + 1, j - n, j);
      },
    }),
  },
  rs_change: {
    about: 'The change over N sessions in the stock\'s close divided by its sector fund\'s (or SPY\'s), in percent: the app\'s own relative strength.',
    params: { n: SESSIONS(), vs: ONE_OF([ON.sectorFund, ON.spy], 'against whom: sector_fund or spy') },
    series: ON.stock,
    make: ({ n, vs }) => ({
      back: n,
      nomemo: true,
      at(s, j, i) {
        const other = seriesOf(s.input, s, vs);
        if (other === null) return noSeries(vs);
        const why = other.trust(j - n, i);
        if (why) return unknown(`${ON_PREFIX[vs]}${why}`);
        // the count's own rule (windows.mjs adjustedAt): the window's oldest session has its own split answer, unless it is the first bar kept
        if (oldestUnanswered(s, j - n)) return unknown(WHY.oldestSplitAnswer);
        if (oldestUnanswered(other, j - n)) return unknown(`${ON_PREFIX[vs]}${WHY.oldestSplitAnswer}`);
        const rs = computeRS(s.take('close', j, n + 1), other.take('close', j, n + 1), n);
        return rs === null ? unknown(WHY.zeroLevel) : val(rs.change, j - n, j);
      },
    }),
  },
  rsi: {
    about: 'The N-session RSI, started from the first bar kept (Wilder\'s running average, as the app computes it).',
    params: { n: SESSIONS() },
    make: ({ n }) => ({ back: 0, prefix: true, need: n + 1, at: (s, j) => val(calculateRSISeries(s.take('close', j, j - s.firstIdx + 1), n)[0], s.firstIdx, j) }),
  },
  macd_hist: {
    about: 'The MACD histogram, started from the first bar kept: the MACD line less its signal line.',
    params: { fast: INT(1, MAX_SESSIONS, 'the fast average\'s sessions', 12), slow: INT(1, MAX_SESSIONS, 'the slow average\'s sessions', 26), signal: INT(1, MAX_SESSIONS, 'the signal line\'s sessions', 9) },
    make: ({ fast, slow, signal }) => ({
      back: 0,
      prefix: true,
      // the longer of the two averages must be whole before the signal line starts
      need: Math.max(fast, slow) + signal,
      at(s, j) {
        const macd = calculateMACD(s.take('close', j, j - s.firstIdx + 1), fast, slow, signal);
        return macd === null || !Number.isFinite(macd.histogram) ? unknown(WHY.tooFew) : val(macd.histogram, s.firstIdx, j);
      },
    }),
  },
  bb_lower: bands('The lower band: the N-session average of closes less K standard deviations.', 'lower'),
  bb_upper: bands('The upper band: the N-session average of closes plus K standard deviations.', 'upper'),
  bb_width: bands('The width of the bands, in percent of the N-session average.', 'bandwidth'),
  swing: {
    about: 'The daily swing (task 5.1): the 14-session average range as a share of the close.',
    params: {},
    make: () => ({ back: SWING_BACK, at: (s, j) => factOf(swingOf(s.h, sessionOf(s, j), s.nights), 'value', j - SWING_BACK, j) }),
  },
  swing_rank: {
    about: 'Where the stock\'s daily swing ranks among the list\'s stocks that night, 0 to 100 (task 5.1).',
    params: {},
    series: ON.stock,
    make: () => ({
      back: SWING_BACK,
      at(s, j) {
        const rank = s.input.cross().get(s.symbol).rank[j];
        return rank.why ? unknown(rank.why) : val(rank.v, j - SWING_BACK, j);
      },
    }),
  },
  dollar_volume: {
    about: 'The average of close times volume over the last 20 sessions, the night included (task 5.1).',
    params: {},
    make: () => ({ back: DOLLAR_BACK, at: (s, j) => factOf(dollarVolumeOf(s.h, sessionOf(s, j), s.nights), 'value', j - DOLLAR_BACK, j) }),
  },
  liquidity_tier: {
    about: 'The liquidity tier of that dollar volume: deep, liquid, thin or very_thin (task 5.1). A label: for the tables, not for a condition.',
    params: {},
    make: () => ({ back: DOLLAR_BACK, label: true, at: (s, j) => factOf(liquidityTierOf(dollarVolumeOf(s.h, sessionOf(s, j), s.nights)), 'tier', j - DOLLAR_BACK, j) }),
  },
  sector_fund_move: {
    about: 'The sector fund\'s move on the night: its close over the close before, less one (task 5.1).',
    params: {},
    series: ON.sectorFund,
    make: () => ({ back: MOVE_BACK, at: (s, j, i, stock) => factOf(sectorFundFactOf(stock.symbol, sessionOf(s, j), s.h, s.nights), 'move', j - MOVE_BACK, j) }),
  },
};

// ---------------------------------------------------------------- the scan's 17, under the scan's names

const fast = { id: 'sma', params: { n: T.smaFastLength } };
const slow = { id: 'sma', params: { n: T.smaSlowLength } };
const volumeAverage = { id: 'volume_avg', params: { n: T.volumeAverageLength } };
const scanName = (alias, about) => ({ alias, about });

Object.assign(FAMILIES, {
  'tf1/close': scanName({ id: 'close' }, 'The scan\'s close.'),
  'tf1/sma20': scanName(fast, 'The scan\'s fast average of closes.'),
  'tf1/sma50': scanName(slow, 'The scan\'s slow average of closes.'),
  'tf1/sma50_5ago': scanName({ id: 'sma', params: { n: T.smaSlowLength, ago: T.slowSmaRisingWindowBars } }, 'The scan\'s slow average as it stood before: the test of a rising average.'),
  'tf1/high20_prior': scanName({ id: 'highest', params: { of: 'high', n: T.swingLookbackBars } }, 'The scan\'s prior high: the highest high of the sessions before the night.'),
  'tf1/low20_prior': scanName({ id: 'lowest', params: { of: 'low', n: T.swingLookbackBars } }, 'The scan\'s prior low: the lowest low of the sessions before the night.'),
  'tf1/atr14': scanName({ id: 'atr', params: { n: T.atrLength } }, 'The scan\'s average range.'),
  'tf1/volume': scanName({ id: 'volume' }, 'The scan\'s volume.'),
  'tf1/volume_avg20_prior': scanName(volumeAverage, 'The scan\'s average volume of the sessions before the night.'),
  'tf1/low3_min': scanName({ id: 'lowest', params: { of: 'low', n: T.pullbackTouchWindowBars, include_night: true } }, 'The scan\'s lowest low of the last sessions, the night included: the touch.'),
  'tf1/extension_guard': scanName({ id: 'plus_ranges', params: { of: fast, k: T.extensionGuardAtrMultiple, n: T.atrLength } }, 'The scan\'s guard: the fast average plus its multiple of the average range.'),
  'tf1/volume_floor': scanName({ id: 'times', params: { of: volumeAverage, k: T.breakoutVolumeMultiple } }, 'The scan\'s volume floor: its multiple of the average volume.'),
  'facts/swing14': scanName({ id: 'swing' }, 'The scan\'s copy of the daily swing.'),
  'facts/swing_rank': scanName({ id: 'swing_rank' }, 'The scan\'s copy of the swing\'s rank on the list.'),
  'facts/dollar_volume20': scanName({ id: 'dollar_volume' }, 'The scan\'s copy of the dollar volume.'),
  'facts/liquidity_tier': scanName({ id: 'liquidity_tier' }, 'The scan\'s copy of the liquidity tier.'),
  'facts/sector_fund_move': scanName({ id: 'sector_fund_move' }, 'The scan\'s copy of the sector fund\'s move.'),
});

/** The scan's 17 names, in the scan's order. */
export const SCAN_READINGS = Object.freeze(Object.keys(FAMILIES).filter((id) => FAMILIES[id].alias));
/** Asked for, and not in this session. */
export const LATER = Object.freeze(['swing pivots', 'retracement levels']);

/** The catalogue, for a person: every reading with its params and its one plain line. */
export function catalogue() {
  return Object.entries(FAMILIES).map(([id, f]) => ({
    id,
    params: f.alias ? {} : Object.fromEntries(Object.entries(f.params).map(([k, kind]) => [k, kind.what])),
    takes: f.alias ? [] : ['ago', ...(f.series ? [] : ['on'])],
    about: f.about,
  }));
}

// ---------------------------------------------------------------- a reading, ready to be asked

const shown = (v) => (isPlain(v) && typeof v.key === 'string' ? { id: v.id, params: v.params } : v);

function compile(spec, where, top) {
  const given = typeof spec === 'string' ? { id: spec } : spec;
  if (!isPlain(given) || typeof given.id !== 'string') fail(where, 'a reading is written { "id": "<a reading of the catalogue>", "params": { … } }, or as its id alone');
  const strange = Object.keys(given).find((k) => k !== 'id' && k !== 'params');
  if (strange) fail(where, `"${strange}" is not part of a reading: write "id" and "params" only`);
  const family = Object.hasOwn(FAMILIES, given.id) ? FAMILIES[given.id] : null;
  if (!family) fail(where, `"${given.id}" is not a reading of the catalogue (${LATER.join(' and ')} come later). The catalogue: ${Object.keys(FAMILIES).join(', ')}`);
  const params = given.params ?? {};
  if (!isPlain(params)) fail(`${where}.params`, 'is written { "name": value, … }');
  if (family.alias) {
    if (Object.keys(params).length > 0) fail(`${where}.params`, `"${given.id}" is one of the scan's readings and takes no params: use the family it is made of to change one`);
    return { ...compile(family.alias, where, top), id: given.id, params: {}, about: family.about };
  }
  const schema = { ...family.params, ago: AGO, ...(top && !family.series ? { on: WHOSE } : {}) };
  for (const k of Object.keys(params)) {
    if (Object.hasOwn(schema, k)) continue;
    if (k !== 'on') fail(`${where}.params`, `"${k}" is not a param of "${given.id}": it takes ${Object.keys(schema).join(', ')}`);
    fail(`${where}.params`, family.series ? `"${given.id}" says itself whose prices it reads and takes no "on"` : '"on" belongs to the outermost reading only: a reading inside another is on the same prices');
  }
  const p = {};
  for (const [k, kind] of Object.entries(schema)) p[k] = paramOf(kind, params[k], `${where}.params.${k}`);
  const { ago, on = ON.stock, ...own } = p;
  const node = family.make(own);
  const said = Object.keys(own).sort().map((k) => `${k}=${isPlain(own[k]) ? own[k].key : own[k]}`).join(',');
  const nodeKey = `${given.id}(${said})`;
  const at = node.nomemo
    ? (s, j, i, stock) => node.at(s, j - ago, i, stock)
    : (s, j, i, stock) => {
      let column = s.raws.get(nodeKey);
      if (!column) s.raws.set(nodeKey, column = []);
      const jj = j - ago;
      if (column[jj] === undefined) column[jj] = node.at(s, jj, i, stock);
      return column[jj];
    };
  return {
    id: given.id,
    params: { ...Object.fromEntries(Object.entries(own).map(([k, v]) => [k, shown(v)])), ...(ago > 0 ? { ago } : {}), ...(on !== ON.stock ? { on } : {}) },
    about: family.about,
    key: ago > 0 ? `${nodeKey}@${ago}` : nodeKey,
    whose: family.series ?? on,
    fixed: family.series !== undefined,
    back: ago + node.back,
    prefix: node.prefix === true,
    need: node.need ?? 1,
    label: node.label === true,
    at,
  };
}

/**
 * A reading of the catalogue, checked and ready. Throws a LabError a person can act on when it is malformed.
 * `shift`: more sessions before the night, added by a wrapper of the card form.
 * @returns {{ id, params, about, key, whose, label, cell(input, stock, i) }} `cell`: the reading for the stock's series and
 *   the night of index i, `{ v, r, lo, hi }` or `{ why }`. Kept once made.
 */
export function readingOf(spec, where = 'reading', shift = 0) {
  const base = compile(spec, where, true);
  const r = shift === 0 ? base : { ...base, key: `${base.key}+${shift}`, back: base.back + shift, at: (s, j, i, stock) => base.at(s, j - shift, i, stock) };
  const prefix = ON_PREFIX[r.whose];
  const make = (s, stock, i) => {
    if (!s.has(i)) return unknown(`${prefix}${WHY.noBar}`);
    const deepest = i - r.back;
    if (r.prefix && deepest - s.firstIdx + 1 < r.need) return unknown(`${prefix}${WHY.tooFew}`);
    const why = s.trust(r.prefix ? s.firstIdx : deepest, i);
    if (why) return unknown(`${prefix}${why}`);
    return r.at(s, i, i, stock);
  };
  return {
    id: r.id, params: r.params, about: r.about, key: `${r.whose}:${r.key}`, whose: r.whose, label: r.label, shift,
    cell(input, stock, i) {
      const s = seriesOf(input, stock, r.whose);
      if (s === null) return noSeries(r.whose);
      let column = s.results.get(r.key);
      if (!column) s.results.set(r.key, column = []);
      if (column[i] === undefined) column[i] = make(s, stock, i);
      return column[i];
    },
  };
}

/** A reading's answer as the lab writes it: `{ id, params, value, from, to }`, or `value: null` with why. */
export function answerOf(reading, cell, sessions) {
  const head = { id: reading.id, params: reading.params, ...(reading.shift > 0 ? { sessionsBefore: reading.shift } : {}) };
  return cell.why ? { ...head, value: null, from: null, to: null, why: cell.why } : { ...head, value: cell.v, from: sessions[cell.lo], to: sessions[cell.hi] };
}
