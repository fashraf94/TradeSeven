/**
 * The deep-dive cache-key rule — ONE canonicalization + defaulting + hash, so the
 * key a deep dive writes under and the key the narrate fallback re-derives can
 * never drift (the bug: analysis omitted lookbackDays, narrate sent it explicitly).
 */
import { describe, it, expect } from 'vitest';
import { deriveDeepDiveKey, deepDiveDocId, isValidDocId, LOOKBACK, canonicalSymbol } from './correlationCacheKey.js';

describe('deriveDeepDiveKey — no defaulting drift', () => {
  it('omitting lookbackDays and sending the default produce the SAME docId (the exact drift)', () => {
    const omitted = deriveDeepDiveKey({ group: ['XOM', 'CVX'], driver: 'BRENT' });
    const explicit = deriveDeepDiveKey({ group: ['XOM', 'CVX'], driver: 'BRENT', lookbackDays: LOOKBACK.DEFAULT });
    expect(omitted.lookbackDays).toBe(LOOKBACK.DEFAULT);
    expect(omitted.docId).toBe(explicit.docId);
  });

  it('canonicalizes group (case / .US / dedupe / order) before hashing', () => {
    const a = deriveDeepDiveKey({ group: ['xom', 'CVX.US', 'XOM'], driver: 'BRENT' });
    const b = deriveDeepDiveKey({ group: ['CVX', 'XOM'], driver: 'BRENT' });
    expect(a.docId).toBe(b.docId);
  });

  it('docId equals the raw deepDiveDocId over the canonical params', () => {
    const k = deriveDeepDiveKey({ group: ['CVX', 'XOM'], driver: 'BRENT', lookbackDays: 504 });
    expect(k.docId).toBe(deepDiveDocId({ group: ['XOM', 'CVX'], driverKey: 'BRENT', customSymbol: '', lookbackDays: 504 }));
  });

  it('CUSTOM folds the canonical custom symbol into the key', () => {
    const k = deriveDeepDiveKey({ group: ['CVX'], driver: 'CUSTOM', customSymbol: 'aapl.us' });
    expect(k.customSymbol).toBe('AAPL');
    expect(k.docId).toBe(deepDiveDocId({ group: ['CVX'], driverKey: 'CUSTOM', customSymbol: 'AAPL', lookbackDays: 504 }));
  });

  it('clamps lookback and rejects structurally-invalid requests (never throws)', () => {
    expect(deriveDeepDiveKey({ group: ['CVX'], driver: 'BRENT', lookbackDays: 5 }).lookbackDays).toBe(LOOKBACK.MIN);
    expect(deriveDeepDiveKey({ group: ['CVX'], driver: 'BRENT', lookbackDays: 99999 }).lookbackDays).toBe(LOOKBACK.MAX);
    expect(deriveDeepDiveKey({ group: [], driver: 'BRENT' }).error).toBe('invalid_group');
    expect(deriveDeepDiveKey({ group: ['CVX'], driver: 123 }).error).toBe('invalid_driver');
    expect(deriveDeepDiveKey({ group: ['bad ticker!'], driver: 'BRENT' }).error).toBe('invalid_symbol');
    expect(deriveDeepDiveKey({ group: ['CVX'], driver: 'BRENT', lookbackDays: 'x' }).error).toBe('invalid_lookback');
  });
});

// ── Prompt B — ONE ticker rule for the Lab (trim, upper-case, strip one '.US',
//    then dots → hyphens: the house share-class form) ──────────────────────────
describe('canonicalSymbol — one ticker rule, so a stock is counted once', () => {
  it('trims, upper-cases, strips ONE trailing .US, then turns dots into hyphens (in that order)', () => {
    expect(typeof canonicalSymbol).toBe('function'); // the one shared rule is exported
    expect(canonicalSymbol(' brk.b ')).toBe('BRK-B');
    expect(canonicalSymbol('BRK-B')).toBe('BRK-B');
    expect(canonicalSymbol('aapl.us')).toBe('AAPL'); // .US stripped BEFORE the hyphen step — never AAPL-US
    expect(canonicalSymbol('BRK.B.US')).toBe('BRK-B');
    expect(canonicalSymbol('bf.b')).toBe('BF-B');
    expect(canonicalSymbol('SPY')).toBe('SPY');
  });

  it('a member that is not a string is refused as an invalid symbol, not thrown on', () => {
    expect(deriveDeepDiveKey({ group: [123, 'AAPL'], driver: 'BRENT' })).toEqual({ error: 'invalid_symbol' });
  });

  it('BRK-B and BRK.B are ONE member and one cache id, however they are typed', () => {
    const a = deriveDeepDiveKey({ group: ['BRK-B', 'BRK.B', 'AAPL'], driver: 'BRENT' });
    const b = deriveDeepDiveKey({ group: [' brk.b ', 'aapl.us'], driver: 'BRENT' });
    expect(a.group).toEqual(['BRK-B', 'AAPL']);
    expect(b.group).toEqual(['BRK-B', 'AAPL']);
    expect(a.docId).toBe(b.docId);
  });

  it('a CUSTOM driver follows the same rule (brk.b → BRK-B in the key)', () => {
    const k = deriveDeepDiveKey({ group: ['AAPL'], driver: 'CUSTOM', customSymbol: 'brk.b' });
    expect(k.customSymbol).toBe('BRK-B');
    expect(k.docId).toBe(deriveDeepDiveKey({ group: ['AAPL'], driver: 'CUSTOM', customSymbol: 'BRK-B' }).docId);
  });

  it('byte-identical where nothing is wrong: dot-free requests keep today\'s cache ids (pinned from main @ ddd8b01)', () => {
    expect(deriveDeepDiveKey({ group: ['XOM', 'CVX', 'COP'], driver: 'BRENT' }).docId)
      .toBe('620cfaa4a49c860497a978305892a3eb60021dea');
    expect(deriveDeepDiveKey({ group: ['AAPL', 'MSFT'], driver: 'CUSTOM', customSymbol: 'nvda.us', lookbackDays: 252 }).docId)
      .toBe('cf64b2a7fb546ed15eb7c1a8209c8c699ce882c7');
  });
});

describe('isValidDocId — never trust raw input as a path segment', () => {
  it('accepts a 40-char lowercase sha1 hex; rejects everything else', () => {
    expect(isValidDocId('a'.repeat(40))).toBe(true);
    expect(isValidDocId('A'.repeat(40))).toBe(false); // uppercase is not our hex form
    expect(isValidDocId('abc')).toBe(false);
    expect(isValidDocId('g'.repeat(40))).toBe(false); // non-hex char
    expect(isValidDocId('../../etc/passwd')).toBe(false);
    expect(isValidDocId(null)).toBe(false);
    expect(isValidDocId(undefined)).toBe(false);
  });
});
