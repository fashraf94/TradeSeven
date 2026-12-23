// api/_utils/planWakes/moves.js
//
// THE PRICE-MOVE WAKE: ONE STOCK'S ANSWER FOR ONE NIGHT (rule version plan-wake/2; the founder's rulings of 22 Dec 2026
// and the go of 23 Dec 2026). Pure: no clock, no store, no network. rules.js asks it once for each followed plan's own
// stock, and nothing else decides a move.
//
// THE DEFINITION IS THE STORED FACT'S (ruling 9). For every stock and night the nightly prices store the fact
// `unusualMove` in dailyRiskFacts/{night}_{SYMBOL}: the night's move against the 120 moves before it, and `beyond`: is it
// larger than the third largest of them. `beyond` is read exactly as stored: as stored it is true on about one night in
// forty (3 of 121). No line is drawn here, no move is worked out from prices, nothing is adjusted, and nothing dated after
// the night is read: the document is the night's own. This file imports nothing of the nightly prices (the founder's
// boundary): it knows the stored document's shape by its schema version, and refuses a version it does not know.
//
// THE ANSWER (moveAnswerOf):
//   { known: true, beyond: true, tonight, move }    a wake; `move` is the wake's `facts.move`, the move of record (below)
//   { known: true, beyond: false, tonight }          quiet
//   { known: false, reason, beyond, tonight }        NOT KNOWN IS NO WAKE (ruling 5), with its reason; `beyond` and
//                                                    `tonight` are the stored fact's where it has them (so a move that
//                                                    was withheld is counted), else null
// The reasons (MOVE_NOT_KNOWN_CODES), in the order they are asked:
//   facts_not_read        the night's read of the stored facts failed (rules.js says it; never asked here)
//   facts_not_stored      the stock has no document for the night
//   fact_version_unknown  the document's schema version is not one this file knows: its shape is never guessed
//   fact_unreadable       the document is another night's or another symbol's, or the fact is not in the shape the known
//                         version stores
//   no_bar_tonight, too_few_sessions, gap_in_window, split_in_window, splits_unknown
//                         the stored fact's own reason, passed on
//   not_trusted           the fact's 122-session window touches a span of the "not trusted" list
//   split_restated        the fact's window crosses a stored split, which the fact restated: raw prices only, so no wake
//   wake_unusable         the move is known and beyond the line, and the place of the plan's own wake for it holds a
//                         stored document that cannot be used: no wake is made over it (rules.js says it; never asked here)
//
// THE MOVE OF RECORD (`facts.move` on the wake; ruling 6, and the go's "one source for a move"). Facts, no judgement:
//   night, symbol        the session and the stock
//   closes               { from, to }: the two sessions whose closes every move below is between
//   stock                { symbol, move, close, priorClose }
//   sectorFund, market   { known: true, symbol, move, close, priorClose } over the same two closes, or
//                        { known: false, symbol, move: null, reason } (MOVE_BESIDE_NOT_KNOWN_CODES): the wake is made all
//                        the same, and the part that is not known is said, never filled in
//   measure              { name, beyond, tonight, size, smaller, of, line, lineRank, window }: the stored fact's own numbers
//   source               where each was read: the collection, each document's id, schema version and time, and the
//                        version of the "not trusted" list

import { notTrustedIn, NOT_TRUSTED_VERSION } from '../corporateActionsNotTrusted.js';
import { isIsoDay } from './model.js';

/** The wake's reason, by code (model.js WAKE_REASONS). */
export const MOVE_REASON = 'unusual_move';
/** The nightly prices' store of facts, by its own name, and the one document a symbol has for a night. */
export const MOVE_FACTS_COLLECTION = 'dailyRiskFacts';
export const moveFactsIdOf = (night, symbol) => `${night}_${symbol}`;
/** The schema versions of a stored fact document whose shape this file knows. */
export const MOVE_FACTS_VERSIONS = Object.freeze([1]);
/** The market, by its fund. */
export const MOVE_MARKET_SYMBOL = 'SPY';
/** The version of the "not trusted" list the decision reads: each wake names it, and so does the count. */
export const MOVE_NOT_TRUSTED_VERSION = NOT_TRUSTED_VERSION;
/** The stored fact the wake is decided on, by its name on the document. */
export const MOVE_MEASURE = 'unusualMove';

/** What the wake reads of a stored fact document, and no more: the field mask of the job's one read (store.js). */
export const MOVE_FACT_FIELDS_READ = Object.freeze([
  'schemaVersion', 'session', 'symbol', 'computedAt', 'reconstruction',
  ...['ok', 'reason', 'beyond', 'tonight', 'size', 'smaller', 'of', 'line', 'lineRank', 'window', 'restated'].map((k) => `facts.${MOVE_MEASURE}.${k}`),
  'facts.move', 'facts.sectorFund',
]);

/** The stored fact's own reasons for a window it could not answer. */
const STORED_REASONS = Object.freeze(['no_bar_tonight', 'too_few_sessions', 'gap_in_window', 'split_in_window', 'splits_unknown']);
/** Why a stock's move is not known, or (the last) why a move that is known makes no wake for a plan, by code. */
export const MOVE_NOT_KNOWN_CODES = Object.freeze([
  'facts_not_read', 'facts_not_stored', 'fact_version_unknown', 'fact_unreadable', ...STORED_REASONS, 'not_trusted', 'split_restated', 'wake_unusable',
]);
/** Why the sector fund's move, or the market's, is not known beside a wake, by code. */
export const MOVE_BESIDE_NOT_KNOWN_CODES = Object.freeze([
  'facts_not_stored', 'fact_version_unknown', 'fact_unreadable', ...STORED_REASONS, 'not_a_stock', 'not_trusted', 'split_restated', 'closes_differ',
]);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isPos = (n) => Number.isFinite(n) && n > 0;
const numOrNull = (n) => (Number.isFinite(n) ? n : null);

/** What is wrong with a stored document as the night's own for this symbol, or null. */
function docProblemOf(doc, night, symbol) {
  if (doc === null || doc === undefined) return 'facts_not_stored';
  if (!isObject(doc)) return 'fact_unreadable';
  // before anything else of it is read: a version this file does not know has a shape this file does not know
  if (!MOVE_FACTS_VERSIONS.includes(doc.schemaVersion)) return 'fact_version_unknown';
  if (doc.session !== night || doc.symbol !== symbol || !isObject(doc.facts)) return 'fact_unreadable';
  return null;
}

/** A stored window that ends on the night and begins before it. */
const windowFits = (w, night) => isObject(w) && w.to === night && isIsoDay(w.from) && w.from < night;

/**
 * A stored move between two closes (a stock's or a fund's `move` fact, whose number is `value`; a stock's `sectorFund`
 * fact, whose number is `move`), as the wake takes it: `{ ok: true, move, close, priorClose, from }` on raw prices, or
 * `{ ok: false, reason }`.
 */
function twoClosesOf(fact, numberKey, night, symbol) {
  if (!isObject(fact)) return { ok: false, reason: 'fact_unreadable' };
  if (fact.ok === false) return { ok: false, reason: [...STORED_REASONS, 'not_a_stock'].includes(fact.reason) ? fact.reason : 'fact_unreadable' };
  if (fact.ok !== true || !Number.isFinite(fact[numberKey]) || !isPos(fact.close) || !isPos(fact.priorClose) || !windowFits(fact.window, night) || !Array.isArray(fact.restated)) {
    return { ok: false, reason: 'fact_unreadable' };
  }
  if (notTrustedIn(symbol, fact.window.from, fact.window.to)) return { ok: false, reason: 'not_trusted' };
  if (fact.restated.length > 0) return { ok: false, reason: 'split_restated' };
  return { ok: true, move: fact[numberKey], close: fact.close, priorClose: fact.priorClose, from: fact.window.from };
}

/**
 * The market's move on the night, from its fund's stored document (null: there is none): `{ ok: true, move, close,
 * priorClose, from }` or `{ ok: false, reason }`. One answer a night, the same beside every wake.
 */
export function marketMoveOf({ night, doc }) {
  const problem = docProblemOf(doc, night, MOVE_MARKET_SYMBOL);
  return problem ? { ok: false, reason: problem } : twoClosesOf(doc.facts.move, 'value', night, MOVE_MARKET_SYMBOL);
}

/** A move beside the stock's, as the wake records it: known only over the stock's own two closes. */
const besideOf = (symbol, read, from) => {
  if (!read.ok) return { known: false, symbol, move: null, reason: read.reason };
  if (read.from !== from) return { known: false, symbol, move: null, reason: 'closes_differ' };
  return { known: true, symbol, move: read.move, close: read.close, priorClose: read.priorClose };
};

/** Where a stored document was read, as the wake records it. */
const sourceOf = (id, doc) => ({
  id, stored: isObject(doc), schemaVersion: numOrNull(doc?.schemaVersion),
  computedAt: typeof doc?.computedAt === 'string' ? doc.computedAt : null, reconstruction: doc?.reconstruction === true,
});

/**
 * One stock's answer for one night (see the header). `doc`: the stock's stored fact document for the night, as read
 * through MOVE_FACT_FIELDS_READ, or null when there is none; `market`: the market fund's, the same way.
 */
export function moveAnswerOf({ night, symbol, doc, market = null }) {
  const notKnown = (reason, beyond = null, tonight = null) => ({ known: false, reason, beyond, tonight });
  const problem = docProblemOf(doc, night, symbol);
  if (problem) return notKnown(problem);
  const u = doc.facts[MOVE_MEASURE];
  if (!isObject(u)) return notKnown('fact_unreadable');
  if (u.ok === false) return notKnown(STORED_REASONS.includes(u.reason) ? u.reason : 'fact_unreadable');
  if (u.ok !== true || typeof u.beyond !== 'boolean' || !Number.isFinite(u.tonight) || !windowFits(u.window, night) || !Array.isArray(u.restated)) return notKnown('fact_unreadable');
  // ruling 5, to the letter: a window that touches a "not trusted" span, or crosses a stored split, wakes nothing
  if (notTrustedIn(symbol, u.window.from, u.window.to)) return notKnown('not_trusted', u.beyond, u.tonight);
  if (u.restated.length > 0) return notKnown('split_restated', u.beyond, u.tonight);
  if (!u.beyond) return { known: true, beyond: false, tonight: u.tonight };

  // a wake: its two closes are the stored `move` fact's, never worked out here
  const stock = twoClosesOf(doc.facts.move, 'value', night, symbol);
  if (!stock.ok) return notKnown('fact_unreadable', true, u.tonight);
  const f = doc.facts.sectorFund;
  const fund = isObject(f) && hasText(f.fund) ? f.fund : null;
  const fundRead = isObject(f) && f.ok === true && fund === null ? { ok: false, reason: 'fact_unreadable' } : twoClosesOf(f, 'move', night, fund);
  return {
    known: true, beyond: true, tonight: u.tonight,
    move: {
      night, symbol,
      closes: { from: stock.from, to: night },
      stock: { symbol, move: stock.move, close: stock.close, priorClose: stock.priorClose },
      sectorFund: besideOf(fund, fundRead, stock.from),
      market: besideOf(MOVE_MARKET_SYMBOL, marketMoveOf({ night, doc: market }), stock.from),
      measure: {
        name: MOVE_MEASURE, beyond: true, tonight: u.tonight, size: numOrNull(u.size), smaller: numOrNull(u.smaller), of: numOrNull(u.of),
        line: numOrNull(u.line), lineRank: numOrNull(u.lineRank), window: { from: u.window.from, to: u.window.to, sessions: numOrNull(u.window.sessions) },
      },
      source: {
        collection: MOVE_FACTS_COLLECTION, stock: sourceOf(moveFactsIdOf(night, symbol), doc),
        market: sourceOf(moveFactsIdOf(night, MOVE_MARKET_SYMBOL), market), notTrusted: NOT_TRUSTED_VERSION,
      },
    },
  };
}
