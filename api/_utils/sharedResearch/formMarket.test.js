// api/_utils/sharedResearch/formMarket.test.js
//
// The research form, slice A (beta task 1.2): the two market reads by symbol (ruling R4). The network is a fake: no
// row here reaches EODHD.

import { describe, it, expect } from 'vitest';
import { readEarningsDates, readLastClose } from './formMarket.js';

const jsonOf = (body, { ok = true, status = 200 } = {}) => async () => ({ ok, status, json: async () => body });
const KEY = 'test-key';

describe('readEarningsDates', () => {
  it('asks for the symbols in EODHD\'s form, and keeps only their report dates, sorted and unique', async () => {
    const seen = [];
    const fetchImpl = async (url) => { seen.push(url); return jsonOf({ type: 'Earnings', earnings: [
      { code: 'DE.US', report_date: '2026-12-15' }, { code: 'DE.US', report_date: '2026-12-15' }, { code: 'BRK-B.US', report_date: '2026-12-20' },
      { code: 'XOM.US', report_date: '2026-12-11' }, { code: 'CAT.US', report_date: 'soon' },
    ] })(); };
    const r = await readEarningsDates({ symbols: ['DE', 'BRK.B', 'CAT'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY, fetchImpl });
    expect(r).toEqual({ ok: true, dates: { DE: ['2026-12-15'] } });
    expect(seen[0]).toContain('symbols=DE.US,BRK-B.US,CAT.US');
    expect(seen[0]).toContain('from=2026-12-10&to=2027-01-10');
  });
  it('reads a bare list too', async () => {
    const r = await readEarningsDates({ symbols: ['DE'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY, fetchImpl: jsonOf([{ code: 'DE.US', report_date: '2026-12-15' }]) });
    expect(r).toEqual({ ok: true, dates: { DE: ['2026-12-15'] } });
  });
  it.each([
    ['no key', { apiKey: undefined }, 'no_key'],
    ['an HTTP error', { fetchImpl: jsonOf({}, { ok: false, status: 503 }) }, 'http_503'],
    ['an unreadable body', { fetchImpl: jsonOf({ nope: true }) }, 'unreadable'],
    ['a timeout', { fetchImpl: async () => { const e = new Error('t'); e.name = 'TimeoutError'; throw e; } }, 'timeout'],
    ['a network error', { fetchImpl: async () => { throw new Error('down'); } }, 'network'],
  ])('%s never throws: { ok: false, reason }', async (_, over, reason) => {
    const r = await readEarningsDates({ symbols: ['DE'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY, fetchImpl: jsonOf([]), ...over });
    expect(r).toEqual({ ok: false, reason });
  });
  it('no symbols: nothing to read', async () => {
    expect(await readEarningsDates({ symbols: [], from: '2026-12-10', to: '2027-01-10', apiKey: KEY, fetchImpl: () => { throw new Error('called'); } })).toEqual({ ok: true, dates: {} });
  });
});

describe('readLastClose', () => {
  it('the newest daily close on or before the day, with its date', async () => {
    const seen = [];
    const fetchImpl = async (url) => { seen.push(url); return jsonOf([{ date: '2026-12-08', close: 401 }, { date: '2026-12-09', close: '402.5' }, { date: '2026-12-11', close: 999 }])(); };
    expect(await readLastClose({ symbol: 'DE', onOrBefore: '2026-12-10', apiKey: KEY, fetchImpl })).toEqual({ ok: true, close: 402.5, date: '2026-12-09' });
    expect(seen[0]).toContain('/eod/DE.US?from=2026-11-26&to=2026-12-10');
  });
  it('no bar, or no key: { ok: false }', async () => {
    expect(await readLastClose({ symbol: 'DE', onOrBefore: '2026-12-10', apiKey: KEY, fetchImpl: jsonOf([]) })).toEqual({ ok: false, reason: 'no_bar' });
    expect(await readLastClose({ symbol: 'DE', onOrBefore: '2026-12-10', apiKey: '', fetchImpl: jsonOf([]) })).toEqual({ ok: false, reason: 'no_key' });
  });
});
