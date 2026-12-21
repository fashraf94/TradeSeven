// api/_utils/planWakes/earnings.test.js
//
// Beta task 3.1, the founder's rulings R-3 and R-7: the night's earnings read as the wake rules take it. Each symbol is
// read, failed or unknown; a failed or unknown symbol is never "no report".

import { describe, it, expect } from 'vitest';
import {
  earningsWindowOf, earningsBatchesOf, earningsBySymbolOf, earningsUnknownReasonOf,
  EARNINGS_BATCH_SIZE, EARNINGS_BACK_SESSIONS, EARNINGS_AHEAD_SESSIONS, HEADS_UP_SESSIONS, EARNINGS_UNKNOWN_SYMBOLS,
} from './earnings.js';

describe('the numbers (R-3, R-7)', () => {
  it('30 a request, 5 sessions back to 15 ahead, a 3-session heads-up, the provisional unknown list', () => {
    expect([EARNINGS_BATCH_SIZE, EARNINGS_BACK_SESSIONS, EARNINGS_AHEAD_SESSIONS, HEADS_UP_SESSIONS]).toEqual([30, 5, 15, 3]);
    expect(EARNINGS_UNKNOWN_SYMBOLS).toEqual(['GEF-B', 'MKC-V', 'HEI-A']);
  });
});

describe('earningsWindowOf', () => {
  it('five sessions back to fifteen ahead, counted by hand across Christmas and New Year', () => {
    expect(earningsWindowOf('2026-12-15')).toEqual({ ok: true, from: '2026-12-08', to: '2027-01-07', aheadSessions: 15 });
  });
  it('near the calendar\'s end the window ahead is shorter, and says so; off its start, refused', () => {
    expect(earningsWindowOf('2027-12-28')).toEqual({ ok: true, from: '2027-12-20', to: '2027-12-31', aheadSessions: 3 });
    expect(earningsWindowOf('2026-01-05')).toEqual({ ok: false, code: 'calendar_missing' });
  });
});

describe('earningsBatchesOf', () => {
  it('each symbol once, sorted, in batches of 30, without the unknown ones', () => {
    const many = Array.from({ length: 65 }, (_, i) => `S${String(i).padStart(2, '0')}`);
    const batches = earningsBatchesOf([...many].reverse().concat(['S00', 'GEF-B', 'BRK.B', '', null, 7]));
    expect(batches.map((b) => b.length)).toEqual([30, 30, 5]);
    expect(batches.flat()).toEqual(many);
  });
  it('no symbols, no batch', () => {
    expect(earningsBatchesOf([])).toEqual([]);
    expect(earningsBatchesOf(undefined)).toEqual([]);
  });
});

describe('earningsBySymbolOf: each symbol read, failed or unknown, never guessed', () => {
  const ok = (reports) => ({ ok: true, dates: {}, reports });
  it('a complete night: read symbols with their reports; a read symbol with no rows reads as no report', () => {
    const r = earningsBySymbolOf({
      symbols: ['AAA', 'BBB'],
      batches: [{ symbols: ['AAA', 'BBB'], answer: ok({ AAA: [{ date: '2026-12-17', timing: 'AfterMarket', period: '2026-10-31' }] }) }],
    });
    expect(r).toEqual({
      bySymbol: { AAA: { state: 'read', reports: [{ date: '2026-12-17', timing: 'AfterMarket', period: '2026-10-31' }] }, BBB: { state: 'read', reports: [] } },
      state: 'complete', counts: { read: 2, failed: 0, unknown: 0 },
    });
  });
  it('a partial night: a failed batch fails each of its symbols with its reason; a symbol in no batch is not_read', () => {
    const r = earningsBySymbolOf({
      symbols: ['AAA', 'BBB', 'CCC'],
      batches: [{ symbols: ['AAA'], answer: ok({}) }, { symbols: ['BBB'], answer: { ok: false, reason: 'http_503' } }],
    });
    expect(r.bySymbol).toEqual({ AAA: { state: 'read', reports: [] }, BBB: { state: 'failed', reason: 'http_503' }, CCC: { state: 'failed', reason: 'not_read' } });
    expect(r.state).toBe('partial');
  });
  it('a symbol read in any batch is read: a failed batch before its retry never hides the retry (D-6), in either order', () => {
    const failed = { symbols: ['AAA'], answer: { ok: false, reason: 'timeout' } };
    const retry = { symbols: ['AAA'], answer: ok({ AAA: [{ date: '2026-12-17', timing: null, period: null }] }) };
    const read = { state: 'read', reports: [{ date: '2026-12-17', timing: null, period: null }] };
    expect(earningsBySymbolOf({ symbols: ['AAA'], batches: [failed, retry] }).bySymbol.AAA).toEqual(read);
    expect(earningsBySymbolOf({ symbols: ['AAA'], batches: [retry, failed] }).bySymbol.AAA).toEqual(read);
    // two failures: the first failure's reason is kept
    expect(earningsBySymbolOf({ symbols: ['AAA'], batches: [failed, { symbols: ['AAA'], answer: { ok: false, reason: 'http_503' } }] }).bySymbol.AAA).toEqual({ state: 'failed', reason: 'timeout' });
  });
  it('a report date that is not a real day (2026-12-32) makes the symbol unreadable, not "no report" (C-12)', () => {
    const r = earningsBySymbolOf({ symbols: ['AAA'], batches: [{ symbols: ['AAA'], answer: ok({ AAA: [{ date: '2026-12-32', timing: null, period: null }] }) }] });
    expect(r.bySymbol.AAA).toEqual({ state: 'failed', reason: 'unreadable' });
    const p = earningsBySymbolOf({ symbols: ['AAA'], batches: [{ symbols: ['AAA'], answer: ok({ AAA: [{ date: '2026-12-17', timing: null, period: '2026-02-30' }] }) }] });
    expect(p.bySymbol.AAA).toEqual({ state: 'failed', reason: 'unreadable' });
  });
  it('an answer with no `reports` (the form\'s shape) is not a read: failed, unreadable; so is a malformed report', () => {
    const r = earningsBySymbolOf({
      symbols: ['AAA', 'BBB'],
      batches: [{ symbols: ['AAA'], answer: { ok: true, dates: { AAA: ['2026-12-17'] } } }, { symbols: ['BBB'], answer: ok({ BBB: [{ date: 'soon', timing: null, period: null }] }) }],
    });
    expect(r.bySymbol).toEqual({ AAA: { state: 'failed', reason: 'unreadable' }, BBB: { state: 'failed', reason: 'unreadable' } });
    expect(r.state).toBe('failed');
  });
  it('the unknown list and a dotted symbol are unknown whatever a batch says; a night of only unknowns is not "read"', () => {
    const r = earningsBySymbolOf({ symbols: ['GEF-B', 'BRK.B'], batches: [{ symbols: ['GEF-B', 'BRK.B'], answer: ok({}) }] });
    expect(r.bySymbol).toEqual({ 'BRK.B': { state: 'unknown', reason: 'symbol_with_dot' }, 'GEF-B': { state: 'unknown', reason: 'vendor_code_unknown' } });
    expect(r.state).toBe('complete');
    expect(earningsUnknownReasonOf('DE')).toBe(null);
  });
  it('every batch failed: the night failed', () => {
    const r = earningsBySymbolOf({ symbols: ['AAA', 'GEF-B'], batches: [{ symbols: ['AAA'], answer: { ok: false, reason: 'timeout' } }] });
    expect(r).toEqual({ bySymbol: { AAA: { state: 'failed', reason: 'timeout' }, 'GEF-B': { state: 'unknown', reason: 'vendor_code_unknown' } }, state: 'failed', counts: { read: 0, failed: 1, unknown: 1 } });
  });
});
