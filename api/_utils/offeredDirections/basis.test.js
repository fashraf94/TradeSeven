// api/_utils/offeredDirections/basis.test.js
//
// Pilot build S2 — THE FACTS THE CHOICE RESTS ON, on plain values: a move as it is shown, the count of marked stocks by
// sector with the "not trusted" stocks left out (ruling 6 of 23 Dec), and a document this code does not know making the
// whole count not known (rule 9). The 20-day window itself runs on the stored world in reader.test.js.

import { describe, it, expect } from 'vitest';
import { LISTED_BY_SECTOR, marksOf, sectorMovesOf, tenthsOf } from './basis.js';
import { SECTOR_IDS } from './catalogue.js';
import { LIST_STOCKS, MARKET_FUNDS, SECTOR_FUNDS, notTrustedIn, sectorIdOf } from './source.js';
import { NIGHT, factDoc, stocksOf } from './__fixtures__/world.js';

const docsFor = (bySector) => Object.entries(bySector).flatMap(([sectorId, n]) => stocksOf(sectorId, n).map((s) => factDoc(NIGHT, s)));

describe('a move as it is shown', () => {
  it('whole tenths of a percent, up and down alike', () => {
    expect([tenthsOf(100, 104.77), tenthsOf(100, 95.23), tenthsOf(100, 102.2), tenthsOf(100, 97.8)]).toEqual([48, -48, 22, -22]);
    expect([tenthsOf(100, 100.06), tenthsOf(100, 99.94), tenthsOf(100, 100.04), tenthsOf(100, 99.96)]).toEqual([1, -1, 0, 0]);
    expect([tenthsOf(37.41, 41.02), tenthsOf(41.02, 37.41)]).toEqual([96, -88]);
  });
  it('a move too small to show is zero, never "minus zero"', () => {
    expect(Object.is(tenthsOf(100, 99.99), 0)).toBe(true);
    expect(Object.is(tenthsOf(100, 100), 0)).toBe(true);
  });
});

describe('the list by sector', () => {
  it('every listed stock is in one of the eleven sectors, and the sectors are the sector funds', () => {
    expect(Object.keys(LISTED_BY_SECTOR)).toEqual([...SECTOR_FUNDS]);
    expect([...SECTOR_IDS].sort()).toEqual([...SECTOR_FUNDS].sort());
    expect(Object.values(LISTED_BY_SECTOR).reduce((a, b) => a + b, 0)).toBe(LIST_STOCKS.length);
    for (const n of Object.values(LISTED_BY_SECTOR)) expect(n).toBeGreaterThan(50);
  });
});

describe('slot one\'s facts with nothing kept', () => {
  it('no kept prices at all: the market fund\'s move is not known, and that is said', () => {
    const answer = sectorMovesOf({ night: NIGHT, histories: new Map(), nights: new Map() });
    expect(answer).toMatchObject({ ok: false, missing: 'market_move' });
    expect(answer.record.market).toEqual({ symbol: 'SPY', reason: 'no_history' });
    expect(answer.record.sectors).toHaveLength(11);
  });
});

describe('slot two\'s facts: the marked stocks by sector', () => {
  it('counts each sector\'s marked stocks', () => {
    const answer = marksOf({ night: NIGHT, docs: docsFor({ XLF: 9, XLV: 6, XLU: 2 }) });
    expect(answer.ok).toBe(true);
    expect(answer.bySector).toMatchObject({ XLF: 9, XLV: 6, XLU: 2, XLE: 0, XLK: 0 });
    expect(answer.record).toMatchObject({ marked: 17, counted: 17, notTrusted: 0, notListedStocks: 0 });
  });
  it('no stock marked: every sector is at zero, and that is a count, not a gap', () => {
    const answer = marksOf({ night: NIGHT, docs: [] });
    expect([answer.ok, Object.values(answer.bySector)]).toEqual([true, Array(11).fill(0)]);
  });
  it('a stock on the "not trusted" list over the fact\'s days is left out, and one whose days do not touch its span is counted', () => {
    const sectorId = sectorIdOf('CBSH');
    expect(notTrustedIn('CBSH', '2026-06-30', NIGHT)).not.toBeNull();
    const others = stocksOf(sectorId, 4).map((s) => factDoc(NIGHT, s));
    const touching = marksOf({ night: NIGHT, docs: [...others, factDoc(NIGHT, 'CBSH')] });
    expect([touching.bySector[sectorId], touching.record.notTrusted, touching.record.counted]).toEqual([4, 1, 4]);
    // its one not-trusted day is 1 Dec 2026: a fact whose days begin after it rests on none of it
    const clear = marksOf({ night: NIGHT, docs: [...others, factDoc(NIGHT, 'CBSH', { window: { from: '2026-12-02', to: NIGHT } })] });
    expect([clear.bySector[sectorId], clear.record.notTrusted]).toEqual([5, 0]);
  });
  it('a fund\'s own fact, or a symbol the list does not hold, is no sector\'s stock', () => {
    const answer = marksOf({ night: NIGHT, docs: [...docsFor({ XLE: 5 }), factDoc(NIGHT, MARKET_FUNDS[0]), factDoc(NIGHT, SECTOR_FUNDS[0]), factDoc(NIGHT, 'ZZZZNOTLISTED')] });
    expect(answer.bySector.XLE).toBe(5);
    expect(answer.record).toMatchObject({ marked: 8, counted: 5, notListedStocks: 3 });
  });
  it.each([
    ['a shape version this code does not know', (d) => ({ ...d, schemaVersion: 2 })],
    ['no shape version', (d) => ({ ...d, schemaVersion: undefined })],
    ['another night\'s document', (d) => ({ ...d, session: '2026-12-21' })],
    ['no symbol', (d) => ({ ...d, symbol: null })],
    ['no facts', (d) => ({ ...d, facts: null })],
    ['a fact that could not be computed', (d) => ({ ...d, facts: { unusualMove: { ok: false, reason: 'gap_in_window' } } })],
    ['a fact that is not marked', (d) => ({ ...d, facts: { unusualMove: { ...d.facts.unusualMove, beyond: false } } })],
    ['days that do not end on the night', (d) => ({ ...d, facts: { unusualMove: { ...d.facts.unusualMove, window: { from: '2026-06-30', to: '2026-12-21' } } } })],
    ['days that do not begin before the night', (d) => ({ ...d, facts: { unusualMove: { ...d.facts.unusualMove, window: { from: NIGHT, to: NIGHT } } } })],
    ['no days', (d) => ({ ...d, facts: { unusualMove: { ...d.facts.unusualMove, window: null } } })],
    ['not a document', () => 'x'],
  ])('one document with %s makes the whole count not known', (_what, broken) => {
    const docs = docsFor({ XLF: 9 });
    docs[4] = broken(docs[4]);
    expect(marksOf({ night: NIGHT, docs })).toEqual({ ok: false, missing: 'unusual_moves_unreadable', record: { marked: 9 } });
  });
});
