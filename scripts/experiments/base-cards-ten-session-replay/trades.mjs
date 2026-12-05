// scripts/experiments/base-cards-ten-session-replay/trades.mjs
//
// The two base cards followed for ten sessions — WHICH PLANS BECOME TRADES (prompt §2). PURE.
//
// The plans come from stage 1 as the first measurement built it (its records, read from disk), and the two moments
// from its stage 2 (stage2.mjs checkNight, called unchanged on this run's bars):
//   a plan becomes a TRADE when its levels are measurable, it qualified at the close (P = C) and it still qualified at
//   the first window (the raw close of the 5-minute bar ending 10:00 am Eastern on the next session), each by the card's
//   rule S < P < T and reward ≥ risk (cards.mjs planAt). A missing bar, a fetch that failed, a changed price basis or a
//   basis that could not be checked is counted apart and is NEVER a trade.
//
// FOUR GROUPS, never added together (prompt §2): the Trend Follower's watchlist; the Diversifier's on an all-cash
// start; the Diversifier's on the live books' nights (one plan per book and night); the field (every valid pullback on
// the night's candidate list, whatever the cards chose). The same night and stock in two groups is ONE entry, followed
// once, and counted in each group it belongs to.

export const GROUPS = Object.freeze([
  Object.freeze({ id: 'trend', label: 'Trend Follower', card: true }),
  Object.freeze({ id: 'cash', label: 'Diversifier, all-cash start', card: true }),
  Object.freeze({ id: 'books', label: 'Diversifier, real book-nights', card: true }),
  Object.freeze({ id: 'field', label: 'The field', card: false }),
]);

/** The first-window classes that are not a price at all: counted apart, never a trade (prompt §2). */
export const NO_ENTRY_PRICE = Object.freeze(['no_price', 'fetch_failed', 'not_fetched', 'basis_changed', 'basis_unknown', 'no_next_session']);

export const keyOf = (night, symbol) => `${night}|${symbol}`;

/** Every plan of every group, from stage 1's records: { group, book, night, symbol, key }. */
export function plansOf(records) {
  const out = [];
  for (const r of records) {
    for (const symbol of r.trend.watchlist) out.push({ group: 'trend', book: null, night: r.night, symbol, key: keyOf(r.night, symbol) });
    for (const symbol of r.cash.watchlist) out.push({ group: 'cash', book: null, night: r.night, symbol, key: keyOf(r.night, symbol) });
    for (const b of r.popA) for (const symbol of b.watchlist) out.push({ group: 'books', book: b.label, night: r.night, symbol, key: keyOf(r.night, symbol) });
    for (const symbol of r.valid) out.push({ group: 'field', book: null, night: r.night, symbol, key: keyOf(r.night, symbol) });
  }
  return out;
}

/**
 * What a plan's two moments say (stage 2's check of one name):
 *   trade                 qualified at the close and at the first window
 *   not_measurable        levels unavailable or the prior high already reached (why: the status)
 *   close_not_qualified   measurable, not at least 1 to 1 at the close (why: the class)
 *   no_entry_price        close-qualified, no usable first-window price (why: the class) — never a trade
 *   window_not_qualified  close-qualified, priced at the first window, no longer qualifies (why: the class)
 */
export function entryClassOf(check) {
  if (!check || check.levels !== 'measurable') return { kind: 'not_measurable', why: check?.levels ?? 'no_check' };
  if (check.close?.cls !== 'qualifies') return { kind: 'close_not_qualified', why: check.close?.cls ?? null };
  const fw = check.firstWindow?.cls ?? 'no_price';
  if (fw === 'qualifies') return { kind: 'trade', why: null };
  if (NO_ENTRY_PRICE.includes(fw)) return { kind: 'no_entry_price', why: fw };
  return { kind: 'window_not_qualified', why: fw };
}

/** The symbols whose 5-minute bars the trades need: every close-qualified measurable plan's stock (prompt rule 4). */
export function closeQualifiedSymbols(records, checksOf) {
  const out = [];
  for (const r of records) {
    for (const symbol of r.valid) {
      const c = checksOf(r, symbol);
      if (c?.levels === 'measurable' && c.close?.cls === 'qualifies') out.push(symbol);
    }
  }
  return [...new Set(out)].sort();
}

/**
 * One trade per stock (prompt §5, last row): walking a group's trades by entry session (then symbol), a stock already
 * held by that group (per book, for the book-nights) is not entered again until it is sold. A trade holds its stock
 * from its entry session THROUGH the session its sale fills: the stop's sale session, or the deadline's settlement sale
 * (the liquidation session, E17). A plan whose entry falls on that sale's own window is skipped too: the stock is
 * being sold at that moment, not yet sold. A still-running trade holds its stock past L, unless it had closed below S
 * by L: then through the stop's sale window. A not-graded trade holds it through its liquidation session (the latest
 * it could be held), unless its stop was seen.
 * @param {Array<{ plan, trade }>} items
 */
export function onePerStock(items) {
  const sorted = [...items].sort((a, b) => (a.trade.entrySession < b.trade.entrySession ? -1 : a.trade.entrySession > b.trade.entrySession ? 1 : (a.plan.symbol < b.plan.symbol ? -1 : a.plan.symbol > b.plan.symbol ? 1 : 0)));
  const heldUntil = {};
  const kept = [];
  for (const it of sorted) {
    const k = `${it.plan.book ?? ''}|${it.plan.symbol}`;
    const until = heldUntil[k];
    if (until !== undefined && it.trade.entrySession <= until) continue;
    kept.push(it);
    heldUntil[k] = heldThrough(it.trade);
  }
  return kept;
}

/** The last session a trade holds its stock (see onePerStock). '9999-12-31' for "past L". */
export function heldThrough(trade) {
  if (trade.status === 'finished') return trade.exit.kind === 'stop' ? trade.exit.session : (trade.exit.settlementSale.session ?? '9999-12-31');
  // A still-running trade holds its stock past L, unless it had closed below S by L: the card sold it at the stop's
  // sale window then, and the stock is free after that session (review R-1).
  if (trade.status === 'running') return trade.stoppedByL?.saleSession ?? '9999-12-31';
  if (trade.stop?.saleSession) return trade.stop.saleSession;
  return trade.liquidationSession ?? '9999-12-31';
}
