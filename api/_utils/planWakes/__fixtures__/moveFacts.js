// api/_utils/planWakes/__fixtures__/moveFacts.js
//
// STORED FACT DOCUMENTS FOR THE PRICE-MOVE WAKE'S ROWS (rule version plan-wake/2). Each is a dailyRiskFacts document as
// the wake's field mask leaves it (moves.js MOVE_FACT_FIELDS_READ), written by hand in the nightly prices' stored shape.
// moves.stored.test.js holds this shape to a document made by the nightly prices' own functions, so a hand-made
// fixture cannot drift from what is really stored.
//
// A FIXTURE FOR EVERY "NOT KNOWN" REASON: notKnownCases() answers one case per code of MOVE_NOT_KNOWN_CODES that a stored
// document can give (`facts_not_read` is the read's own failure, and `wake_unusable` a wake's place that is taken: rules.js
// says both, with no stored fact to show for them).

import { sessionBefore } from '../model.js';

/** The night the rows use unless they name another, and stocks no span of the "not trusted" list names. */
export const MOVE_NIGHT = '2026-12-18';
export const MOVE_STOCK = 'MVA';
export const MOVE_FUND = 'XLK';
export const MARKET = 'SPY';

const twoCloses = (night) => ({ from: sessionBefore(night, 1), to: night, sessions: 2, required: 2 });
const longWindow = (night) => ({ from: sessionBefore(night, 121), to: night, sessions: 122, required: 122 });
/** The time the nightly prices stored a night's facts: the next morning (their first run is at 10:15 UTC). */
const computedAtOf = (night) => `${new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10)}T10:16:40.000Z`;

/** A stored two-close move: the close before, and the move from it. The move is the two closes' own, as the facts compute it. */
const closesOf = (priorClose, close) => ({ close, priorClose, value: close / priorClose - 1 });

/**
 * A stock's stored document for a night. `priorClose` and `close` are the night's two raw closes; `beyond` is the stored
 * answer (the fixture does not work it out: the wake never does either). `fund`: `{ symbol, priorClose, close }` or a
 * missing fact `{ ok: false, reason, fund? }`.
 */
export function stockDoc({
  night = MOVE_NIGHT, symbol = MOVE_STOCK, priorClose = 47.7, close = 51.99, beyond = true, smaller = 120, line = 0.0312,
  restated = [], fund = { symbol: MOVE_FUND, priorClose: 220.4, close: 221.06 },
} = {}) {
  const m = closesOf(priorClose, close);
  const f = fund.ok === false ? fund : closesOf(fund.priorClose, fund.close);
  return {
    schemaVersion: 1, session: night, symbol, computedAt: computedAtOf(night), reconstruction: false,
    facts: {
      unusualMove: { ok: true, tonight: m.value, size: Math.abs(m.value), smaller, of: 120, line, lineRank: 3, beyond, window: longWindow(night), restated },
      move: { ok: true, value: m.value, close, priorClose, window: twoCloses(night), restated: [] },
      sectorFund: fund.ok === false ? fund : { ok: true, fund: fund.symbol, close: f.close, priorClose: f.priorClose, move: f.value, window: fund.window ?? twoCloses(night), restated: fund.restated ?? [] },
    },
  };
}

/** A quiet night of the same stock: a move inside the line. */
export const quietDoc = (args = {}) => stockDoc({ priorClose: 47.7, close: 47.92, beyond: false, smaller: 61, ...args });
/** A hard night down. */
export const downDoc = (args = {}) => stockDoc({ priorClose: 47.7, close: 43.41, ...args });

/** The market fund's stored document for a night (a fund has no sector fund). */
export function marketDoc({ night = MOVE_NIGHT, priorClose = 602.2, close = 603.71, restated = [] } = {}) {
  const m = closesOf(priorClose, close);
  return {
    schemaVersion: 1, session: night, symbol: MARKET, computedAt: computedAtOf(night), reconstruction: false,
    facts: {
      unusualMove: { ok: true, tonight: m.value, size: Math.abs(m.value), smaller: 40, of: 120, line: 0.0198, lineRank: 3, beyond: false, window: longWindow(night), restated: [] },
      move: { ok: true, value: m.value, close, priorClose, window: twoCloses(night), restated },
      sectorFund: { ok: false, reason: 'not_a_stock' },
    },
  };
}

/** A document whose `unusualMove` fact is missing for the stored reason. */
export function missingDoc(reason, { night = MOVE_NIGHT, symbol = MOVE_STOCK } = {}) {
  const missing = { ok: false, reason, window: longWindow(night) };
  return {
    schemaVersion: 1, session: night, symbol, computedAt: computedAtOf(night), reconstruction: false,
    facts: { unusualMove: missing, move: { ok: false, reason }, sectorFund: { ok: false, reason: 'no_bar_tonight', fund: MOVE_FUND } },
  };
}

/** A stored split inside the fact's window, as the fact lists it. */
export const RESTATED = Object.freeze([Object.freeze({ date: '2026-10-05', ratio: 2, split: '2/1', source: 'vendor_file' })]);
/** A stock and a night whose 122-session window touches a span of the "not trusted" list (ENHA, 26 to 29 Oct 2026). */
export const NOT_TRUSTED_STOCK = 'ENHA';

/**
 * One case for each "not known" code a stored document can give: `{ symbol, doc, beyond }` (`beyond`: what the answer
 * carries of the stored fact; null where the fact holds none). Every one of them is a hard night as far as it says.
 */
export function notKnownCases(night = MOVE_NIGHT) {
  return {
    facts_not_stored: { symbol: MOVE_STOCK, doc: null, beyond: null },
    fact_version_unknown: { symbol: MOVE_STOCK, doc: { ...stockDoc({ night }), schemaVersion: 2 }, beyond: null },
    fact_unreadable: { symbol: MOVE_STOCK, doc: { ...stockDoc({ night }), session: sessionBefore(night, 1) }, beyond: null },
    no_bar_tonight: { symbol: MOVE_STOCK, doc: missingDoc('no_bar_tonight', { night }), beyond: null },
    too_few_sessions: { symbol: MOVE_STOCK, doc: missingDoc('too_few_sessions', { night }), beyond: null },
    gap_in_window: { symbol: MOVE_STOCK, doc: missingDoc('gap_in_window', { night }), beyond: null },
    split_in_window: { symbol: MOVE_STOCK, doc: missingDoc('split_in_window', { night }), beyond: null },
    splits_unknown: { symbol: MOVE_STOCK, doc: missingDoc('splits_unknown', { night }), beyond: null },
    not_trusted: { symbol: NOT_TRUSTED_STOCK, doc: stockDoc({ night, symbol: NOT_TRUSTED_STOCK }), beyond: true },
    split_restated: { symbol: MOVE_STOCK, doc: stockDoc({ night, restated: [...RESTATED] }), beyond: true },
  };
}

/** What the job's one read hands the rules: `{ read: true, facts: { SYMBOL: document | null }, market }`. */
export function movesRead(docs = [], { market = marketDoc(), missing = [] } = {}) {
  return { read: true, facts: Object.fromEntries([...docs.map((d) => [d.symbol, d]), ...missing.map((s) => [s, null])]), market };
}
