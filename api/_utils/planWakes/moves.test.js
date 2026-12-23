// api/_utils/planWakes/moves.test.js
//
// THE PRICE-MOVE WAKE'S PURE DECISION (rule version plan-wake/2): one stock's answer for one night, from its stored fact
// document. A fixture for every "not known" reason; both directions wake; the move of record, field by field; a shape
// the file does not know is refused, never guessed. The same decision on documents made by the nightly prices' own
// functions is moves.stored.test.js.

import { describe, it, expect } from 'vitest';
import {
  MOVE_REASON, MOVE_FACTS_COLLECTION, MOVE_FACTS_VERSIONS, MOVE_MARKET_SYMBOL, MOVE_MEASURE, MOVE_FACT_FIELDS_READ,
  MOVE_NOT_KNOWN_CODES, MOVE_BESIDE_NOT_KNOWN_CODES, moveFactsIdOf, moveAnswerOf, marketMoveOf,
} from './moves.js';
import { WAKE_REASONS, sessionBefore } from './model.js';
import {
  MOVE_NIGHT, MOVE_STOCK, MOVE_FUND, NOT_TRUSTED_STOCK, RESTATED, stockDoc, quietDoc, downDoc, marketDoc, missingDoc, notKnownCases,
} from './__fixtures__/moveFacts.js';

const PRIOR = sessionBefore(MOVE_NIGHT, 1);
const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(deepFreeze); } return v; };
const answer = (doc, { symbol = MOVE_STOCK, market = marketDoc(), night = MOVE_NIGHT } = {}) => moveAnswerOf({ night, symbol, doc: deepFreeze(doc), market: deepFreeze(market) });
/** Every value of a document Firestore would refuse: undefined, a number that is not finite, an array inside an array. */
const unstorable = (v, at = '') => {
  if (v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return [at];
  if (v === null || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, x]) => (Array.isArray(v) && Array.isArray(x) ? [`${at}[${k}]`] : unstorable(x, `${at}.${k}`)));
};

describe('the names', () => {
  it('the reason, the store, the market, the measure and the versions it knows', () => {
    expect(MOVE_REASON).toBe('unusual_move');
    expect(WAKE_REASONS).toContain(MOVE_REASON);
    expect(MOVE_FACTS_COLLECTION).toBe('dailyRiskFacts');
    expect(moveFactsIdOf('2026-12-18', 'GEF-B')).toBe('2026-12-18_GEF-B');
    expect(MOVE_MARKET_SYMBOL).toBe('SPY');
    expect(MOVE_MEASURE).toBe('unusualMove');
    expect(MOVE_FACTS_VERSIONS).toEqual([1]);
  });
  it('the field mask: the document\'s head, the fact but for its 120 earlier moves, the two closes and the sector fund', () => {
    expect(MOVE_FACT_FIELDS_READ).toEqual([
      'schemaVersion', 'session', 'symbol', 'computedAt', 'reconstruction',
      'facts.unusualMove.ok', 'facts.unusualMove.reason', 'facts.unusualMove.beyond', 'facts.unusualMove.tonight', 'facts.unusualMove.size',
      'facts.unusualMove.smaller', 'facts.unusualMove.of', 'facts.unusualMove.line', 'facts.unusualMove.lineRank', 'facts.unusualMove.window',
      'facts.unusualMove.restated', 'facts.move', 'facts.sectorFund',
    ]);
    expect(MOVE_FACT_FIELDS_READ.some((f) => /priorMoves/.test(f))).toBe(false);
  });
});

describe('not known is no wake, with its reason (ruling 5): a fixture for every reason', () => {
  const cases = notKnownCases();
  it('the fixtures are every code but the two the rules say, with no document to show for them: the read\'s own failure, and a wake\'s place that is taken', () => {
    expect([...Object.keys(cases), 'facts_not_read', 'wake_unusable'].sort()).toEqual([...MOVE_NOT_KNOWN_CODES].sort());
    expect(MOVE_NOT_KNOWN_CODES).toEqual([
      'facts_not_read', 'facts_not_stored', 'fact_version_unknown', 'fact_unreadable',
      'no_bar_tonight', 'too_few_sessions', 'gap_in_window', 'split_in_window', 'splits_unknown', 'not_trusted', 'split_restated', 'wake_unusable',
    ]);
  });
  it.each(Object.keys(cases))('%s', (reason) => {
    const { symbol, doc, beyond } = cases[reason];
    const got = answer(doc, { symbol });
    expect(got).toEqual({ known: false, reason, beyond, tonight: beyond === null ? null : doc.facts.unusualMove.tonight });
    expect(got.move).toBeUndefined();
  });
  it('the control: the same stock and night with a plain stored fact is a wake, so each fixture is silent for its own reason', () => {
    expect(answer(stockDoc())).toMatchObject({ known: true, beyond: true });
    // the "not trusted" stock is silent for the list alone: the same document under another symbol wakes
    expect(answer({ ...stockDoc({ symbol: NOT_TRUSTED_STOCK }), symbol: MOVE_STOCK })).toMatchObject({ known: true, beyond: true });
    expect(answer(stockDoc({ symbol: NOT_TRUSTED_STOCK }), { symbol: NOT_TRUSTED_STOCK })).toMatchObject({ known: false, reason: 'not_trusted' });
  });
  it('the order: a version it does not know is said before anything else of the document is read', () => {
    expect(answer({ schemaVersion: 2 })).toMatchObject({ reason: 'fact_version_unknown' });
    expect(answer({ schemaVersion: '1', session: MOVE_NIGHT, symbol: MOVE_STOCK })).toMatchObject({ reason: 'fact_version_unknown' });
    expect(answer({ session: MOVE_NIGHT, symbol: MOVE_STOCK, facts: stockDoc().facts })).toMatchObject({ reason: 'fact_version_unknown' });
    // the list is asked before the split: a window that holds both is "not trusted"
    expect(answer(stockDoc({ symbol: NOT_TRUSTED_STOCK, restated: [...RESTATED] }), { symbol: NOT_TRUSTED_STOCK })).toMatchObject({ reason: 'not_trusted' });
  });
  it('a quiet night inside a "not trusted" window or across a split is not known too: the stored `beyond` is carried, false', () => {
    expect(answer(quietDoc({ symbol: NOT_TRUSTED_STOCK }), { symbol: NOT_TRUSTED_STOCK })).toMatchObject({ known: false, reason: 'not_trusted', beyond: false });
    expect(answer(quietDoc({ restated: [...RESTATED] }))).toMatchObject({ known: false, reason: 'split_restated', beyond: false });
  });
});

describe('a shape it does not know is refused, never guessed', () => {
  const base = () => stockDoc();
  const withFact = (patch) => { const d = base(); d.facts.unusualMove = { ...d.facts.unusualMove, ...patch }; return d; };
  const without = (key) => { const d = base(); delete d.facts.unusualMove[key]; return d; };
  it.each([
    ['a text, not a document', 'a document'],
    ['a list, not a document', [base()]],
    ['another symbol\'s document', { ...base(), symbol: 'MVB' }],
    ['another night\'s document', { ...base(), session: '2026-12-21' }],
    ['no facts', { ...base(), facts: null }],
    ['no unusualMove fact', { ...base(), facts: { move: base().facts.move, sectorFund: base().facts.sectorFund } }],
    ['`ok` neither true nor false', withFact({ ok: 'true' })],
    ['a missing reason it does not know', withFact({ ok: false, reason: 'halted' })],
    ['`beyond` not there', without('beyond')],
    ['`beyond` as text', withFact({ beyond: 'true' })],
    ['`beyond` as a number', withFact({ beyond: 1 })],
    ['tonight\'s move not a number', withFact({ tonight: null })],
    ['a window that ends on another night', withFact({ window: { from: PRIOR, to: PRIOR } })],
    ['a window that ends after the night', withFact({ window: { from: PRIOR, to: '2026-12-21' } })],
    ['a window with no start', withFact({ window: { to: MOVE_NIGHT } })],
    ['a window that starts on the night', withFact({ window: { from: MOVE_NIGHT, to: MOVE_NIGHT } })],
    ['no list of restated splits', without('restated')],
  ])('%s', (_name, doc) => {
    expect(answer(doc)).toEqual({ known: false, reason: 'fact_unreadable', beyond: null, tonight: null });
  });
  it.each([
    ['the two closes are not stored', (d) => { delete d.facts.move; }],
    ['the two closes\' fact is missing', (d) => { d.facts.move = { ok: false, reason: 'no_bar_tonight' }; }],
    ['a close that is not a positive number', (d) => { d.facts.move.close = 0; }],
    ['the two closes end on another night', (d) => { d.facts.move.window = { from: sessionBefore(PRIOR, 1), to: PRIOR }; }],
    ['the two closes were restated', (d) => { d.facts.move.restated = [...RESTATED]; }],
  ])('a hard night whose own closes cannot be read is not known, and counted as withheld: %s', (_name, change) => {
    const doc = base();
    change(doc);
    expect(answer(doc)).toEqual({ known: false, reason: 'fact_unreadable', beyond: true, tonight: doc.facts.unusualMove.tonight });
  });
  it('the 120 earlier moves are not read: with them or without, the answer is the same', () => {
    const doc = base();
    doc.facts.unusualMove.priorMoves = Array.from({ length: 120 }, (_, i) => (i % 2 ? 0.004 : -0.003));
    expect(answer(doc)).toEqual(answer(base()));
  });
});

describe('a hard night wakes, up or down, and a quiet one does not', () => {
  it('up: the answer and the move of record, whole', () => {
    const doc = stockDoc();
    const market = marketDoc();
    expect(doc.facts.unusualMove.tonight).toBeGreaterThan(0.08);
    expect(answer(doc, { market })).toEqual({
      known: true, beyond: true, tonight: 51.99 / 47.7 - 1,
      move: {
        night: MOVE_NIGHT, symbol: MOVE_STOCK,
        closes: { from: PRIOR, to: MOVE_NIGHT },
        stock: { symbol: MOVE_STOCK, move: 51.99 / 47.7 - 1, close: 51.99, priorClose: 47.7 },
        sectorFund: { known: true, symbol: MOVE_FUND, move: 221.06 / 220.4 - 1, close: 221.06, priorClose: 220.4 },
        market: { known: true, symbol: 'SPY', move: 603.71 / 602.2 - 1, close: 603.71, priorClose: 602.2 },
        measure: {
          name: 'unusualMove', beyond: true, tonight: 51.99 / 47.7 - 1, size: Math.abs(51.99 / 47.7 - 1), smaller: 120, of: 120, line: 0.0312, lineRank: 3,
          window: { from: sessionBefore(MOVE_NIGHT, 121), to: MOVE_NIGHT, sessions: 122 },
        },
        source: {
          collection: 'dailyRiskFacts',
          stock: { id: `${MOVE_NIGHT}_${MOVE_STOCK}`, stored: true, schemaVersion: 1, computedAt: doc.computedAt, reconstruction: false },
          market: { id: `${MOVE_NIGHT}_SPY`, stored: true, schemaVersion: 1, computedAt: market.computedAt, reconstruction: false },
          notTrusted: 'not-trusted/1',
        },
      },
    });
  });
  it('down: the same wake, its move below zero', () => {
    const got = answer(downDoc());
    expect(got).toMatchObject({ known: true, beyond: true });
    expect(got.tonight).toBeLessThan(-0.08);
    expect(got.move.stock).toEqual({ symbol: MOVE_STOCK, move: 43.41 / 47.7 - 1, close: 43.41, priorClose: 47.7 });
    expect(got.move.measure).toMatchObject({ beyond: true, tonight: 43.41 / 47.7 - 1, size: Math.abs(43.41 / 47.7 - 1) });
  });
  it('quiet: known, and no move of record', () => {
    expect(answer(quietDoc())).toEqual({ known: true, beyond: false, tonight: 47.92 / 47.7 - 1 });
  });
  it('`beyond` is read as stored, never worked out: a large move stored as inside the line is quiet, a small one stored as beyond wakes', () => {
    expect(answer(stockDoc({ priorClose: 47.7, close: 60.1, beyond: false }))).toMatchObject({ known: true, beyond: false });
    expect(answer(stockDoc({ priorClose: 47.7, close: 47.72, beyond: true }))).toMatchObject({ known: true, beyond: true });
    // and the stored line and counts change nothing
    expect(answer(stockDoc({ beyond: true, smaller: 0, line: 0.9 }))).toMatchObject({ known: true, beyond: true });
  });
  it('the move of record is a document the store takes: no value it would refuse, and the input is not changed', () => {
    for (const doc of [stockDoc(), downDoc(), stockDoc({ fund: { ok: false, reason: 'no_bar_tonight', fund: MOVE_FUND } })]) {
      for (const market of [marketDoc(), null, { schemaVersion: 9 }]) {
        const got = moveAnswerOf({ night: MOVE_NIGHT, symbol: MOVE_STOCK, doc: deepFreeze(doc), market: deepFreeze(market) });
        expect(unstorable(got.move)).toEqual([]);
        expect(JSON.parse(JSON.stringify(got.move))).toEqual(got.move);
      }
    }
    // a stored number that is not there is recorded as null, never left out as undefined
    const thin = stockDoc();
    for (const k of ['size', 'smaller', 'of', 'line', 'lineRank']) delete thin.facts.unusualMove[k];
    delete thin.facts.unusualMove.window.sessions;
    delete thin.computedAt;
    expect(answer(thin).move.measure).toMatchObject({ size: null, smaller: null, of: null, line: null, lineRank: null, window: { sessions: null } });
    expect(answer(thin).move.source.stock.computedAt).toBeNull();
  });
});

describe('the sector fund\'s move and the market\'s, beside the wake: over the same two closes, or said to be not known', () => {
  const fundOf = (fund) => answer(stockDoc({ fund })).move.sectorFund;
  const marketOf = (market) => answer(stockDoc(), { market }).move.market;
  it('each reason has a fixture, and the wake is made all the same', () => {
    const fund = { symbol: MOVE_FUND, priorClose: 220.4, close: 221.06 };
    const seen = {
      // the market's fund
      facts_not_stored: marketOf(null),
      fact_version_unknown: marketOf({ ...marketDoc(), schemaVersion: 2 }),
      fact_unreadable: marketOf({ ...marketDoc(), session: PRIOR }),
      no_bar_tonight: marketOf({ ...marketDoc(), facts: { move: { ok: false, reason: 'no_bar_tonight' } } }),
      split_restated: marketOf(marketDoc({ restated: [...RESTATED] })),
      // the sector fund, from the stock's own document
      too_few_sessions: fundOf({ ok: false, reason: 'too_few_sessions', fund: MOVE_FUND }),
      gap_in_window: fundOf({ ok: false, reason: 'gap_in_window', fund: MOVE_FUND }),
      split_in_window: fundOf({ ok: false, reason: 'split_in_window', fund: MOVE_FUND }),
      splits_unknown: fundOf({ ok: false, reason: 'splits_unknown', fund: MOVE_FUND }),
      not_a_stock: fundOf({ ok: false, reason: 'not_a_stock' }),
      closes_differ: fundOf({ ...fund, window: { from: sessionBefore(PRIOR, 1), to: MOVE_NIGHT } }),
    };
    // the list names stocks only; a fund under a listed name on a listed day is the one way to reach the code
    const june = '2026-06-29';
    seen.not_trusted = moveAnswerOf({ night: june, symbol: MOVE_STOCK, doc: stockDoc({ night: june, fund: { ...fund, symbol: 'HON' } }), market: marketDoc({ night: june }) }).move.sectorFund;
    expect(Object.keys(seen).sort()).toEqual([...MOVE_BESIDE_NOT_KNOWN_CODES].sort());
    for (const [reason, got] of Object.entries(seen)) {
      expect([reason, got.known, got.move, got.reason]).toEqual([reason, false, null, reason]);
      expect(Object.keys(got).sort()).toEqual(['known', 'move', 'reason', 'symbol']);
    }
    expect(seen.facts_not_stored.symbol).toBe('SPY');
    expect(seen.too_few_sessions.symbol).toBe(MOVE_FUND);
    expect(seen.not_a_stock.symbol).toBeNull();
  });
  it('a fund fact in a shape it does not know: not known, `fact_unreadable`', () => {
    expect(fundOf({ ok: false, reason: 'halted', fund: MOVE_FUND })).toMatchObject({ known: false, reason: 'fact_unreadable', symbol: MOVE_FUND });
    const noName = stockDoc();
    delete noName.facts.sectorFund.fund;
    expect(answer(noName).move.sectorFund).toEqual({ known: false, symbol: null, move: null, reason: 'fact_unreadable' });
    const noFact = stockDoc();
    delete noFact.facts.sectorFund;
    expect(answer(noFact).move.sectorFund).toEqual({ known: false, symbol: null, move: null, reason: 'fact_unreadable' });
    const noMove = stockDoc();
    noMove.facts.sectorFund.move = 'up';
    expect(answer(noMove).move.sectorFund).toMatchObject({ known: false, reason: 'fact_unreadable' });
  });
  it('the market with no stored document: the wake records it as not known, and where it looked', () => {
    const got = answer(stockDoc(), { market: null });
    expect(got).toMatchObject({ known: true, beyond: true });
    expect(got.move.market).toEqual({ known: false, symbol: 'SPY', move: null, reason: 'facts_not_stored' });
    expect(got.move.source.market).toEqual({ id: `${MOVE_NIGHT}_SPY`, stored: false, schemaVersion: null, computedAt: null, reconstruction: false });
  });
  it('a document the nightly prices rebuilt later says so, and the wake records it as it is told: only `true` is a rebuild', () => {
    const rebuilt = answer({ ...stockDoc(), reconstruction: true }, { market: { ...marketDoc(), reconstruction: true } });
    expect(rebuilt).toMatchObject({ known: true, beyond: true });
    expect(rebuilt.move.source.stock.reconstruction).toBe(true);
    expect(rebuilt.move.source.market.reconstruction).toBe(true);
    // the stock's rebuilt, the market's not: each is its own
    const mixed = answer({ ...stockDoc(), reconstruction: true });
    expect([mixed.move.source.stock.reconstruction, mixed.move.source.market.reconstruction]).toEqual([true, false]);
    // anything but `true` is not a rebuild
    for (const odd of ['true', 1, null, undefined]) expect(answer({ ...stockDoc(), reconstruction: odd }).move.source.stock.reconstruction).toBe(false);
  });
  it('marketMoveOf: one answer a night', () => {
    expect(marketMoveOf({ night: MOVE_NIGHT, doc: marketDoc() })).toEqual({ ok: true, move: 603.71 / 602.2 - 1, close: 603.71, priorClose: 602.2, from: PRIOR });
    expect(marketMoveOf({ night: MOVE_NIGHT, doc: null })).toEqual({ ok: false, reason: 'facts_not_stored' });
    expect(marketMoveOf({ night: MOVE_NIGHT, doc: missingDoc('gap_in_window', { symbol: 'SPY' }) })).toEqual({ ok: false, reason: 'gap_in_window' });
    // another symbol's document under the market's place is not the market
    expect(marketMoveOf({ night: MOVE_NIGHT, doc: stockDoc() })).toEqual({ ok: false, reason: 'fact_unreadable' });
  });
});

describe('nothing dated after the night is read', () => {
  it('a document of a later session is refused whole, whatever it says', () => {
    const later = stockDoc({ night: '2026-12-21' });
    expect(answer(later)).toEqual({ known: false, reason: 'fact_unreadable', beyond: null, tonight: null });
    expect(answer(stockDoc(), { market: marketDoc({ night: '2026-12-21' }) }).move.market).toMatchObject({ known: false, reason: 'fact_unreadable' });
  });
  it('the file reads no clock, no store and no network, and imports the "not trusted" list and the model alone', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('./moves.js', import.meta.url), 'utf8');
    const code = text.split('\n').filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/**')).join('\n');
    expect(code).not.toMatch(/Date\.now|new Date|Math\.random|process\.|fetch\s*\(|\bdb\b|firestore|console\./);
    expect([...text.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1])).toEqual(['../corporateActionsNotTrusted.js', './model.js']);
  });
});
