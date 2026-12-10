// scripts/experiments/agent-evals/e1-desk-audit/table.mjs
//
// E1, the desk audit — ONE NIGHT'S TABLE: the candidate list (prompt §3) and code's readings for every candidate (§4).
// PURE apart from the payload reader it is handed. Nothing here reads a row dated after the night: every series is cut
// at the night (stage1.mjs cutAt) before anything reads it.
//
// THE CANDIDATE LIST is the product's own selector, agentSources.js candidatesOf, called unchanged on a snapshot built
// from the saved daily bars: each name of stage 1's list with a bar dated the night, priced at that bar's RAW close
// (EODHD `close`; `adjusted_close` folds in dividends and splits paid after the night), complete, and timed at the
// session's close (marks.js reads `quoteTs`, epoch seconds). candidatesOf keeps the universe stocks priced on that
// session, gives each its sector (symbols.js mandateSectorOf) and sorts by symbol, at most 200.
//
// THE READINGS, per name, from the ONE setup record stage 1 used for it. On every picked night stage 1 rebuilt that
// record (no stored record: asserted), so it is rebuilt here by the same call stage 1 made — storeReplay.mjs replayOne on
// the series cut at the night — and checked against stage 1's saved record: the setup's kind and reason for every name,
// and the facts and the three trend readings for every valid pullback. Any difference stops the run.
//   uptrend       the record's regime is 'uptrend' (tfSetupV1.js deriveRegime: C > SMA20 > SMA50, SMA50 rising)
//   setup         cards.mjs setupOf: valid_pullback → pullback_resume; no_pullback with valid_breakout_only → breakout; any
//                 other no_pullback → none; gap → gap (an evidence gap, never a price gap; requests.mjs prints the words)
//   extended      the record's `extension` check (C ≤ SMA20 + 2 × ATR14) read the other way round: false → extended
//   vs SPY        cards.mjs trendReadings `market`: computeRS(stock, SPY, 20).change, points
//   vs fund       cards.mjs trendReadings `sector`: computeRS(stock, its sector fund, 20).change, points
//   trend         cards.mjs trendReadings `trend`: computeRSTrend(stock, SPY, 10).trend
//   volume        the record's V ÷ V_avg (bar 0's volume over the mean of bars 1..20, the shared volume policy)
//   daily move    the record's ATR ÷ C, a percent (ATR14 on the record's own basis)
// THE MARKET LINE: SPY's own record by the same replay — above or below its 50-day average (C against SMA_slow) and
// whether the 50-day is rising (the record's `slow_rising` check) — and each sector fund's 20-session change, the ONE
// new arithmetic here (fundChange20: the last close over the close 20 sessions earlier, less one, in percent, rounded to
// three decimals as computeRS rounds).
// THE WATCHLISTS: stage 1's own, as saved — the Trend Follower's `trend.watchlist` and the Diversifier's all-cash
// `cash.watchlist` (the book here is all cash).

import { cutAt, closesOf } from '../../base-cards-first-measurement/stage1.mjs';
import { setupOf, factsOf, trendReadings } from '../../base-cards-first-measurement/cards.mjs';
import { replayOne } from '../../setup-frequency/storeReplay.mjs';
import { candidatesOf } from '../../../../api/_utils/practiceField/agentSources.js';
import { STOCK_UNIVERSE, TICKER_TO_SECTOR } from '../../../../api/_utils/rankingConfig.js';
import { getSessionForDate } from '../../../../api/_utils/marketSchedule.js';
import { SPY } from './sources.mjs';

export const SECTOR_FUNDS = Object.freeze(Object.keys(STOCK_UNIVERSE));
export const fundOfStock = (s) => TICKER_TO_SECTOR[s] ?? null;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** The saved row dated exactly `night`, or null. */
export function rowOn(payload, night) {
  return (Array.isArray(payload) ? payload : []).find((r) => r?.date === night) ?? null;
}

/** The snapshot candidatesOf reads, built from the saved bars: every listed name with a raw close dated the night. */
export function snapshotOf(night, list, payloadOf) {
  const day = getSessionForDate(night);
  if (!day?.isTradingDay) throw new Error(`snapshotOf: ${night} is not a session on the calendar of record`);
  const quoteTs = Math.floor(day.closeMs / 1000);
  const symbols = {};
  for (const s of list) {
    const row = rowOn(payloadOf(s), night);
    if (row && isNum(row.close) && row.close > 0) symbols[s] = { price: row.close, complete: true, quoteTs };
  }
  return { sessionDate: night, symbols };
}

/** The setup in the table's words. */
export function setupWordOf(setup) {
  if (setup.kind === 'valid_pullback') return 'pullback_resume';
  if (setup.kind === 'no_pullback') return setup.why === 'valid_breakout_only' ? 'breakout' : 'none';
  return 'gap';
}

/** A record's named check result: true, false, or null (unknown or absent). */
export function checkResultOf(entry, id) {
  const c = Array.isArray(entry?.checks) ? entry.checks.find((x) => x.id === id) : null;
  return c && typeof c.result === 'boolean' ? c.result : null;
}

const factValue = (entry, name) => (isNum(entry?.factsUsed?.[name]?.value) ? entry.factsUsed[name].value : null);

/** A fund's 20-session change in percent, from closes cut at the night (null without a bar on the night or 21 closes). */
export function fundChange20(closes, night) {
  if (!closes || !closes.has(night)) return null;
  const dates = [...closes.keys()].filter((d) => d <= night).sort().reverse();
  if (dates.length < 21) return null;
  const now = closes.get(dates[0]);
  const then = closes.get(dates[20]);
  if (!isNum(now) || !isNum(then) || then === 0) return null;
  return Number((((now - then) / then) * 100).toFixed(3));
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * One night's table. `stage1` is the night's saved stage-1 record; `payloadOf(sym)` the run's saved daily payload.
 * Throws on any disagreement with stage 1, on a stored-record night, or on a name with no payload.
 */
export function nightTable({ night, stretch, stage1, payloadOf }) {
  if (!stage1 || stage1.night !== night) throw new Error(`nightTable: no stage-1 record for ${night}`);
  const list = Object.keys(stage1.names).sort();
  const candidates = candidatesOf(snapshotOf(night, list, payloadOf), new Set(), { session: night });
  const listed = new Set(candidates.map((c) => c.symbol));
  const outside = candidates.filter((c) => !Object.hasOwn(stage1.names, c.symbol)).map((c) => c.symbol);
  if (outside.length > 0) throw new Error(`nightTable ${night}: candidates outside stage 1's list: ${outside.join(', ')}`);

  const cutCloses = new Map();
  const closesFor = (sym) => {
    if (!cutCloses.has(sym)) cutCloses.set(sym, closesOf(cutAt(payloadOf(sym), night)));
    return cutCloses.get(sym);
  };
  const spyCloses = closesFor(SPY);

  const names = {};
  let validChecked = 0;
  for (const symbol of list) {
    const saved = stage1.names[symbol];
    if (saved.src !== 'rebuilt') throw new Error(`nightTable ${night} ${symbol}: stage 1's record is '${saved.src}', not rebuilt`);
    const payload = payloadOf(symbol);
    if (!Array.isArray(payload)) throw new Error(`nightTable ${night} ${symbol}: no saved daily payload`);
    const cut = cutAt(payload, night);
    const entry = cut.length > 0 ? replayOne({ series: cut, symbol, session: night, fetchedAt: 'stage1' }).entry : null;
    const setup = setupOf(entry, { expectedSession: night });
    if (setup.kind !== saved.setup.kind || setup.why !== saved.setup.why) {
      throw new Error(`nightTable ${night} ${symbol}: setup ${setup.kind}/${setup.why} differs from stage 1's ${saved.setup.kind}/${saved.setup.why}`);
    }
    const fund = fundOfStock(symbol);
    const trend = trendReadings({ stock: closesFor(symbol), spy: spyCloses, fund: fund ? closesFor(fund) : null, night });
    if (setup.kind === 'valid_pullback') {
      const f = factsOf(entry);
      if (!same({ C: f.C, L: f.L, A: f.A, H: f.H }, saved.facts)) throw new Error(`nightTable ${night} ${symbol}: facts differ from stage 1's`);
      if (!same(trend, saved.trend)) throw new Error(`nightTable ${night} ${symbol}: trend readings differ from stage 1's`);
      validChecked += 1;
    }
    const C = factValue(entry, 'C');
    const A = factValue(entry, 'ATR');
    const V = factValue(entry, 'V');
    const Vavg = factValue(entry, 'V_avg');
    const ext = checkResultOf(entry, 'extension');
    names[symbol] = {
      listed: listed.has(symbol),
      fund,
      setup: setupWordOf(setup),
      setupWhy: setup.why,
      uptrend: entry?.regime === 'uptrend' ? true : (entry?.regime === 'downtrend' || entry?.regime === 'no_trend' ? false : null),
      extended: ext === null ? null : !ext,
      rsSpy: trend.market.known ? trend.market.value : null,
      rsFund: trend.sector.known ? trend.sector.value : null,
      rsTrend: trend.trend.known ? trend.trend.value : null,
      volRatio: isNum(V) && isNum(Vavg) && Vavg > 0 ? V / Vavg : null,
      atrPct: isNum(A) && isNum(C) && C > 0 ? (A / C) * 100 : null,
    };
  }

  if (validChecked !== stage1.valid.length) throw new Error(`nightTable ${night}: ${validChecked} valid pullbacks rebuilt, stage 1 saved ${stage1.valid.length}`);

  // The market line.
  const spyCut = cutAt(payloadOf(SPY), night);
  const spyEntry = spyCut.length > 0 ? replayOne({ series: spyCut, symbol: SPY, session: night, fetchedAt: 'stage1' }).entry : null;
  const spyC = factValue(spyEntry, 'C');
  const spySlow = factValue(spyEntry, 'SMA_slow');
  const market = {
    spyAbove50: isNum(spyC) && isNum(spySlow) && spyC !== spySlow ? spyC > spySlow : null,
    spy50Rising: checkResultOf(spyEntry, 'slow_rising'),
    funds: SECTOR_FUNDS.map((fund) => ({ fund, sector: STOCK_UNIVERSE[fund]?.name ?? null, change20: fundChange20(closesFor(fund), night) })),
  };

  return {
    night,
    stretch,
    closeBasis: 'raw',
    candidates,
    notListed: list.filter((s) => !listed.has(s)),
    names,
    market,
    watchlists: { TF: [...stage1.trend.watchlist], DV: [...stage1.cash.watchlist] },
    stage1Agreement: { names: list.length, validChecked, validSaved: stage1.valid.length },
  };
}
