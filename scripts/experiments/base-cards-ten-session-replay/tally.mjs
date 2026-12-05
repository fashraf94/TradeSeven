// scripts/experiments/base-cards-ten-session-replay/tally.mjs
//
// The two base cards followed for ten sessions — WHAT IS COUNTED (prompt §5) AND THE FIVE READINGS (prompt §6),
// committed before the first production read or EODHD request (rule 8). PURE: trade records in, counts out.
//
// THE RESULT of a trade is (exit − fill) ÷ (fill − S): the gain or loss per dollar originally at risk ("R" once,
// "per dollar at risk" after). Only FINISHED trades carry one; still-running and not-graded trades are counted apart
// and are in no average (prompt §3).
//
// THE PLAUSIBLE RANGE beside an average: a seeded resample of the finished trades (10,000 draws with replacement, the
// mean of each), and the 5th and 95th percentiles of those means (90%). The draws come from fmix32 over a counter
// (memory: an FNV low bit is not a coin), so the same trades always give the same range. Trades on the same stock on
// nearby nights overlap, so the trades are not independent and this range is too narrow (said in the report's limits).
//
// "TOO FEW TO TELL": every AVERAGE (and its range) over fewer than 20 trades is printed as "too few to tell", cell by
// cell, counting the trades that cell averages (the finished trades; the stopped trades; the paired trades of a twin;
// the trades with a benchmark price). Medians, best and worst are printed with their counts.
//
// THE FIVE READINGS (prompt §6), each true / not true / too few to tell, on a group's finished trades, stored and rebuilt
// levels together:
//   1  the average result per dollar at risk is above zero AND the 90% range's low end is above zero
//      (too few: under 20 finished trades)
//   2  more than 1 in 3 trades ended by the stop lost more than the planned risk (result below −1)
//      (too few: under 20 trades ended by the stop)
//   3  the target-sale twin's average differs from the card's, on the same trades, by more than 0.10 either way
//      (too few: under 20 finished trades with the twin graded)
//   4  the trim twin's average differs from the card's, on the same trades, by more than 0.10 either way (as 3)
//   5  trades entered BELOW the signal day's 20-session average (fill < SMA_fast) average more than 0.20 less than the
//      rest (fill ≥ SMA_fast)  (too few: under 20 finished trades on either side)
// They are hypotheses, not pass marks. No change to a card or a setting is proposed from them.

export const TOO_FEW = 20;
export const RESAMPLE_DRAWS = 10_000;
export const RESAMPLE_SEED = 20261204;
export const RESAMPLE_LEVEL = 0.9;
export const READING_THRESHOLDS = Object.freeze({ beyondPlanShare: 1 / 3, twinGap: 0.10, belowAverageGap: 0.20 });
/**
 * A3 bands of (fill − S) ÷ the signal day's ATR: under 0.5; 0.5 up to (not incl.) 1; 1 to 2 inclusive; over 2. Each
 * trade's band is decided exactly where its exact S lives (follow.mjs stopDistanceBandOf, review R-3).
 */
export const ATR_BANDS = Object.freeze([
  Object.freeze({ id: 'under_0_5', label: 'under 0.5' }),
  Object.freeze({ id: '0_5_to_1', label: '0.5 to 1' }),
  Object.freeze({ id: '1_to_2', label: '1 to 2' }),
  Object.freeze({ id: 'over_2', label: 'over 2' }),
]);
/**
 * Readings 3 to 5 compare a gap between two averages with a threshold. The averages are float sums, so a gap that is
 * exactly at the threshold can print a hair above or below it; the gap is rounded to GAP_DECIMALS places first, and
 * only a gap strictly beyond the threshold reads "true" (review R-4).
 */
export const GAP_DECIMALS = 9;
const roundedGap = (g) => Number(g.toFixed(GAP_DECIMALS));

const fmix32 = (h) => {
  let x = h >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
};

/** The seeded 90% range of the mean (see the header), or null for no values. */
export function resampleRange(values, { draws = RESAMPLE_DRAWS, seed = RESAMPLE_SEED, level = RESAMPLE_LEVEL } = {}) {
  const n = values.length;
  if (n === 0) return null;
  const means = new Float64Array(draws);
  let counter = 0;
  for (let b = 0; b < draws; b += 1) {
    let s = 0;
    for (let i = 0; i < n; i += 1) {
      counter += 1;
      const u = fmix32((seed ^ Math.imul(counter, 0x9e3779b1)) + counter) / 4294967296;
      s += values[Math.floor(u * n)];
    }
    means[b] = s / n;
  }
  means.sort();
  const tail = (1 - level) / 2;
  return { lo: means[Math.floor(tail * draws)], hi: means[Math.ceil((1 - tail) * draws) - 1] };
}

export const mean = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
export function median(v) {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** An average cell: the mean, or "too few to tell" under 20; with the count. */
export function averageCell(values, { withRange = false } = {}) {
  const n = values.length;
  if (n < TOO_FEW) return { n, tooFew: true, mean: null, range: null };
  return { n, tooFew: false, mean: mean(values), range: withRange ? resampleRange(values) : null };
}

/** The result's row (prompt §5 "The result"). */
export function resultOf(rs) {
  return {
    n: rs.length, gained: rs.filter((r) => r > 0).length,
    median: median(rs), average: averageCell(rs, { withRange: true }),
    best: rs.length ? Math.max(...rs) : null, worst: rs.length ? Math.min(...rs) : null,
  };
}

const count = (arr, pred) => arr.filter(pred).length;

/**
 * Every §5 measure on one set of trade items ({ plan, trade, extra }), where `extra` carries the signal-side facts
 * (src, sma20, atr) and the two benchmark returns (fundReturn, spyReturn, hasFund).
 */
export function measuresOf(items) {
  const trades = items.map((x) => x.trade);
  const fin = items.filter((x) => x.trade.status === 'finished');
  const rs = fin.map((x) => x.trade.r);
  const ng = items.filter((x) => x.trade.status === 'not_graded');
  const stopped = fin.filter((x) => x.trade.exit.kind === 'stop');
  const stopRs = stopped.map((x) => x.trade.r);

  const twinRow = (id) => {
    const paired = fin.filter((x) => x.trade.twins[id].graded);
    const tw = paired.map((x) => x.trade.twins[id].r);
    const card = paired.map((x) => x.trade.r);
    const diffs = paired.map((x) => x.trade.twins[id].r - x.trade.r);
    return {
      n: paired.length, notGraded: fin.length - paired.length,
      acted: id === 'trim' ? count(paired, (x) => x.trade.twins.trim.trimmed) : count(paired, (x) => x.trade.twins.target.endedBy === 'target_sale'),
      twin: { median: median(tw), average: averageCell(tw) }, card: { median: median(card), average: averageCell(card) },
      difference: averageCell(diffs),
    };
  };

  const market = (field) => {
    const v = fin.filter((x) => typeof x.extra?.[field] === 'number').map((x) => (x.trade.exit.price / x.trade.fill - 1) - x.extra[field]);
    return { n: v.length, missing: fin.length - v.length, median: median(v), average: averageCell(v) };
  };

  const sizeRows = {};
  for (const id of ['one_place', 'three_places']) {
    const sized = items.filter((x) => x.trade.sizes?.[id]);
    sizeRows[id] = {
      n: sized.length,
      byRisk: count(sized, (x) => x.trade.sizes[id].limit === 'risk'),
      byCap: count(sized, (x) => x.trade.sizes[id].limit === 'cap'),
      zeroShares: count(sized, (x) => x.trade.sizes[id].shares === 0),
      medianUsdAtRisk: median(sized.map((x) => x.trade.sizes[id].usdAtRisk)),
    };
  }

  const halfway = fin.filter((x) => x.trade.observed.halfway);
  return {
    trades: {
      followed: items.length, finished: fin.length,
      running: count(trades, (t) => t.status === 'running'),
      runningStoppedByL: count(trades, (t) => t.status === 'running' && Boolean(t.stoppedByL)),
      notGraded: ng.length,
      notGradedWhy: ng.reduce((o, x) => { o[x.trade.why] = (o[x.trade.why] || 0) + 1; return o; }, {}),
      exitPriceMissing: count(fin, (x) => x.trade.exit.moment === 'official_open'),
      twinExitPriceMissing: {
        trim: count(fin, (x) => x.trade.twins.trim.graded && x.trade.twins.trim.trimmed && x.trade.twins.trim.moment === 'official_open'),
        target: count(fin, (x) => x.trade.twins.target.graded && x.trade.twins.target.endedBy === 'target_sale' && x.trade.twins.target.moment === 'official_open'),
      },
    },
    ended: {
      stop: stopped.length, deadline: count(fin, (x) => x.trade.exit.kind === 'deadline'),
      deadlineCloseBelowStop: count(fin, (x) => x.trade.exit.kind === 'deadline' && x.trade.exit.dueCloseBelowStop),
      trim: { trimmed: count(fin, (x) => x.trade.twins.trim.graded && x.trade.twins.trim.trimmed), notGraded: count(fin, (x) => !x.trade.twins.trim.graded) },
      target: { sold: count(fin, (x) => x.trade.twins.target.graded && x.trade.twins.target.endedBy === 'target_sale'), notGraded: count(fin, (x) => !x.trade.twins.target.graded) },
    },
    result: resultOf(rs),
    settlementSale: (() => {
      const dl = fin.filter((x) => x.trade.exit.kind === 'deadline');
      const v = dl.map((x) => x.trade.exit.settlementSale.r).filter((r) => typeof r === 'number');
      // Where each sale's price came from (refuter): first_window, official_open (labelled), or none: after_L, split,
      // basis_unknown, none.
      const sources = dl.reduce((o, x) => { const k = x.trade.exit.settlementSale.source; o[k] = (o[k] || 0) + 1; return o; }, {});
      return { deadlineTrades: dl.length, withSalePrice: v.length, sources, median: median(v), average: averageCell(v) };
    })(),
    market: { vsFund: market('fundReturn'), vsSpy: market('spyReturn'), noFund: count(fin, (x) => x.extra?.hasFund === false) },
    losses: {
      stopped: stopped.length, median: median(stopRs), worst: stopRs.length ? Math.min(...stopRs) : null,
      beyondPlan: count(stopped, (x) => x.trade.r < -1),
    },
    onTheWay: {
      n: fin.length,
      halfway: halfway.length, halfwayMedianSession: median(halfway.map((x) => x.trade.observed.halfway.n)),
      targetClose: count(fin, (x) => x.trade.observed.target), targetTouch: count(fin, (x) => x.trade.observed.touch),
      touchWithoutClose: count(fin, (x) => x.trade.observed.touch && !x.trade.observed.target),
      bestCloseMedian: median(fin.map((x) => x.trade.bestCloseR)), worstCloseMedian: median(fin.map((x) => x.trade.worstCloseR)),
      bestCloseMax: fin.length ? Math.max(...fin.map((x) => x.trade.bestCloseR)) : null,
      worstCloseMin: fin.length ? Math.min(...fin.map((x) => x.trade.worstCloseR)) : null,
    },
    twins: { trim: twinRow('trim'), target: twinRow('target') },
    size: sizeRows,
  };
}

/** Stored, rebuilt, then together (A6). */
export function bySource(items) {
  return {
    stored: measuresOf(items.filter((x) => x.extra.src === 'stored')),
    rebuilt: measuresOf(items.filter((x) => x.extra.src === 'rebuilt')),
    all: measuresOf(items),
  };
}

/** A2: still above the signal day's 20-session average at entry (fill > SMA_fast), results apart. */
export function aboveAverage(items) {
  const fin = items.filter((x) => x.trade.status === 'finished');
  const known = fin.filter((x) => typeof x.extra.sma20 === 'number');
  const above = known.filter((x) => x.trade.fill > x.extra.sma20);
  const notAbove = known.filter((x) => !(x.trade.fill > x.extra.sma20));
  return { finished: fin.length, unknown: fin.length - known.length, above: resultOf(above.map((x) => x.trade.r)), notAbove: resultOf(notAbove.map((x) => x.trade.r)) };
}

/** A3: the stop's distance in average ranges, (fill − S) ÷ ATR, results by band. */
export function atrBands(items) {
  const fin = items.filter((x) => x.trade.status === 'finished');
  const known = fin.filter((x) => typeof x.trade.stopDistanceBand === 'string');
  const out = { finished: fin.length, unknown: fin.length - known.length, bands: {} };
  for (const b of ATR_BANDS) out.bands[b.id] = resultOf(known.filter((x) => x.trade.stopDistanceBand === b.id).map((x) => x.trade.r));
  return out;
}

/**
 * A1: the ranking's cost, for one card. `nights` carries, per night, the names passing the card's gates, its
 * watchlist, each name's close class (stage 2) and the finished trade results by name.
 *   all passing  share at least 1 to 1 at the close, of measurable close plans, across every name passing the gates
 *   watchlist    the same across the watchlist
 *   on nights with more than five passing names: the top five (the watchlist) against the names left off, on that
 *   share and on the trades' results
 */
// `source` ('stored' | 'rebuilt' | 'all', A6) counts only the names whose levels have that source (`n.src[symbol]`);
// a night is "crowded" by ALL its passing names, whatever their source, so the split never changes which nights count.
export function rankingCost(nights, source = 'all') {
  const tally = () => ({ measurable: 0, atLeast1to1: 0 });
  const allPass = tally(); const watch = tally(); const top = tally(); const left = tally();
  const topR = []; const leftR = [];
  let crowded = 0;
  const add = (t, cls) => { if (cls) { t.measurable += 1; if (cls === 'qualifies') t.atLeast1to1 += 1; } };
  for (const n of nights) {
    const onList = new Set(n.watchlist);
    const counted = (s) => source === 'all' || n.src?.[s] === source;
    for (const s of n.passing) if (counted(s)) add(allPass, n.closeClass[s]);
    for (const s of n.watchlist) if (counted(s)) add(watch, n.closeClass[s]);
    if (n.passing.length > 5) {
      crowded += 1;
      for (const s of n.passing) {
        if (!counted(s)) continue;
        const mine = onList.has(s);
        add(mine ? top : left, n.closeClass[s]);
        if (typeof n.result[s] === 'number') (mine ? topR : leftR).push(n.result[s]);
      }
    }
  }
  return { allPass, watch, crowdedNights: crowded, top, left, topResult: resultOf(topR), leftResult: resultOf(leftR) };
}

const verdict = (ok) => (ok ? 'true' : 'not true');

/** The five readings for one group's items (all sources together). */
export function readingsOf(items) {
  const fin = items.filter((x) => x.trade.status === 'finished');
  const rs = fin.map((x) => x.trade.r);
  const out = {};
  if (rs.length < TOO_FEW) out[1] = { verdict: 'too few to tell', n: rs.length };
  else {
    const m = mean(rs); const range = resampleRange(rs);
    out[1] = { verdict: verdict(m > 0 && range.lo > 0), n: rs.length, mean: m, range };
  }
  const stopped = fin.filter((x) => x.trade.exit.kind === 'stop');
  if (stopped.length < TOO_FEW) out[2] = { verdict: 'too few to tell', n: stopped.length };
  else {
    const beyond = count(stopped, (x) => x.trade.r < -1);
    out[2] = { verdict: verdict(beyond / stopped.length > READING_THRESHOLDS.beyondPlanShare), n: stopped.length, beyond, share: beyond / stopped.length };
  }
  for (const [k, id] of [[3, 'target'], [4, 'trim']]) {
    const paired = fin.filter((x) => x.trade.twins[id].graded);
    if (paired.length < TOO_FEW) out[k] = { verdict: 'too few to tell', n: paired.length };
    else {
      const twin = mean(paired.map((x) => x.trade.twins[id].r)); const card = mean(paired.map((x) => x.trade.r));
      out[k] = { verdict: verdict(Math.abs(roundedGap(twin - card)) > READING_THRESHOLDS.twinGap), n: paired.length, twin, card, gap: twin - card };
    }
  }
  const known = fin.filter((x) => typeof x.extra.sma20 === 'number');
  const below = known.filter((x) => x.trade.fill < x.extra.sma20).map((x) => x.trade.r);
  const rest = known.filter((x) => !(x.trade.fill < x.extra.sma20)).map((x) => x.trade.r);
  if (below.length < TOO_FEW || rest.length < TOO_FEW) out[5] = { verdict: 'too few to tell', below: below.length, rest: rest.length };
  else {
    const gap = mean(rest) - mean(below);
    out[5] = { verdict: verdict(roundedGap(gap) > READING_THRESHOLDS.belowAverageGap), below: below.length, rest: rest.length, meanBelow: mean(below), meanRest: mean(rest), gap };
  }
  return out;
}
