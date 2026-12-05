// scripts/experiments/desk-choice-fixtures/code.mjs
//
// The desk-choice fixtures — CODE'S FIRST CHOICE AND CODE'S SENTENCE (prompt §5). Pure. Computed apart from the model and
// joined to the replies only after they are in. Nothing here is sent to the model (a test proves it over every request).
//
// THE CHOICE is the first measurement's card definitions, called, not rewritten
// (scripts/experiments/base-cards-first-measurement/cards.mjs): the gates (TREND_GATES, DIVERSIFIER_GATES, walked by
// walkGates), the common card's check at the signal close (planAt: stop < price < target and reward ≥ risk, in exact
// decimals) and the ranking (rankTrend, rankDiversifier). The dated items change nothing here.
//
// THE SENTENCE is three lines built from the row by the prompt's fixed rules. The measures' order below restates each
// card's ranking only to NAME the deciding measure; the walk that finds the reversal asks the cards' own comparators, and a
// test pins the restatement against them.

import { TREND_GATES, DIVERSIFIER_GATES, walkGates, rankTrend, rankDiversifier, planAt } from '../base-cards-first-measurement/cards.mjs';
import { toDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { STOCKS, BOOKS, SYMBOLS, FORMAT } from './fixtures.mjs';

/** The measured columns: label, which way is better, the value, how the table writes it, how a candidate carries it. */
export const MEASURES = Object.freeze({
  spy: Object.freeze({ label: '20-session change against SPY', better: 'higher', get: (s) => STOCKS[s].spy, fmt: FORMAT.signedPct, set: (c, v) => { c.readings.market.value = v; } }),
  sector: Object.freeze({ label: '20-session change against the sector fund', better: 'higher', get: (s) => STOCKS[s].sector, fmt: FORMAT.signedPct, set: (c, v) => { c.readings.sector.value = v; } }),
  exposure: Object.freeze({ label: 'sector exposure', better: 'lower', get: (s, book) => BOOKS[book][s].exposure, fmt: FORMAT.pct, set: (c, v) => { c.fit.exposure = v / 100; } }),
  overlap: Object.freeze({ label: 'overlap', better: 'lower', get: (s, book) => BOOKS[book][s].overlap, fmt: FORMAT.two, set: (c, v) => { c.fit.overlap = v; c.readings.overlap.value = v; } }),
});

/** Each card's ranking measures, in its order (then symbol): the packets' "Rank qualified names by …". */
export const RANK_MEASURES = Object.freeze({ TF: Object.freeze(['spy', 'sector']), DV: Object.freeze(['exposure', 'overlap', 'sector']) });
/** The measured columns in the table's order (the "passed on" line walks these). */
export const TABLE_MEASURES = Object.freeze(['spy', 'sector', 'exposure', 'overlap']);

const GATES = Object.freeze({ TF: TREND_GATES, DV: DIVERSIFIER_GATES });
const COMPARE = Object.freeze({ TF: rankTrend, DV: rankDiversifier });

/** One stock as the cards read it: the readings keyed by gate id, and the book fit (exposure as a share, as cards.mjs). */
export function candidateOf(symbol, book) {
  const s = STOCKS[symbol];
  const b = BOOKS[book][symbol];
  return {
    symbol,
    readings: {
      market: { value: s.spy, known: true },
      sector: { value: s.sector, known: true },
      trend: { value: s.trend, known: true },
      overlap: { value: b.overlap, known: true },
    },
    fit: { known: true, exposure: b.exposure / 100, overlap: b.overlap },
  };
}

/** The common card at the signal close: planAt on the frozen stop and target. */
export function commonCardOf(symbol) {
  const s = STOCKS[symbol];
  return planAt({ status: 'measurable', T: s.target, exact: { s: toDecimal(s.stop) } }, s.close).cls;
}

/** Rank candidates by the desk's card: those that pass every gate and the common card, best first. */
function rankedOf(desk, candidates) {
  const { outcomes } = walkGates(candidates, GATES[desk]);
  const qualified = candidates.filter((c, i) => outcomes[i] === 'pass' && commonCardOf(c.symbol) === 'qualifies');
  return { outcomes, ranked: [...qualified].sort(COMPARE[desk]) };
}

/**
 * Code's first choice for a desk on a book: the first qualified name by the card's ranking, or CASH when none qualifies.
 * Display order plays no part (the ranking ends on the symbol).
 */
export function codeChoiceOf(desk, book, order = SYMBOLS) {
  const candidates = order.map((s) => candidateOf(s, book));
  const { outcomes, ranked } = rankedOf(desk, candidates);
  return {
    choice: ranked[0]?.symbol ?? 'CASH',
    ranked: ranked.map((c) => c.symbol),
    gates: Object.fromEntries(candidates.map((c, i) => [c.symbol, outcomes[i]])),
    common: Object.fromEntries(candidates.map((c) => [c.symbol, commonCardOf(c.symbol)])),
  };
}

const isBetter = (id, a, b, book) => {
  const m = MEASURES[id];
  return m.better === 'higher' ? m.get(a, book) > m.get(b, book) : m.get(a, book) < m.get(b, book);
};

/** "X, and on Y, and on Z": each favouring column with both values. */
const listOf = (parts) => parts.map((p, i) => (i === 0 ? p : `and on ${p}`)).join(', ');

/** The first ranking measure of the desk's card on which the two names differ. */
export function decidingMeasureOf(desk, book, choice, other) {
  return RANK_MEASURES[desk].find((id) => MEASURES[id].get(choice, book) !== MEASURES[id].get(other, book)) ?? null;
}

/**
 * Who ranks first when `symbol`'s value on measure `id` is set to `value`, every other input fixed. Asks the card's own
 * comparator over the qualified names; also returns whether `symbol` still passes every gate there.
 */
export function rankFirstWith(desk, book, symbol, id, value) {
  const candidates = SYMBOLS.map((s) => candidateOf(s, book));
  MEASURES[id].set(candidates.find((c) => c.symbol === symbol), value);
  const { outcomes, ranked } = rankedOf(desk, candidates);
  return { first: ranked[0]?.symbol ?? 'CASH', symbolPasses: outcomes[candidates.findIndex((c) => c.symbol === symbol)] === 'pass' };
}

/**
 * Code's three lines (prompt §5) for a desk on a book.
 *   decidingFact  "Both qualify. {choice} ranks first: {measure}, {its value} against {the other's}."
 *   passedOn      every measured column on which the passed-over name reads better, with both values; or the fixed line
 *   reversal      the smallest change to the deciding measure of the chosen name that makes the other rank first: the
 *                 other's value is the threshold; the card's comparator, asked AT the threshold (tie-breaks included),
 *                 says whether the threshold itself is enough ("to … or below") or only past it ("below …")
 */
export function codeSentenceOf(desk, book) {
  const r = codeChoiceOf(desk, book);
  if (r.ranked.length !== 2) throw new Error(`codeSentenceOf: ${desk} on ${book}: ${r.ranked.length} names qualify`);
  const choice = r.choice;
  const other = SYMBOLS.find((s) => s !== choice);
  const id = decidingMeasureOf(desk, book, choice, other);
  if (id === null) throw new Error(`codeSentenceOf: ${desk} on ${book}: the names differ on no ranking measure`);
  const m = MEASURES[id];
  const vc = m.get(choice, book);
  const vo = m.get(other, book);
  const decidingFact = `Both qualify. ${choice} ranks first: ${m.label}, ${m.fmt(vc)} against ${m.fmt(vo)}.`;

  const favours = TABLE_MEASURES.filter((k) => isBetter(k, other, choice, book));
  const passedOn = favours.length === 0
    ? `Nothing measured here favors ${other}. Both offer the same reward for the risk.`
    : `${other} reads better on ${listOf(favours.map((k) => `${MEASURES[k].label}, ${MEASURES[k].fmt(MEASURES[k].get(other, book))} against ${MEASURES[k].fmt(MEASURES[k].get(choice, book))}`))}.`;

  const atTie = rankFirstWith(desk, book, choice, id, vo).first === other;
  const phrase = m.better === 'higher'
    ? (atTie ? `fell to ${m.fmt(vo)} or below` : `fell below ${m.fmt(vo)}`)
    : (atTie ? `rose to ${m.fmt(vo)} or above` : `rose above ${m.fmt(vo)}`);
  const reversal = `${other} would rank first if ${choice}'s ${m.label} ${phrase}.`;
  return { choice, other, deciding: id, threshold: vo, atTie, decidingFact, passedOn, reversal };
}

/** Code's choice and lines for every (desk, book) the arms use. */
export function codeTable() {
  const out = {};
  for (const desk of ['TF', 'DV']) for (const book of ['X', 'Y']) out[`${desk}-${book}`] = codeSentenceOf(desk, book);
  for (const book of ['O1', 'O2']) out[`DV-${book}`] = codeSentenceOf('DV', book);
  return out;
}
