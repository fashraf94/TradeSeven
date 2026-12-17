// api/_utils/dailyBars/fetch.test.js
//
// Beta task 5.1 — the one download (rule 10: the key is never printed, logged, stored or answered). A fetch double
// only: nothing here reaches the network.

import { createHash } from 'node:crypto';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { downloadSessionFile, readUsageCounter, requestOf, DailyBarsDownloadError, DOWNLOAD_FAILURES, USAGE_FIELDS } from './fetch.js';

const KEY = 'sk-planted-vendor-key-1234';
const okBody = (text) => {
  const bytes = Buffer.from(text, 'utf8');
  return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
};
const fixedNow = () => new Date('2026-12-16T10:15:03.250Z');

afterEach(() => { vi.useRealTimers(); });

describe('the request', () => {
  it('asks for one session by its date, with the key in the address and nowhere else', async () => {
    const fetchImpl = vi.fn(async () => okBody('[]'));
    const out = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl, now: fixedNow });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(`https://eodhd.com/api/eod-bulk-last-day/US?date=2026-12-15&api_token=${KEY}&fmt=json`);
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(out.request).toBe('/api/eod-bulk-last-day/US?date=2026-12-15&fmt=json');
    expect(JSON.stringify(out)).not.toContain(KEY);
  });
  it('the splits form adds type=splits; the stored request never holds the key', async () => {
    const fetchImpl = vi.fn(async () => okBody('[]'));
    const out = await downloadSessionFile({ session: '2026-01-02', kind: 'splits', apiKey: KEY, fetchImpl, now: fixedNow });
    expect(fetchImpl.mock.calls[0][0]).toBe(`https://eodhd.com/api/eod-bulk-last-day/US?type=splits&date=2026-01-02&api_token=${KEY}&fmt=json`);
    expect(out.request).toBe(requestOf('2026-01-02', 'splits'));
    expect(out.request).not.toContain('api_token');
  });
  it('a key with reserved characters is encoded, never breaking the address', async () => {
    const fetchImpl = vi.fn(async () => okBody('[]'));
    await downloadSessionFile({ session: '2026-12-15', apiKey: 'a&b=c', fetchImpl, now: fixedNow });
    expect(fetchImpl.mock.calls[0][0]).toContain('api_token=a%26b%3Dc&fmt=json');
  });
  it('refuses a bad session, kind or key before any request', async () => {
    const fetchImpl = vi.fn();
    await expect(downloadSessionFile({ session: '2026-12-1', apiKey: KEY, fetchImpl })).rejects.toThrow(TypeError);
    await expect(downloadSessionFile({ session: '2026-12-15', kind: 'dividends', apiKey: KEY, fetchImpl })).rejects.toThrow(TypeError);
    await expect(downloadSessionFile({ session: '2026-12-15', apiKey: '', fetchImpl })).rejects.toThrow(TypeError);
    await expect(downloadSessionFile({ session: '2026-12-15', fetchImpl })).rejects.toThrow(TypeError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('the body', () => {
  it('is hashed and measured as received, then parsed; the fetch time is the clock\'s', async () => {
    const text = '[{"code":"AAPL","date":"2026-12-15","close":250.13}]';
    const out = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => okBody(text), now: fixedNow });
    expect(out.bytes).toBe(Buffer.byteLength(text));
    expect(out.sha256).toBe(createHash('sha256').update(text).digest('hex'));
    expect(out.payload).toEqual([{ code: 'AAPL', date: '2026-12-15', close: 250.13 }]);
    expect(out.fetchedAt).toBe('2026-12-16T10:15:03.250Z');
    expect(Number.isInteger(out.readMs)).toBe(true);
  });
});

describe('a failure says what failed and never carries the key', () => {
  const cases = [
    ['a network error whose message holds the address', async (url) => { throw new Error(`fetch failed: ${url}`); }, 'request_failed', null],
    ['a non-2xx answer', async () => ({ ok: false, status: 402, arrayBuffer: async () => new ArrayBuffer(0) }), 'http_status', 402],
    ['a body that cannot be read', async () => ({ ok: true, status: 200, arrayBuffer: async () => { throw new Error(`reset ${KEY}`); } }), 'body_unreadable', null],
    ['a body that is not JSON', async () => okBody(`<html>${KEY}</html>`), 'not_json', null],
  ];
  it.each(cases)('%s', async (_name, fetchImpl, reason, status) => {
    let caught;
    try {
      await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl, now: fixedNow });
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(DailyBarsDownloadError);
    expect([caught.reason, caught.status]).toEqual([reason, status]);
    expect(DOWNLOAD_FAILURES).toContain(caught.reason);
    expect(`${caught.message} ${caught.stack} ${JSON.stringify(caught)}`).not.toContain(KEY);
    expect(caught.cause).toBeUndefined();
  });
  it('the timeout aborts the request (fake timers drive it) and reads as request_failed', async () => {
    vi.useFakeTimers();
    let seenSignal;
    const fetchImpl = (url, { signal }) => {
      seenSignal = signal;
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error(`aborted ${url}`))));
    };
    const p = downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl, timeoutMs: 5000, now: fixedNow }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(4999);
    expect(seenSignal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const e = await p;
    expect(seenSignal.aborted).toBe(true);
    expect(e.reason).toBe('request_failed');
    expect(e.message).not.toContain(KEY);
  });
  it('the timer covers the body: a body that never ends is abandoned', async () => {
    vi.useFakeTimers();
    const fetchImpl = (_url, { signal }) => Promise.resolve({
      ok: true, status: 200, arrayBuffer: () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    });
    const p = downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl, timeoutMs: 5000, now: fixedNow }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(5000);
    expect((await p).reason).toBe('body_unreadable');
  });
  it('a finished download leaves no timer behind', async () => {
    vi.useFakeTimers();
    await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => okBody('[]'), now: fixedNow });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('the body is kept as text beside its parsed value (ruling Q-13: rows kept as fetched)', () => {
  it('returns the decoded body exactly, and the value parsed from it', async () => {
    const text = '[{"code":"AAPL","open":250.10,"close":252.00}]';
    const out = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => okBody(text), now: fixedNow });
    expect(out.text).toBe(text);
    expect(out.payload).toEqual([{ code: 'AAPL', open: 250.1, close: 252 }]);
    expect(out.bytes).toBe(Buffer.byteLength(text));
  });
});

describe('the usage counter (ruling Q-3: the account\'s name and email never printed, logged or saved)', () => {
  const answer = { name: 'Planted Holder', email: 'planted@example.invalid', subscriptionType: 'x', inviteToken: 'tok-1', apiRequests: 1207, dailyRateLimit: 100000, apiRequestsDate: '2026-12-17', extraLimit: 0 };
  it('keeps the four count and date fields only', async () => {
    const fetchImpl = vi.fn(async () => okBody(JSON.stringify(answer)));
    const out = await readUsageCounter({ apiKey: KEY, fetchImpl });
    expect(out).toEqual({ apiRequests: 1207, dailyRateLimit: 100000, apiRequestsDate: '2026-12-17', extraLimit: 0 });
    expect(Object.keys(out).every((k) => USAGE_FIELDS.includes(k))).toBe(true);
    expect(fetchImpl.mock.calls[0][0]).toBe(`https://eodhd.com/api/user?api_token=${KEY}&fmt=json`);
  });
  it('a field of the wrong kind is dropped, never kept as given', async () => {
    const out = await readUsageCounter({ apiKey: KEY, fetchImpl: async () => okBody(JSON.stringify({ apiRequests: 'Planted Holder', apiRequestsDate: 'planted@example.invalid', dailyRateLimit: 5 })) });
    expect(out).toEqual({ dailyRateLimit: 5 });
  });
  it.each([
    ['a network error carrying the address', async () => { throw new Error(`fetch failed https://eodhd.com/api/user?api_token=${KEY}`); }, 'request_failed'],
    ['a refused answer', async () => ({ ok: false, status: 401, arrayBuffer: async () => new ArrayBuffer(0) }), 'http_status'],
    ['a body that is not JSON', async () => okBody(`<html>${KEY}</html>`), 'not_json'],
  ])('%s: a fixed reason, never the key', async (_name, fetchImpl, reason) => {
    const err = await readUsageCounter({ apiKey: KEY, fetchImpl }).catch((e) => e);
    expect(err).toBeInstanceOf(DailyBarsDownloadError);
    expect(err.reason).toBe(reason);
    expect(`${err.message} ${err.stack}`).not.toContain(KEY);
  });
  it('no key: refused before any request', async () => {
    const fetchImpl = vi.fn();
    await expect(readUsageCounter({ apiKey: '', fetchImpl })).rejects.toThrow(TypeError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('the body is decoded strictly (ruling Q-13: never kept as other than fetched)', () => {
  const raw = (bytes) => ({ ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(bytes).buffer });
  it('a byte that is not UTF-8 refuses the body, never becoming U+FFFD', async () => {
    const bytes = [...Buffer.from('[{"code":"AAPL","n":"'), 0xff, ...Buffer.from('"}]')];
    const err = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => raw(bytes), now: fixedNow }).catch((e) => e);
    expect(err).toBeInstanceOf(DailyBarsDownloadError);
    expect(err.reason).toBe('not_json');
  });
  it('a leading byte-order mark refuses the body as before', async () => {
    const bytes = [0xef, 0xbb, 0xbf, ...Buffer.from('[]')];
    const err = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => raw(bytes), now: fixedNow }).catch((e) => e);
    expect(err.reason).toBe('not_json');
  });
  it('valid UTF-8 beyond ASCII is kept exactly', async () => {
    const text = '[{"code":"AAPL","name":"Société Générale ✓ 𝔸"}]';
    const out = await downloadSessionFile({ session: '2026-12-15', apiKey: KEY, fetchImpl: async () => raw([...Buffer.from(text)]), now: fixedNow });
    expect(out.text).toBe(text);
  });
});
