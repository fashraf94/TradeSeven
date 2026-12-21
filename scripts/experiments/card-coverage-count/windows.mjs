// All dates below are inclusive. The longer disputed spans cover both
// the observed step and the vendor date (session 2 report, run stop 2).
import {
  asAdapterRows, rankSwings, splitAnswerAt, swingOf, windowOf,
} from './source.mjs';
import { alignedNewestFirst, RS_PERIOD } from '../base-cards-first-measurement/cards.mjs';
import { computeRS } from '../../../api/_utils/indexIntelligence.js';
import { calculateSMA } from '../../../api/_utils/technicalCalculations.js';

export const disputed = {
  ENHA: ['2026-10-26', '2026-10-29'],
  MSGK: ['2026-10-26', '2026-10-27'],
  CBSH: ['2026-12-01', '2026-12-01'],
  CMCSA: ['2026-01-05', '2026-01-05'],
  HON: ['2026-06-29', '2026-06-29'],
  SPGI: ['2026-07-01', '2026-07-01'],
};

export function checkedWindow(h, day, size, nights) {
  const w = windowOf(h, day, size, nights);
  const span = disputed[h.symbol];
  if (span && w.window?.from <= span[1] && day >= span[0] &&
      (w.ok || w.reason === 'split_in_window' || w.reason === 'splits_unknown')) {
    return { ok: false, reason: 'disputed_' + h.symbol, also: w.reason };
  }
  return w;
}

// First held bar is the seed for smoothed indicators. A missing session
// *after* that bar breaks the history. Never seed afresh after a gap.
// A clean longer window validates all its prefixes on tonight's basis.
// If it fails, read shorter windows independently so they can recover.
export function readerAt(data, symbol, i) {
  const h = data.history[symbol];
  const day = data.sessions[i];
  const age = h.first && day >= h.first ? i - data.sessions.indexOf(h.first) + 1 : 0;
  const memo = {};
  let clean;
  const read = size => {
    if (memo[size]) return memo[size];
    if (clean && size <= clean.bars.length) {
      return memo[size] = { ok: true, bars: clean.bars.slice(0, size) };
    }
    const w = checkedWindow(h, day, size, data.nights);
    if (w.ok) clean = w;
    return memo[size] = w;
  };
  return { h, day, age, read, nights: data.nights };
}

export function missingAdjustment(h, date, nights) {
  if (date === h.first) return null; // no earlier bar to restate
  const answer = splitAnswerAt(h, date, nights);
  return ['none', 'exact'].includes(answer.kind) ? null : answer.kind;
}

// A fresh split-derived basis ending on *this* date. The adapter exempts
// its oldest row, so check that row's answer separately when the stock
// has an earlier bar. Never bridge a missing pair by reaching back farther.
export function adjustedAt(ctx) {
  const w = ctx.read(RS_PERIOD + 1);
  if (!w.ok) return w;
  const dates = w.bars.map(b => b.date);
  if (missingAdjustment(ctx.h, dates.at(-1), ctx.nights)) {
    return { ok: false, reason: 'adjusted_close_missing' };
  }
  const splitAnswers = new Map(dates.map(d => [d, splitAnswerAt(ctx.h, d, ctx.nights)]));
  const raw = dates.map(d => ctx.h.byDate.get(d));
  const { rows, dropped } = asAdapterRows(raw, { splitAnswers });
  if (dropped || rows.length !== dates.length || rows.some(b => !(b.adjustedClose > 0))) {
    return { ok: false, reason: 'adjusted_close_missing' };
  }
  return { ok: true, map: new Map(rows.map(b => [b.date, b.adjustedClose])) };
}

export function fundAt(ctx) {
  const w = ctx.read(50);
  return {
    rs: adjustedAt(ctx),
    above: w.ok ? w.bars[0].close > calculateSMA(w.bars.map(b => b.close), 50) : null,
    reason: w.reason,
  };
}

export function strength(stock, fund, day, label) {
  if (!stock.ok) return stock;
  if (!fund?.rs.ok) return { ok: false, reason: label + '_' + (fund?.rs.reason ?? 'missing') };
  const pair = alignedNewestFirst(stock.map, fund.rs.map, day);
  const change = pair && computeRS(pair.a, pair.b, RS_PERIOD)?.change;
  return Number.isFinite(change) ? { ok: true, value: change } : { ok: false, reason: label + '_date_gap' };
}

// Match the original cross-section even when a known corporate action
// disqualifies that stock's card window. Never silently re-rank its peers.
// For the game-only control the SAME app helper ranks just the game swings.
export function ranksAt(data, day, stored) {
  const make = symbol => ({
    kind: 'stock', symbol, facts: { swing: swingOf(data.history[symbol], day, data.nights) },
  });
  const all = data.stocks.map(make);
  rankSwings(all);
  const gameSet = new Set(data.game);
  const game = all.filter(row => gameSet.has(row.symbol))
    .map(row => ({ ...row, facts: { swing: row.facts.swing } }));
  rankSwings(game);
  const bySymbol = {};
  let different = 0;
  let count = 0;
  for (const { symbol, facts } of all) {
    const rebuilt = facts.swingRank;
    const r = stored ? stored[symbol] : rebuilt;
    if (!r || (r.ok && (!Number.isInteger(r.value) || r.value < 0 || r.value > 100))) {
      throw new Error('Invalid swing rank');
    }
    if (stored && (r.ok !== rebuilt.ok || r.value !== rebuilt.value ||
        r.reason !== rebuilt.reason || r.of !== rebuilt.of)) different++;
    if (r.ok) count++;
    bySymbol[symbol] = r;
  }
  return {
    bySymbol, gameRank: Object.fromEntries(game.map(r => [r.symbol, r.facts.swingRank])),
    summary: { day, source: stored ? 'stored' : 'rebuilt', count, game: game.filter(r => r.facts.swingRank.ok).length, different },
  };
}
