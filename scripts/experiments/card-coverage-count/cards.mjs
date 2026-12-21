// P1–P10, Dec 21. Each result is a fire (with levels), a measured
// miss, or an explicit gap. A gate never hides another required gap.
import {
  evaluateTfEntry, deriveRegime, computeTfFacts,
} from '../../../api/_utils/setupEvaluator/tfSetupV1.js';
import { MIN_COMPLETED_BARS as TF, TF_SETUP_V1_THRESHOLDS as T } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { classifyVolume } from '../../../api/_utils/setupEvaluator/volumePolicy.js';
import { toDecimal as D, compareDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import {
  calculateSMA, calculateNR7, calculateRSISeries, calculateMACD, calculateBollingerBands,
} from '../../../api/_utils/technicalCalculations.js';
import { adjustedAt, strength } from './windows.mjs';
import { levels, pullbackLevels, below, plusTwo, mid, scale, atMost, within } from './levels.mjs';
import { factsOf } from '../base-cards-first-measurement/cards.mjs';

export const cards = [
  // ID, name, history, limit, control (v)
  [1, 'Pullback and Resume', TF, 10, 'Drop both strength gates'],
  [2, 'Breakout', TF, 10, 'Drop extension cap'],
  [3, 'Tight day, then expansion', TF, 5, 'Drop extension cap'],
  [4, 'Pullback, all cash', TF, 10, 'Add SPY strength'],
  [5, 'Uncovered sector, all cash', 51, 10, 'First intraday test'],
  [6, 'Washed-out turn', 20, 10, 'Allow consecutive clears'],
  [7, 'Lower-band reclaim', 36, 10, 'Any break length, five-low stop'],
  [8, 'Left behind in a strong sector', 50, 10, 'Only yesterday below or at mean'],
  [9, 'Big-mover breakout', 21, 5, 'Game-only swing rank'],
  [10, 'Squeeze release', 144, 5, 'Yesterday only, 140 bars'],
  [11, 'Deep pullback to the 50-day', 61, 10, '1% tolerance'],
  [12, 'Quality pullback', 200, 60, 'First touch only'],
  [13, 'Quality base breakout', 32, 60, 'Width from closes'],
  [15, 'Calm uptrend pullback', 200, 60, 'Drop close above 50-day'],
  [17, 'Failed breakdown reclaim', 21, 10, 'Drop volume floor'],
  [18, 'High-swing momentum shift', 50, 5, 'Top third'],
  [19, 'Calm base support hold', 51, 60, '15% range'],
].map(([id, name, need, limit, control]) => ({ id: String(id), name, need, limit, control }));
export const baseIds = cards.map(c => c.id);
const qualityIds = ['12', '13', '15'];
export const isQuality = id => id.endsWith('q');
export const keyOf = id => String(parseInt(id, 10));
export const spec = Object.fromEntries(cards.map(c => [c.id, c]));
export const needOf = id => id === '10v' ? 140 : spec[keyOf(id)].need;
export const idsFor = isGame => cards.flatMap(({ id }) => [
  id, ...(isGame || id !== '9' ? [id + 'v'] : []),
  ...(id === '17' ? ['17l'] : []),
  ...(isGame && qualityIds.includes(id) ? [id + 'q', id + 'vq'] : []),
]);
const miss = Object.freeze({ fire: false });
const gap = reason => ({ missing: reason });
const targetAbove = (x, close) => x > close ? D(x) : null;
const max = (bars, n, offset = 1, field = 'high') => Math.max(...bars.slice(offset, offset + n).map(b => b[field]));
const min = (bars, n, offset = 0, field = 'low') => Math.min(...bars.slice(offset, offset + n).map(b => b[field]));
const closes = bars => bars.map(b => b.close);
const sma = (bars, n, offset = 0) => calculateSMA(closes(bars.slice(offset, offset + n)), n);

// Deliberately assemble 1v and 2 from the evaluator's individual checks,
// independently of its valid verdict and its primary-pattern tie breaker.
export function trendOf(w) {
  const entry = evaluateTfEntry(w);
  const regime = deriveRegime(entry.checks);
  const checks = Object.fromEntries(entry.checks.map(c => [c.id, c.result]));
  const up = regime === 'uptrend';
  const capped = checks.extension === true;
  const touch = up && checks.pullback_touch === true && checks.pullback_close === true && capped;
  const breakout = up && checks.breakout_close === true && checks.breakout_volume === true;
  const pull = !w.ok ? gap(w.reason) : touch ? pullbackLevels(entry) : miss;
  let uncapped;
  if (!w.ok) uncapped = gap(w.reason);
  else if (checks.breakout_volume === 'unknown') uncapped = gap('unusable_volume');
  else if (breakout) {
    const { C, H, A } = factsOf(entry);
    uncapped = levels(C, below(H, A, 0.5));
  } else uncapped = miss;
  return {
    entry, regime, capped, up, pull, uncapped,
    breakout: capped || uncapped.missing ? uncapped : miss,
  };
}

export function agrees(t) {
  const valid = t.entry.verdict === 'valid';
  const has = name => valid && t.entry.patternsSatisfied.includes(name);
  return Boolean(t.pull.fire || t.breakout.fire) === valid &&
    Boolean(t.pull.fire) === has('pullback_resume') && Boolean(t.breakout.fire) === has('breakout');
}

function withStrength(pull, ...readings) {
  if (pull.missing) return pull;
  const unavailable = readings.find(r => !r.ok);
  if (unavailable) return gap(unavailable.reason);
  return readings.every(r => r.value > 0) ? pull : miss;
}

// P3. Both smoothed indicators get the complete, split-restated prefix.
// The second MACD starts one session earlier on that same raw basis.
function turns(out, w, age) {
  if (!w.ok) {
    out[6] = out['6v'] = out[7] = out['7v'] = gap(w.reason);
    return;
  }
  const bars = w.bars;
  const c = closes(bars);
  const rsi = calculateRSISeries(c);
  const washed = Math.min(...rsi.slice(0, 5)) < 30 && c[0] > max(bars, 3);
  const target = targetAbove(calculateSMA(c, 20), c[0]);
  const short = age < 100;
  const atr = () => computeTfFacts({ bars }).facts.ATR;
  out['6v'] = washed ? { ...levels(c[0], below(min(bars, 5), atr(), 0.25), target), short } : miss;
  out[6] = c[1] <= max(bars, 3, 2) ? out['6v'] : miss;
  if (age < 36) {
    out[7] = out['7v'] = gap('too_few_sessions');
    return;
  }
  const inside = k => c[k] >= calculateBollingerBands(c.slice(k, k + 20)).lower;
  const reclaim = inside(0) && !inside(1) &&
    calculateMACD(c).histogram > calculateMACD(c.slice(1)).histogram;
  out[7] = out['7v'] = miss;
  if (reclaim) {
    const end = [2, 3, 4].find(inside);
    if (end) out[7] = { ...levels(c[0], D(min(bars, end)), target), short };
    out['7v'] = { ...levels(c[0], D(min(bars, 5)), target), short };
  }
}

function squeeze(w, lookback) {
  if (!w.ok) return gap(w.reason);
  const c = closes(w.bars);
  const band = i => calculateBollingerBands(c.slice(i, i + 20));
  if (c[0] <= band(0).upper || c[1] > band(1).upper) return miss;
  const widths = Array.from({ length: 119 + lookback }, (_, i) => band(i + 1).bandwidth);
  let fired = false;
  let tied = false;
  for (let k = 0; k < lookback; k++) {
    const prior = Math.min(...widths.slice(k + 1, k + 120));
    if (widths[k] <= prior) fired = true;
    if (widths[k] === prior) tied = true;
  }
  const stop = D(calculateSMA(c, 20));
  return fired ? { ...levels(c[0], stop, plusTwo(c[0], computeTfFacts(w).facts.ATR)), tied } : miss;
}

function rankGate(r, pass, hit) {
  if (!r?.ok) return gap(r?.reason ?? 'missing_rank');
  return pass(r.value) ? hit : miss;
}

// Pure. Each reader is bound to one stock and one date. The supplied
// ranks and fund readings belong to the same date. No rolling future data.
export function evaluateCards(ctx, { spy, fund, rank, gameRank, inGame = false, quality }) {
  const out = {};
  const { read, day, age } = ctx;
  const full = read(Math.max(20, age));
  turns(out, full, age);
  out[10] = squeeze(read(144), 5);
  out['10v'] = squeeze(read(140), 1);
  const group = (n, ids, fn) => {
    const w = read(n);
    if (!w.ok) {
      for (const id of ids) out[id] = out[id + 'v'] = gap(w.reason);
    } else fn(w.bars);
  };

  const trendWindow = read(TF);
  const t = trendOf(trendWindow);
  out['1v'] = t.pull;
  out[2] = t.breakout;
  out['2v'] = t.uncapped;
  const rs = adjustedAt(ctx);
  const sectorRS = strength(rs, fund, day, 'sector');
  const spyRS = strength(rs, spy, day, 'spy');
  out[4] = withStrength(t.pull, sectorRS);
  out[1] = out['4v'] = withStrength(t.pull, sectorRS, spyRS);
  group(TF, ['3'], b => {
    const yesterday = b.slice(1, 8);
    const tight = calculateNR7(yesterday.map(x => x.high), yesterday.map(x => x.low)).nr7;
    out['3v'] = t.up && tight && b[0].close > b[1].high
      ? levels(b[0].close, D(b[1].low), targetAbove(max(b, 20), b[0].close)) : miss;
    out[3] = t.capped ? out['3v'] : miss;
  });

  const w21 = read(21);
  const f = w21.ok ? computeTfFacts(w21).facts : {};
  // computeTfFacts uses classifyVolume on all 21 observations and the
  // exact decimal 20-session mean. Do not use the partial-volume profile.
  const { C, ATR: A, swingHigh: H, swingLow: L, V, V_avg } = f;
  const volumeKnown = classifyVolume(V).usable && classifyVolume(V_avg).usable;
  const volume = k => compareDecimal(D(V), scale(V_avg, k));
  const heavy = volumeKnown && volume(T.breakoutVolumeMultiple) >= 0;
  const noVolume = gap('unusable_volume');
  const priorTarget = w21.ok ? targetAbove(H, C) : null;

  group(51, ['5', '19'], b => {
    const avg = sma(b, 50);
    const prev = sma(b, 50, 1);
    const touch = b[0].low <= avg && b[1].low > prev;
    const hit = C > avg && sectorRS.value > 0 ? levels(C, below(avg, A), priorTarget) : miss;
    out[5] = !sectorRS.ok ? gap(sectorRS.reason) : b[1].close <= prev ? hit : miss;
    out['5v'] = !sectorRS.ok ? gap(sectorRS.reason) : touch ? hit : miss;
    const calm = limit => rankGate(rank, r => r <= 33,
      touch && C > avg && within(H, L, limit) ? levels(C, below(L, A)) : miss);
    out[19] = calm(0.10);
    out['19v'] = calm(0.15);
  });
  group(50, ['8', '18'], b => {
    const up = C > f.SMA_fast;
    const under = k => b[k].close <= sma(b, 20, k);
    if (!sectorRS.ok || fund?.above == null) {
      out[8] = out['8v'] = gap(sectorRS.reason ?? 'sector_' + (fund?.reason ?? 'missing'));
    } else {
      out['8v'] = fund.above && sectorRS.value <= -10 && up && under(1)
        ? levels(C, below(min(b, 10), A, 0.25), priorTarget) : miss;
      out[8] = [2, 3, 4, 5].every(under) ? out['8v'] : miss;
    }
    const slow = sma(b, 50);
    const shift = heavy && f.SMA_fast <= slow && up && under(1)
      ? levels(C, below(b[0].low, A, 0.5), targetAbove(slow, C) ?? plusTwo(C, A)) : miss;
    out[18] = volumeKnown ? rankGate(rank, r => r >= 80, shift) : noVolume;
    out['18v'] = volumeKnown ? rankGate(rank, r => r >= 67, shift) : noVolume;
  });
  group(21, ['9', '17'], b => {
    const pop = heavy && C >= H ? levels(C, below(C, A), plusTwo(C, A)) : miss;
    out[9] = volumeKnown ? rankGate(rank, r => r >= 80, pop) : noVolume;
    out['9v'] = volumeKnown ? rankGate(gameRank, r => r >= 80, pop) : noVolume;
    const reclaim = b[0].low < L && C > L
      ? levels(C, below(b[0].low, A, 0.25), targetAbove(f.SMA_fast, C)) : miss;
    out['17v'] = reclaim;
    out[17] = !volumeKnown ? noVolume : volume(1.2) >= 0 ? reclaim : miss;
    out['17l'] = !volumeKnown ? noVolume : volume(1.2) <= 0 ? reclaim : miss;
  });
  if (!w21.ok) out['17l'] = out[17];

  group(61, ['11'], b => {
    const peak = max(b, 60);
    const avg = sma(b, 50);
    const prev = sma(b, 50, 1);
    const deep = atMost(C, 0.90, peak) ? levels(C, scale(0.95, C), D(peak)) : miss;
    out[11] = b[0].low <= avg && C > avg && b[1].low > prev ? deep : miss;
    out['11v'] = C >= avg && atMost(b[0].low, 1.01, avg) && !atMost(b[1].low, 1.01, prev) ? deep : miss;
  });
  group(200, ['12', '15'], b => {
    const avg = sma(b, 50);
    const slow = sma(b, 200);
    const touched = min(b, 3) <= avg;
    const hold = C > slow && C > avg ? levels(C, below(avg, A)) : miss;
    out[12] = touched ? hold : miss;
    out['12v'] = b[0].low <= avg && b[1].low > sma(b, 50, 1) ? hold : miss;
    const calm = touched && C > slow ? levels(C, D(slow)) : miss;
    out[15] = rankGate(rank, r => r <= 33, C > avg ? calm : miss);
    out['15v'] = rankGate(rank, r => r <= 33, calm);
  });
  group(32, ['13'], b => {
    const high = max(b, 30);
    const low = min(b, 30, 1);
    const clear = C > high && b[1].close <= max(b, 30, 2) ? levels(C, mid(high, low)) : miss;
    out[13] = within(high, low, 0.15) ? clear : miss;
    out['13v'] = within(max(b, 30, 1, 'close'), min(b, 30, 1, 'close'), 0.15) ? clear : miss;
  });
  if (inGame) {
    for (const id of qualityIds) for (const k of [id, id + 'v']) {
      out[k + 'q'] = out[k].missing ? out[k] : !Number.isFinite(quality)
        ? gap('quality_missing') : quality >= 70 ? out[k] : miss;
    }
  } else delete out['9v'];
  return { out, regime: t.regime, regimeGap: trendWindow.reason };
}
