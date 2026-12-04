// scripts/experiments/base-cards-first-measurement/stage1.mjs
//
// The two base cards, first measurement — STAGE 1: every night's readings and watchlists (prompt §3, §4; rule 10).
// PURE: inputs in, one night's record out. The caller writes every night's record to disk before stage 2 runs.
//
// NO LOOK-AHEAD, BY STRUCTURE (rule 10):
//   • buildNight receives the FULL daily payloads and cuts every one at the night itself (cutAt) before anything reads
//     it; nothing below the cut line sees a row dated after the night. baseCards.test.js proves it: rows after the
//     night rewritten or removed give the same record, byte for byte, and a row on the night changed does not.
//   • this module imports nothing that reads a 5-minute bar or a next-session price (prices.mjs, fetch.mjs); the test
//     pins its import list.
//
// THE SETUP INPUT, per name (prompt §2): the stored record for (symbol, night) under the current rule set when the
// export carries one (label "stored"; its capture time kept, "captured late" when after 6:00 pm Eastern on its own
// session's day), else the store's chain replayed on the cut series (setup-frequency/storeReplay.mjs replayOne; label
// "rebuilt"). Where a stored record exists, the rebuilt one is computed beside it for the stored-against-rebuilt table.

import { replayOne } from '../setup-frequency/storeReplay.mjs';
import { mapDailyRows } from '../../../api/_utils/marketDataCache.js';
import {
  setupOf, factsOf, levelsOf, trendReadings, sectorReading, bookFit, walkGates, watchlistOf, rankTrend, rankDiversifier,
  TREND_GATES, DIVERSIFIER_GATES,
} from './cards.mjs';

/** The payload's rows dated on or before the night, as fresh objects. Everything in stage 1 reads through this. */
export function cutAt(payload, night) {
  return (Array.isArray(payload) ? payload : []).filter((r) => typeof r?.date === 'string' && r.date <= night).map((r) => ({ ...r }));
}

/** date → close on the rankings job's basis (mapDailyRows `close`, adjusted-preferred; compute-index-intelligence.js:175). */
export function closesOf(rows) {
  return new Map(mapDailyRows(rows).rows.map((r) => [r.date, r.close]));
}

/** The six numbers the stored-against-rebuilt table compares (prompt §6). */
function comparableOf(entry) {
  if (!entry) return null;
  const f = factsOf(entry);
  return { v: entry.verdict ?? null, ps: Array.isArray(entry.patternsSatisfied) ? [...entry.patternsSatisfied] : [], C: f.C, L: f.L, A: f.A, H: f.H };
}

/** Marked values → holdings with each one's share of invested equity (cash left out of the total). */
export function holdingsOf(values) {
  const entries = Object.entries(values || {}).filter(([, v]) => Number.isFinite(v) && v > 0).sort(([a], [b]) => (a < b ? -1 : 1));
  const total = entries.reduce((s, [, v]) => s + v, 0);
  return total > 0 ? entries.map(([symbol, v]) => ({ key: symbol, symbol, weight: v / total })) : [];
}

/** "Captured late": capturedAt after 6:00 pm Eastern on the record's own session day. */
export function capturedLate(capturedAt, session) {
  const ms = Date.parse(capturedAt);
  if (!Number.isFinite(ms)) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const etDate = `${parts.year}-${parts.month}-${parts.day}`;
  // To the millisecond: 6:00:30 pm is after 6:00 pm (a minute-level compare would call it on time).
  const sinceMidnightMs = ((Number(parts.hour) * 60 + Number(parts.minute)) * 60 + Number(parts.second)) * 1000 + (ms % 1000);
  return etDate > session || (etDate === session && sinceMidnightMs > 18 * 3_600_000);
}

/**
 * One night (prompt §3, §4).
 * @param {object} a
 * @param {string} a.night
 * @param {string[]} a.list              the night's stocks (stored list or today's)
 * @param {string} a.listSource          'stored' | 'today'
 * @param {object} a.payloads            symbol → raw daily payload (FULL; cut here)
 * @param {object} a.storedRecords       symbol → { entry, capturedAt } for this night, or absent
 * @param {(s: string) => string|null} a.fundOf      the stock's sector fund (today's map), or null
 * @param {(s: string) => string|null} a.sectorOf    the stock's sector in the book's vocabulary (today's map), or null
 * @param {Array<{ label: string, state: null|{ values: Object<string, number>, pending: string[] } }>} a.books  population A:
 *   each live Diversifier book that existed on the night, with its holdings' marked values at the night's close (null:
 *   unknown) and the names its admitted, unfilled ideas hold pending
 * @param {string} a.spy                 the market symbol
 */
export function buildNight({ night, list, listSource, payloads, storedRecords = {}, fundOf, sectorOf, books = [], spy = 'SPY' }) {
  const closes = {};
  const closesFor = (sym) => {
    if (!closes[sym]) closes[sym] = closesOf(cutAt(payloads[sym], night));
    return closes[sym];
  };
  const spyCloses = closesFor(spy);

  const names = {};
  const gaps = {};
  const valid = [];
  for (const symbol of list) {
    const stored = storedRecords[symbol] || null;
    const cut = cutAt(payloads[symbol], night);
    const rebuilt = cut.length > 0 ? replayOne({ series: cut, symbol, session: night, fetchedAt: 'stage1' }).entry : null;
    const entry = stored ? stored.entry : rebuilt;
    const src = stored ? 'stored' : (rebuilt ? 'rebuilt' : 'none');
    const setup = setupOf(entry, { expectedSession: night });
    const rec = { src, setup };
    rec.rebuiltValid = rebuilt ? setupOf(rebuilt, { expectedSession: night }).kind === 'valid_pullback' : null;
    if (stored) {
      rec.late = capturedLate(stored.capturedAt, night);
      rec.vsRebuilt = { stored: comparableOf(stored.entry), rebuilt: comparableOf(rebuilt) };
    }
    if (setup.kind === 'gap') gaps[setup.why] = (gaps[setup.why] || 0) + 1;
    if (setup.kind === 'valid_pullback') {
      const facts = factsOf(entry);
      rec.facts = { C: facts.C, L: facts.L, A: facts.A, H: facts.H };
      rec.levels = levelsOf(facts).status;
      const fund = fundOf(symbol);
      const stockCloses = closesFor(symbol);
      rec.trend = trendReadings({ stock: stockCloses, spy: spyCloses, fund: fund ? closesFor(fund) : null, night });
      rec.sector = sectorOf(symbol);
      valid.push(symbol);
    }
    names[symbol] = rec;
  }

  // The Trend Follower (card §2).
  const tCands = valid.map((symbol) => ({ symbol, readings: names[symbol].trend }));
  const tWalk = walkGates(tCands, TREND_GATES);
  const trend = {
    outcomes: Object.fromEntries(tCands.map((c, i) => [c.symbol, tWalk.outcomes[i]])),
    alone: tWalk.alone,
    usable: tCands.filter((_, i) => tWalk.usable[i]).map((x) => x.symbol),
    watchlist: watchlistOf(tCands, tWalk.outcomes, rankTrend).map((c) => c.symbol),
  };

  // The Diversifier (card §3), one walk per book state: population B (all cash), then each population-A book.
  // The book's own list leaves out the names it holds or has pending (agentSources.js namesTakenByBook, candidatesOf).
  const diversifierFor = (bookState, taken = new Set()) => {
    const book = bookState && Array.isArray(bookState.holdings)
      ? { holdings: bookState.holdings.map((h) => ({ ...h, sector: sectorOf(h.symbol), closes: closesFor(h.symbol) })) }
      : bookState;
    const cands = valid.filter((symbol) => !taken.has(symbol)).map((symbol) => {
      const fit = bookFit({ book, symbol, sector: sectorOf(symbol), closes: closesFor(symbol), night });
      const sector = names[symbol].trend.sector;
      return { symbol, fit, readings: { sector, overlap: fit.known ? { value: fit.overlap, known: true } : { value: null, known: false, why: fit.why } } };
    });
    const walk = walkGates(cands, DIVERSIFIER_GATES);
    return {
      outcomes: Object.fromEntries(cands.map((c, i) => [c.symbol, walk.outcomes[i]])),
      alone: walk.alone,
      usable: cands.filter((_, i) => walk.usable[i]).map((x) => x.symbol),
      fits: Object.fromEntries(cands.map((c) => [c.symbol, c.fit.known ? { exposure: c.fit.exposure, overlap: c.fit.overlap, pairs: c.fit.pairs } : { unknown: c.fit.why }])),
      watchlist: watchlistOf(cands, walk.outcomes, rankDiversifier).map((c) => c.symbol),
    };
  };
  const cash = diversifierFor({ cash: true });
  const popA = books.map(({ label, state }) => {
    const holdings = state ? holdingsOf(state.values) : [];
    const taken = new Set(state ? [...holdings.map((h) => h.symbol), ...(state.pending || [])] : []);
    const bookState = state === null ? null : (holdings.length > 0 ? { holdings } : { cash: true });
    return {
      label,
      known: state !== null,
      invested: holdings.length > 0,
      holdings: holdings.map((h) => ({ symbol: h.symbol, weight: h.weight, sector: sectorOf(h.symbol) })),
      taken: [...taken].sort(),
      ...diversifierFor(bookState, taken),
    };
  });

  const srcCount = { stored: 0, rebuilt: 0, none: 0 };
  for (const s of list) srcCount[names[s].src] += 1;
  return {
    night, listSource, listSize: list.length,
    setupSource: srcCount.stored === 0 ? 'rebuilt' : (srcCount.rebuilt + srcCount.none === 0 ? 'stored' : 'mixed'),
    srcCount, gaps, valid, names, trend, cash, popA,
  };
}

/** sectorReading is re-exported for the report's definitions table. */
export { sectorReading };
