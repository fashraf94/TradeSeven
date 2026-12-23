// api/_utils/rateLimit.test.js
//
// THE LIMITER BY INTERNET ADDRESS, AND ITS ONE OPTION (plans from a direction, the follow-up of 23 Dec 2026).
//
// The founder's ruling of 23 Dec 2026, on the address limit: "For the research route's requests only (everything that
// goes through `gateSharedResearchRoute`), an internet address's reads and its writes each keep their own count. The
// figures do not change: ten writes and thirty reads a minute. Every other caller of the limiter behaves exactly as
// today. If you add an option to `rateLimit.js` or `security.js`, it is absent by default and the default path gives
// the same answers as `main`. A test holds that for a route that does not pass the option."
//
// The option is `bucket`, on rateLimit.js alone (security.js hands a route's `rateLimit` options through as they are,
// so it is not changed). These rows hold the default path three ways: by its own rules; request by request against a
// copy of the function as it stood on `main` before the option existed (`asOnMain` below); and through the security
// middleware, for a route that passes no option. The research route's own counts are held in
// sharedResearch/gate.addressLimit.test.js.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { rateLimit, applyRateLimit, getRateLimitStatus } from './rateLimit.js';
import { applySecurityMiddleware, createSecurityMiddleware } from './security.js';

const T0 = Date.parse('2026-12-23T15:00:00.000Z');
let n = 0;
/** An address no other row has used: the limiter's counts live for the whole file. */
const freshIp = () => { n += 1; return `203.0.113.${n}`; };
const reqOf = (ip, method = 'GET') => ({ method, headers: { 'x-forwarded-for': ip } });
const resOf = () => {
  const r = { statusCode: null, body: null, headers: {}, ended: false };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => { r.ended = true; return r; };
  return r;
};

/**
 * rateLimit as it stood on `main` before the option (commit 1400330f1), statement for statement, with a map of its own:
 * the answers the default path must still give. Its cleanup is part of those answers: it drops every record older than
 * THIS request's window, so a caller with a short window can start another address's longer minute again early. That is
 * main's behaviour, and the default path keeps it.
 */
function asOnMainOf() {
  const map = new Map();
  return (req, { limit = 60, windowMs = 60000 } = {}) => {
    const clientIP = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;
    let record = map.get(clientIP);
    if (!record || record.windowStart < windowStart) record = { windowStart: now, count: 0 };
    record.count++;
    map.set(clientIP, record);
    if (Math.random() < 0.01) {
      for (const [ip, rec] of map.entries()) if (rec.windowStart < windowStart) map.delete(ip);
    }
    return { allowed: record.count <= limit, remaining: Math.max(0, limit - record.count), resetAt: record.windowStart + windowMs, clientIP };
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the default path: a caller that names no count of its own', () => {
  it('one count for an address, whatever the request is: reads and writes share it, and each is judged by the limit it brings', () => {
    const ip = freshIp();
    const read = () => rateLimit(reqOf(ip, 'GET'), { limit: 30, windowMs: 60_000 });
    const write = () => rateLimit(reqOf(ip, 'POST'), { limit: 10, windowMs: 60_000 });
    // ten reads use up the writes' ten: the next write is the address's eleventh request, and is refused
    for (let i = 1; i <= 10; i += 1) expect(read()).toEqual({ allowed: true, remaining: 30 - i, resetAt: T0 + 60_000, clientIP: ip });
    expect(write()).toEqual({ allowed: false, remaining: 0, resetAt: T0 + 60_000, clientIP: ip });
    // the same count goes on for a read, which brings thirty: the twelfth request passes
    expect(read()).toEqual({ allowed: true, remaining: 18, resetAt: T0 + 60_000, clientIP: ip });
  });

  it('the defaults are sixty a minute; the window starts at the first request and a new one starts once that minute is past', () => {
    const ip = freshIp();
    for (let i = 1; i <= 60; i += 1) expect(rateLimit(reqOf(ip)).allowed, String(i)).toBe(true);
    expect(rateLimit(reqOf(ip))).toMatchObject({ allowed: false, remaining: 0, resetAt: T0 + 60_000 });
    // at the minute exactly the window still stands; a millisecond later a new one starts
    vi.setSystemTime(T0 + 60_000);
    expect(rateLimit(reqOf(ip)).allowed).toBe(false);
    vi.setSystemTime(T0 + 60_001);
    expect(rateLimit(reqOf(ip))).toEqual({ allowed: true, remaining: 59, resetAt: T0 + 120_001, clientIP: ip });
  });

  it('who the request is from: the first forwarded address, else the real-ip header, else the socket, else "unknown"', () => {
    const [a, b, c] = [freshIp(), freshIp(), freshIp()];
    expect(rateLimit({ headers: { 'x-forwarded-for': ` ${a} , 10.0.0.1`, 'x-real-ip': b }, socket: { remoteAddress: c } }).clientIP).toBe(a);
    expect(rateLimit({ headers: { 'x-real-ip': b }, socket: { remoteAddress: c } }).clientIP).toBe(b);
    expect(rateLimit({ headers: {}, socket: { remoteAddress: c } }).clientIP).toBe(c);
    expect(rateLimit({ headers: {} }).clientIP).toBe('unknown');
    // one address never spends another's
    for (let i = 0; i < 3; i += 1) rateLimit(reqOf(a), { limit: 2 });
    expect(rateLimit(reqOf(freshIp()), { limit: 2 }).allowed).toBe(true);
  });

  it('applyRateLimit: the three headers on every answer; past the limit a 429 with the wait in seconds, in the header and in the body', () => {
    const ip = freshIp();
    const ok = resOf();
    expect(applyRateLimit(reqOf(ip), ok, { limit: 2, windowMs: 60_000 })).toBe(false);
    expect([ok.statusCode, ok.headers]).toEqual([null, { 'X-RateLimit-Limit': 2, 'X-RateLimit-Remaining': 1, 'X-RateLimit-Reset': Math.ceil((T0 + 60_000) / 1000) }]);
    applyRateLimit(reqOf(ip), resOf(), { limit: 2, windowMs: 60_000 });
    vi.setSystemTime(T0 + 20_000);
    const refused = resOf();
    expect(applyRateLimit(reqOf(ip), refused, { limit: 2, windowMs: 60_000 })).toBe(true);
    expect(refused.statusCode).toBe(429);
    expect(refused.headers).toEqual({ 'X-RateLimit-Limit': 2, 'X-RateLimit-Remaining': 0, 'X-RateLimit-Reset': Math.ceil((T0 + 60_000) / 1000), 'Retry-After': 40 });
    expect(refused.body).toEqual({ success: false, error: 'Rate limit exceeded', message: 'Too many requests. Please try again in 40 seconds.', retryAfter: 40 });
  });

  it('request by request, the same answers as the function on main: a thousand mixed requests from five addresses, with the cleanup always on and never on', () => {
    for (const cleanup of [0, 0.5]) {
      vi.spyOn(Math, 'random').mockReturnValue(cleanup);
      const asOnMain = asOnMainOf();
      const ips = Array.from({ length: 5 }, freshIp);
      const limits = [{ limit: 10, windowMs: 60_000 }, { limit: 30, windowMs: 60_000 }, { limit: 3, windowMs: 15_000 }, {}, undefined];
      // a fixed, uneven walk: no randomness of its own
      let at = T0;
      let seed = 17;
      const next = (mod) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % mod; };
      for (let i = 0; i < 1000; i += 1) {
        at += [0, 1, 250, 4_000, 7_500, 20_000, 61_000][next(7)];
        vi.setSystemTime(at);
        const req = reqOf(ips[next(5)], next(2) ? 'GET' : 'POST');
        const opts = limits[next(5)];
        expect(rateLimit(req, opts), `request ${i}, cleanup ${cleanup}`).toEqual(asOnMain(req, opts));
      }
      vi.restoreAllMocks();
    }
  });

  it('a `bucket` that is no name counts as none: undefined, null, an empty string, a number, an object', () => {
    const ip = freshIp();
    const counted = [undefined, null, '', 0, 7, {}, []].map((bucket) => rateLimit(reqOf(ip), { limit: 100, bucket }).remaining);
    expect(counted).toEqual([99, 98, 97, 96, 95, 94, 93]);
  });
});

describe('a caller that names a count of its own (`bucket`)', () => {
  it('is counted there, per address, and nowhere else: the shared count and another name never see it', () => {
    const ip = freshIp();
    const shared = () => rateLimit(reqOf(ip), { limit: 3 });
    const reads = () => rateLimit(reqOf(ip), { limit: 3, bucket: 'test-reads' });
    const writes = () => rateLimit(reqOf(ip), { limit: 3, bucket: 'test-writes' });
    expect([reads(), reads(), reads()].map((r) => r.remaining)).toEqual([2, 1, 0]);
    expect(reads().allowed).toBe(false);
    // the reads' count is full; the writes' and the shared one are untouched
    expect([writes().remaining, shared().remaining]).toEqual([2, 2]);
    expect([writes().remaining, writes().allowed, writes().allowed]).toEqual([1, true, false]);
    expect([shared().remaining, shared().allowed, shared().allowed]).toEqual([1, true, false]);
    // the same name is one count, whoever asks; another address has its own
    expect(rateLimit(reqOf(ip), { limit: 99, bucket: 'test-reads' }).remaining).toBe(94);
    expect(rateLimit(reqOf(freshIp()), { limit: 3, bucket: 'test-reads' }).remaining).toBe(2);
  });

  it('keeps the same window and the same answer shape as the shared count', () => {
    const ip = freshIp();
    expect(rateLimit(reqOf(ip), { limit: 1, windowMs: 60_000, bucket: 'test-window' })).toEqual({ allowed: true, remaining: 0, resetAt: T0 + 60_000, clientIP: ip });
    vi.setSystemTime(T0 + 60_000);
    expect(rateLimit(reqOf(ip), { limit: 1, windowMs: 60_000, bucket: 'test-window' }).allowed).toBe(false);
    vi.setSystemTime(T0 + 60_001);
    expect(rateLimit(reqOf(ip), { limit: 1, windowMs: 60_000, bucket: 'test-window' })).toEqual({ allowed: true, remaining: 0, resetAt: T0 + 120_001, clientIP: ip });
  });

  // With one window for every caller, the cleanup only drops records the next request would start again anyway. This
  // row holds that with it running on every request no answer changes, on either kind of count. (With windows of
  // different lengths it can change an answer: the row against main's function above holds that as it is.)
  it('with the cleanup running on every request, a named count and the shared count answer as they do without it', () => {
    const walk = (cleanup, name) => {
      vi.spyOn(Math, 'random').mockReturnValue(cleanup);
      const [a, b] = [freshIp(), freshIp()];
      const out = [];
      for (const [ip, ms, bucket] of [[a, 0], [a, 10, name], [a, 15, name], [a, 18, name], [b, 20, name], [a, 30_000], [b, 61_000, name], [a, 61_500, name], [a, 61_600], [b, 130_000, name], [a, 130_001]]) {
        vi.setSystemTime(T0 + ms);
        const r = rateLimit(reqOf(ip), { limit: 2, windowMs: 60_000, bucket });
        out.push([r.allowed, r.remaining, r.resetAt - T0]);
      }
      vi.restoreAllMocks();
      return out;
    };
    const quiet = walk(0.5, 'test-cleanup-off');
    expect(walk(0, 'test-cleanup-on')).toEqual(quiet);
    expect(quiet).toEqual([
      [true, 1, 60_000], [true, 1, 60_010], [true, 0, 60_010], [false, 0, 60_010], [true, 1, 60_020], [true, 0, 60_000],
      [true, 1, 121_000], [true, 1, 121_500], [true, 1, 121_600], [true, 1, 190_000], [true, 1, 190_001],
    ]);
  });

  it('applyRateLimit hands the name on: the 429 and its headers are the same, on the named count', () => {
    const ip = freshIp();
    for (let i = 0; i < 2; i += 1) expect(applyRateLimit(reqOf(ip), resOf(), { limit: 2, windowMs: 60_000, bucket: 'test-apply' })).toBe(false);
    const refused = resOf();
    expect(applyRateLimit(reqOf(ip), refused, { limit: 2, windowMs: 60_000, bucket: 'test-apply' })).toBe(true);
    expect([refused.statusCode, refused.body.error, refused.body.retryAfter, refused.headers['Retry-After']]).toEqual([429, 'Rate limit exceeded', 60, 60]);
    // the shared count of that address was never touched
    expect(getRateLimitStatus(reqOf(ip), { limit: 2 })).toEqual({ count: 0, remaining: 2, resetAt: T0 + 60_000 });
  });
});

describe('through the security middleware', () => {
  it('a route that passes no option is limited as before: its reads and its writes share the address\'s one count', () => {
    const ip = freshIp();
    const route = (method) => { const res = resOf(); return [applySecurityMiddleware(reqOf(ip, method), res, { rateLimit: method === 'GET' ? { limit: 30, windowMs: 60_000 } : { limit: 10, windowMs: 60_000 } }), res]; };
    for (let i = 0; i < 10; i += 1) expect(route('GET')[0], String(i)).toBe(false);
    const [handled, res] = route('POST');
    expect([handled, res.statusCode, res.body.error]).toEqual([true, 429, 'Rate limit exceeded']);
    expect(route('GET')[0]).toBe(false);
  });

  it('the middleware\'s own default (sixty a minute) and a configured middleware are the shared count too', () => {
    const ip = freshIp();
    const configured = createSecurityMiddleware({ rateLimit: { limit: 61, windowMs: 60_000 } });
    for (let i = 0; i < 60; i += 1) expect(applySecurityMiddleware(reqOf(ip), resOf()), String(i)).toBe(false);
    // the sixty-first request of that address: past the default's sixty, inside the configured sixty-one
    expect(configured(reqOf(ip), resOf())).toBe(false);
    const res = resOf();
    expect([applySecurityMiddleware(reqOf(ip), res), res.statusCode]).toEqual([true, 429]);
  });

  it('a route that names a count is limited on that count; a preflight is answered before any count', () => {
    const ip = freshIp();
    const route = (method, bucket) => { const res = resOf(); return [applySecurityMiddleware(reqOf(ip, method), res, { rateLimit: { limit: 2, windowMs: 60_000, bucket } }), res]; };
    expect([route('GET', 'test-mw-reads')[0], route('GET', 'test-mw-reads')[0], route('GET', 'test-mw-reads')[0]]).toEqual([false, false, true]);
    expect([route('POST', 'test-mw-writes')[0], route('POST', 'test-mw-writes')[0], route('POST', 'test-mw-writes')[0]]).toEqual([false, false, true]);
    const [handled, res] = route('OPTIONS', 'test-mw-writes');
    expect([handled, res.statusCode, res.ended]).toEqual([true, 200, true]);
  });
});
