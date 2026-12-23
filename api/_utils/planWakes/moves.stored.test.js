// api/_utils/planWakes/moves.stored.test.js
//
// THE PRICE-MOVE WAKE'S DECISION ON FACTS THE NIGHTLY PRICES REALLY MAKE (the founder's go of 23 Dec 2026, decision A:
// "prove the decision on a fact made by the nightly prices' own function"). moves.js imports nothing of the nightly
// prices and knows the stored document by its schema version; this file is the proof that what it knows is true. Bars
// are written here, the nightly prices' own functions (dailyBars/facts.js historyOf, symbolFactsOf, factsDocOf) make the
// document, the wake's field mask is applied the way the database applies it, and moves.js answers.
//
// A TEST FILE ONLY: it is on the nightly prices' import list (dailyBarsImportGuard.test.js) as such. No product file of
// the wake imports that library, and the wake census holds that.

import { describe, it, expect } from 'vitest';
import { historyOf, symbolFactsOf, factsDocOf, sessionsBack } from '../dailyBars/facts.js';
import { COLLECTIONS, SCHEMA_VERSION, UNUSUAL_LINE_RANK } from '../dailyBars/constants.js';
import { factsIdOf } from '../dailyBars/store.js';
import { MOVE_FACTS_COLLECTION, MOVE_FACTS_VERSIONS, MOVE_FACT_FIELDS_READ, MOVE_MARKET_SYMBOL, moveFactsIdOf, moveAnswerOf, marketMoveOf } from './moves.js';
import { masked } from './__fixtures__/wakeDb.js';
import { stockDoc, marketDoc, missingDoc } from './__fixtures__/moveFacts.js';

const NIGHT = '2026-12-18';
/** 130 sessions ending on the night, the oldest first: eight more than the fact's window. */
const DAYS = sessionsBack(NIGHT, 130).reverse();
const cents = (n) => Math.round(n * 100) / 100;
/** Small moves, none the same size as another's neighbour: the 120 before the night stay under 1.2%. */
const SMALL = [0.004, -0.003, 0.007, -0.006, 0.002, -0.009, 0.011, -0.001, 0.005, -0.008];

/** Raw closes in cents for DAYS: from `start`, each day by the small cycle, and the last day by `last`. */
function closesTo(last, { start = 47.7 } = {}) {
  const out = [start];
  for (let i = 1; i < DAYS.length - 1; i += 1) out.push(cents(out[i - 1] * (1 + SMALL[i % SMALL.length])));
  out.push(cents(out.at(-1) * (1 + last)));
  return out;
}
const barsOf = (closes, days = DAYS) => days.map((date, i) => ({
  date, open: closes[i], high: cents(closes[i] * 1.01), low: cents(closes[i] * 0.99), close: closes[i], volume: 1_000_000, adjustedClose: closes[i], fetchedAt: 'f',
}));
/** Every night's split answer: the vendor's file was held and names no split. */
const answered = (extra = {}) => new Map(DAYS.map((d) => [d, { splits: { held: true, splits: [], rejected: [], ...(extra[d] ?? {}) } }]));

const FUND_CLOSES = closesTo(0.003, { start: 220.4 });
const MARKET_CLOSES = closesTo(0.0025, { start: 602.2 });

/** The stored documents for the night as the nightly prices make them: the stock's and the market fund's. */
function made({ symbol = 'AAPL', closes, bars = null, splits = [], nights = answered() }) {
  const history = historyOf({ symbol, bars: bars ?? barsOf(closes), splits });
  // the stock's sector fund is the list's: asked of the facts, then given its own bars
  const fund = symbolFactsOf({ symbol, session: NIGHT, history, nights }).facts.sectorFund.fund ?? null;
  const fundHistory = fund ? historyOf({ symbol: fund, bars: barsOf(FUND_CLOSES) }) : null;
  const doc = factsDocOf({ session: NIGHT, result: symbolFactsOf({ symbol, session: NIGHT, history, nights, fundHistory }), computedAt: '2026-12-19T10:20:00.000Z', reconstruction: false });
  const marketHistory = historyOf({ symbol: MOVE_MARKET_SYMBOL, bars: barsOf(MARKET_CLOSES) });
  const market = factsDocOf({ session: NIGHT, result: symbolFactsOf({ symbol: MOVE_MARKET_SYMBOL, session: NIGHT, history: marketHistory, nights }), computedAt: '2026-12-19T10:20:00.000Z', reconstruction: false });
  return { symbol, fund, whole: doc, doc: masked(doc, MOVE_FACT_FIELDS_READ), market: masked(market, MOVE_FACT_FIELDS_READ) };
}
const answerOf = (m) => moveAnswerOf({ night: NIGHT, symbol: m.symbol, doc: m.doc, market: m.market });

describe('the names the wake keeps of its own are the nightly prices\' names', () => {
  it('the collection, a document\'s id, and the schema version the wake knows', () => {
    expect(MOVE_FACTS_COLLECTION).toBe(COLLECTIONS.facts);
    expect(moveFactsIdOf(NIGHT, 'GEF-B')).toBe(factsIdOf(NIGHT, 'GEF-B'));
    // THE ROW A NEW SCHEMA VERSION REDDENS: until moves.js is taught the new shape, every move is "not known"
    expect(MOVE_FACTS_VERSIONS).toContain(SCHEMA_VERSION);
    expect(made({ closes: closesTo(0.08) }).whole.schemaVersion).toBe(SCHEMA_VERSION);
  });
  it('the mask keeps what the wake reads and drops the rest: the 120 earlier moves and the six other facts are never read', () => {
    const m = made({ closes: closesTo(0.08) });
    expect(m.whole.facts.unusualMove.priorMoves).toHaveLength(120);
    expect(Object.keys(m.whole.facts).length).toBeGreaterThan(6);
    expect(Object.keys(m.doc).sort()).toEqual(['computedAt', 'facts', 'reconstruction', 'schemaVersion', 'session', 'symbol']);
    expect(Object.keys(m.doc.facts).sort()).toEqual(['move', 'sectorFund', 'unusualMove']);
    expect(m.doc.facts.unusualMove.priorMoves).toBeUndefined();
    // and the answer is the same from the whole document
    expect(moveAnswerOf({ night: NIGHT, symbol: m.symbol, doc: m.whole, market: m.market })).toEqual(answerOf(m));
  });
  it('the hand-written fixtures are in the stored shape: the same fields, level by level', () => {
    const paths = (v, at = '') => (v !== null && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).flatMap(([k, x]) => paths(x, `${at}.${k}`)) : [at]).sort();
    const up = made({ closes: closesTo(0.08) });
    expect(paths(stockDoc())).toEqual(paths(up.doc));
    expect(paths(marketDoc())).toEqual(paths(up.market));
    const gone = made({ closes: closesTo(0.08), bars: barsOf(closesTo(0.08)).slice(0, -1) });
    expect(paths(missingDoc('no_bar_tonight')).filter((p) => !/window|fund/.test(p))).toEqual(paths(gone.doc).filter((p) => !/window|fund/.test(p)));
  });
});

describe('a hard night wakes, up or down, on the stored fact; a quiet one does not', () => {
  it.each([['up', 0.08], ['down', -0.08]])('%s: the wake, and the move of record is the bars\' own', (_name, last) => {
    const closes = closesTo(last);
    const m = made({ closes });
    const [prior, close] = closes.slice(-2);
    expect(m.whole.facts.unusualMove).toMatchObject({ ok: true, beyond: true, smaller: 120, of: 120, lineRank: UNUSUAL_LINE_RANK });
    const got = answerOf(m);
    expect(got).toMatchObject({ known: true, beyond: true, tonight: close / prior - 1 });
    expect(Math.sign(got.tonight)).toBe(Math.sign(last));
    expect(got.move.closes).toEqual({ from: DAYS.at(-2), to: NIGHT });
    expect(got.move.stock).toEqual({ symbol: 'AAPL', move: close / prior - 1, close, priorClose: prior });
    expect(got.move.sectorFund).toEqual({ known: true, symbol: m.fund, move: FUND_CLOSES.at(-1) / FUND_CLOSES.at(-2) - 1, close: FUND_CLOSES.at(-1), priorClose: FUND_CLOSES.at(-2) });
    expect(got.move.market).toEqual({ known: true, symbol: 'SPY', move: MARKET_CLOSES.at(-1) / MARKET_CLOSES.at(-2) - 1, close: MARKET_CLOSES.at(-1), priorClose: MARKET_CLOSES.at(-2) });
    // the line is the third largest of the 120 moves before the night, as the fact stores it
    const sizes = closes.slice(-122, -1).map((c, i, a) => (i === 0 ? null : Math.abs(c / a[i - 1] - 1))).filter((x) => x !== null).sort((a, b) => b - a);
    expect(sizes).toHaveLength(120);
    expect(got.move.measure).toEqual({
      name: 'unusualMove', beyond: true, tonight: close / prior - 1, size: Math.abs(close / prior - 1), smaller: 120, of: 120, line: sizes[2], lineRank: 3,
      window: { from: DAYS.at(-122), to: NIGHT, sessions: 122 },
    });
    expect(got.move.source.stock).toEqual({ id: `${NIGHT}_AAPL`, stored: true, schemaVersion: SCHEMA_VERSION, computedAt: '2026-12-19T10:20:00.000Z', reconstruction: false });
    expect(m.fund).toMatch(/^XL/);
  });
  it('quiet: a move inside the line', () => {
    const m = made({ closes: closesTo(0.004) });
    expect(m.whole.facts.unusualMove).toMatchObject({ ok: true, beyond: false });
    expect(answerOf(m)).toEqual({ known: true, beyond: false, tonight: m.whole.facts.unusualMove.tonight });
  });
  it('a tie with the line is quiet, as stored: the wake compares nothing itself', () => {
    // the 120 before the night hold +12%, -11%, +10% and +10%: the third largest is 10%, and the night is +10% again
    const flat = DAYS.slice(0, -7).map((_, i) => (i % 2 ? 100.4 : 100));
    const closes = [...flat.slice(0, -1), 100, 112, 99.68, 100, 110, 121, 121.5, 133.65];
    expect(closes).toHaveLength(DAYS.length);
    const m = made({ closes });
    expect(m.whole.facts.unusualMove).toMatchObject({ ok: true, beyond: false, smaller: 116, of: 120 });
    expect(m.whole.facts.unusualMove.size).toBeCloseTo(0.1, 12);
    expect(m.whole.facts.unusualMove.line).toBeCloseTo(0.1, 12);
    expect(answerOf(m)).toMatchObject({ known: true, beyond: false });
  });
  it('the market\'s move is its fund\'s own stored document', () => {
    const m = made({ closes: closesTo(0.08) });
    expect(m.market.symbol).toBe('SPY');
    expect(marketMoveOf({ night: NIGHT, doc: m.market })).toEqual({ ok: true, move: MARKET_CLOSES.at(-1) / MARKET_CLOSES.at(-2) - 1, close: MARKET_CLOSES.at(-1), priorClose: MARKET_CLOSES.at(-2), from: DAYS.at(-2) });
  });
});

describe('not known is no wake: each of the stored fact\'s own reasons, made for real on a hard night', () => {
  const hard = closesTo(0.08);
  const middle = DAYS.at(-60);
  it.each([
    ['no_bar_tonight', () => made({ closes: hard, bars: barsOf(hard).slice(0, -1) })],
    ['too_few_sessions', () => made({ closes: hard, bars: barsOf(hard).slice(-100) })],
    ['gap_in_window', () => made({ closes: hard, bars: barsOf(hard).filter((b) => b.date !== middle) })],
    ['split_in_window', () => made({ closes: hard, nights: answered({ [middle]: { splits: [{ symbol: 'AAPL', date: middle }] } }) })],
    ['splits_unknown', () => made({ closes: hard, nights: null })],
  ])('%s', (reason, make) => {
    const m = make();
    expect(m.whole.facts.unusualMove).toMatchObject({ ok: false, reason });
    expect(answerOf(m)).toEqual({ known: false, reason, beyond: null, tonight: null });
  });
  it('split_restated: the fact answers across a stored split by restating; the wake says not known, and the move withheld is counted', () => {
    // a 2-for-1 split sixty sessions back: the raw closes halve from that day
    const at = DAYS.indexOf(middle);
    const raw = hard.map((c, i) => (i >= at ? cents(c / 2) : c));
    const m = made({ closes: raw, splits: [{ date: middle, ratio: 2, split: '2/1', source: 'vendor_file' }] });
    expect(m.whole.facts.unusualMove).toMatchObject({ ok: true, beyond: true });
    expect(m.whole.facts.unusualMove.restated).toEqual([{ date: middle, ratio: 2, split: '2/1', source: 'vendor_file' }]);
    expect(answerOf(m)).toEqual({ known: false, reason: 'split_restated', beyond: true, tonight: m.whole.facts.unusualMove.tonight });
  });
  it('not_trusted: a stock of the list, its window over the list\'s span; the same bars under another name wake', () => {
    const listed = made({ symbol: 'ENHA', closes: hard });
    expect(listed.whole.facts.unusualMove).toMatchObject({ ok: true, beyond: true, restated: [] });
    expect(answerOf(listed)).toEqual({ known: false, reason: 'not_trusted', beyond: true, tonight: listed.whole.facts.unusualMove.tonight });
    expect(answerOf(made({ symbol: 'AAPL', closes: hard }))).toMatchObject({ known: true, beyond: true });
  });
  it('a document of a schema version the wake does not know is refused, whatever it holds', () => {
    const m = made({ closes: hard });
    expect(moveAnswerOf({ night: NIGHT, symbol: 'AAPL', doc: { ...m.doc, schemaVersion: SCHEMA_VERSION + 1 }, market: m.market })).toEqual({ known: false, reason: 'fact_version_unknown', beyond: null, tonight: null });
  });
});
