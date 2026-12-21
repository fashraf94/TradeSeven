import { MIN_COMPLETED_BARS as TF } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { evaluateCards, trendOf, agrees, baseIds } from './cards.mjs';
import { addObservation, book, finish, bump } from './summary.mjs';
import { checkedWindow, readerAt, fundAt, ranksAt, missingAdjustment, disputed } from './windows.mjs';

// Run before reading any rank or quality document, including on replay.
// A refused window is the same typed refusal for the two paths.
export function proveTrend(data) {
  const proof = { checked: 0, readable: 0, valid: 0, nights: 0, differences: 0 };
  for (const day of data.sessions) {
    for (const s of data.stocks) {
      const w = checkedWindow(data.history[s], day, TF, data.nights);
      const t = trendOf(w);
      proof.checked++;
      if (w.ok) proof.readable++;
      if (t.entry.verdict === 'valid') proof.valid++;
      if (!agrees(t)) return { ...proof, differences: 1, first: { symbol: s, day } };
    }
    proof.nights++;
  }
  return proof;
}

export function auditOf(data) {
  const audit = {
    bars: 0, postFirst: 0, indicated: 0, unknown: 0, absent: {}, gaps: {}, before: 0,
    lacked: {}, eventBars: {}, excluded: {}, aliases: {}, restated: 0, splits: 0,
  };
  for (const s of data.stocks) {
    const h = data.history[s];
    audit.splits += h.exact.size;
    const span = disputed[s];
    for (const d of data.sessions) {
      if (!h.byDate.has(d)) {
        const why = data.lacked?.[d]?.[s] ?? 'absent';
        bump(audit.lacked, why);
        if (!h.first || d < h.first) audit.before++;
        else bump(audit.gaps, s);
        if (['GEF-B', 'MKC-V', 'HEI-A'].includes(s)) bump(audit.aliases, s);
        continue;
      }
      audit.bars++;
      if (span && d >= span[0] && d <= span[1]) bump(audit.eventBars, s);
      if (d !== h.first) audit.postFirst++;
      const why = missingAdjustment(h, d, data.nights);
      if (why) {
        bump(audit, why);
        bump(audit.absent, s);
      }
    }
  }
  return audit;
}

export function count(data, proof, { quality, ranksFor }) {
  if (proof.differences || proof.checked !== data.sessions.length * data.stocks.length) {
    throw new Error('P8 incomplete');
  }
  const full = book(data.stocks, data.sessions, false);
  const game = book(data.game, data.sessions, true);
  const gameSet = new Set(data.game);
  const ranks = [];
  const audit = auditOf(data);
  for (const [i, day] of data.sessions.entries()) {
    const funds = {};
    for (const symbol of data.funds) {
      const ctx = readerAt(data, symbol, i);
      const w = ctx.read(TF);
      funds[symbol] = fundAt(ctx);
      if (symbol === 'SPY') {
        funds.SPY.regime = trendOf(w).regime;
        funds.SPY.regimeGap = w.reason;
      }
    }
    const { bySymbol, gameRank, summary } = ranksAt(data, day, ranksFor(day));
    ranks.push(summary);
    for (const s of data.stocks) {
      const inGame = gameSet.has(s);
      const ctx = readerAt(data, s, i);
      const observation = evaluateCards(ctx, {
        spy: funds.SPY, fund: funds[data.sector[s]], rank: bySymbol[s],
        gameRank: gameRank[s], inGame, quality: quality[s]?.score,
      });
      if (disputed[s]) {
        for (const id of baseIds) {
          if (observation.out[id].missing === 'disputed_' + s) bump(audit.excluded, s);
        }
      }
      addObservation(full, s, i, observation, funds.SPY);
      if (inGame) addObservation(game, s, i, observation, funds.SPY);
    }
  }
  const scores = data.game.map(s => quality[s]?.score).filter(Number.isFinite);
  const scoreDates = [...new Set(Object.values(quality).map(q => q.stamp?.slice(0, 10)).filter(Boolean))].sort();
  return {
    full: finish(full), game: finish(game), proof, audit, ranks, stamps: data.stamps, version: data.version,
    scores: { n: scores.length, eligible: scores.filter(x => x >= 70).length, dates: scoreDates },
  };
}
