// api/_utils/dailyBars/fetch.test.js
//
// Beta task 5.1 — the one download (rule 10: the key is never printed, logged, stored or answered). A fetch double
// only: nothing here reaches the network.

import { createHash } from 'node:crypto';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { downloadSessionFile, requestOf, DailyBarsDownloadError, DOWNLOAD_FAILURES } from './fetch.js';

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
