// scripts/experiments/base-cards-first-measurement/stage2.mjs
//
// The two base cards, first measurement — STAGE 2: the close and the first window (prompt §5). The only stage that
// reads a price dated after the night. It reads stage 1's records FROM DISK (run.mjs), never stage 1's inputs, and
// applies the night's frozen levels (recomputed from the night's own C, L, A and H by cards.mjs levelsOf) to:
//   the close           P = C
//   the first window    P = the reconstructed 10:00 price (prices.mjs firstWindowPrice), for symbols whose 5-minute
//                       bars were fetched; else "not fetched" (prompt rule 5 fetches only names that reach a watchlist)
//   the official open   P = the next session's raw open, for context
// A split between the night and the next session is "price basis changed" (prices.mjs priceBasisChanged); a missing
// 9:55 bar is "no first-window price". A split check that could not be run is "price basis unknown" (review finding 5):
// unknown is never read as "no split". None of the three is a failed plan.

import { levelsOf, planAt, stopDistanceOf } from './cards.mjs';
import { firstWindowPrice, officialOpen, priceBasisChanged, windowPrice } from './prices.mjs';

/** The price check at P, or why there is none. */
function atPrice(levels, P, { basisChanged, fetched = true, fetchFailed = false }) {
  if (basisChanged === true) return { cls: 'basis_changed', price: null, ratio: null };
  if (basisChanged === null) return { cls: 'basis_unknown', price: null, ratio: null };
  if (fetchFailed) return { cls: 'fetch_failed', price: null, ratio: null };
  if (!fetched) return { cls: 'not_fetched', price: null, ratio: null };
  if (P === null) return { cls: 'no_price', price: null, ratio: null };
  const p = planAt(levels, P);
  return { cls: p.cls, price: P, ratio: p.ratio };
}

/**
 * One name on one night: the close, the first window and the open.
 * @param {{ facts: object }} rec   stage 1's record of a valid pullback
 */
export function checkName({ rec, symbol, next, payload, candles, fetchFailed = false }) {
  const levels = levelsOf(rec.facts);
  const out = { levels: levels.status, why: levels.why ?? null };
  if (levels.status !== 'measurable') return out;
  out.S = levels.S; out.T = levels.T; out.C = levels.C;
  out.stopDistance = stopDistanceOf(levels);
  const close = planAt(levels, levels.C);
  out.close = { cls: close.cls, ratio: close.ratio };
  const basisChanged = next ? priceBasisChanged({ payload, symbol, next }) : false; // true | false | null (unknown)
  out.basisChanged = basisChanged;
  out.firstWindow = next ? atPrice(levels, candles ? firstWindowPrice(candles, next) : null, { basisChanged, fetched: Boolean(candles), fetchFailed }) : { cls: 'no_next_session', price: null, ratio: null };
  out.open = next ? atPrice(levels, officialOpen(payload, next), { basisChanged }) : { cls: 'no_next_session', price: null, ratio: null };
  return out;
}

/** Every valid pullback of one night (the watchlists are subsets of it). */
/** `fetchFailed`: the symbols whose one 5-minute request failed (told apart from symbols never asked, refuter B). */
export function checkNight({ night, next, payloads, candlesOf, fetchFailed = new Set() }) {
  const out = {};
  for (const symbol of night.valid) {
    out[symbol] = checkName({ rec: night.names[symbol], symbol, next, payload: payloads[symbol], candles: candlesOf(symbol), fetchFailed: fetchFailed.has(symbol) });
  }
  return out;
}

/**
 * The check of the reconstructed price (prompt §5): one real fill against the rebuilt price for the same window and the
 * official open, and whether the real price in place of the rebuilt one would change a 1-to-1 decision, with the
 * stock's levels from the session before (`levelsFacts`, from that session's record, valid pullback or not).
 */
export function checkFill({ fill, candles, payload, levelsFacts, fetched }) {
  const rebuilt = fetched && fill.slot ? windowPrice(candles, fill.session, fill.slot) : null;
  const open = officialOpen(payload, fill.session);
  const gap = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? { usd: a - b, pct: ((a - b) / b) * 100 } : null);
  const out = {
    symbol: fill.symbol, session: fill.session, slot: fill.slot, executed: fill.executedPrice, mark: fill.mark, rebuilt, open,
    fetched, gapExecutedVsRebuilt: gap(fill.executedPrice, rebuilt), gapMarkVsRebuilt: gap(fill.mark, rebuilt), gapExecutedVsOpen: gap(fill.executedPrice, open),
  };
  const levels = levelsFacts ? levelsOf(levelsFacts) : { status: 'unavailable', why: 'no_record' };
  out.levels = levels.status;
  if (levels.status === 'measurable' && Number.isFinite(rebuilt) && Number.isFinite(fill.executedPrice)) {
    const a = planAt(levels, rebuilt).cls === 'qualifies';
    const b = planAt(levels, fill.executedPrice).cls === 'qualifies';
    out.decision = { rebuilt: a, executed: b, changes: a !== b };
  } else out.decision = null;
  return out;
}
