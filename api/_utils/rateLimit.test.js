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
// so it is not changed). A caller that names a count is JUDGED on that count; its request is still counted in the one
// shared count first, exactly as on `main`. So "every other caller behaves exactly as today" holds in every order of
// requests, a named caller's among them, and not only while no named caller is about.
//
// These rows hold the default path three ways: by its own rules; request by request against a copy of the function as
// it stood on `main` before the option existed (`asOnMain` below), alone and with named callers mixed in; and through
// the security middleware, for a route that passes no option. The research route's own counts are held in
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

/**
 * A fixed, uneven walk with no randomness of its own: whole-number steps (Math.imul, so no bit is lost to a float), and
 * the high bits read, since the low bits of such a walk repeat every few steps.
 */
const walkOf = (seed) => {
  let s = seed >>> 0;
  return (mod) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 16) % mod; };
};

/** The walk's next gap: mostly a second or less (so limits are reached), now and then past a quarter minute or a minute. */
const gapOf = (next) => { const r = next(100); return r < 2 ? 61_000 : r < 5 ? 15_001 : [0, 1, 50, 250, 500, 1_000, 2_000][next(7)]; };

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
      const next = walkOf(17);
      const seen = { allowed: 0, refused: 0, newWindow: 0 };
      for (let i = 0; i < 1000; i += 1) {
        at += gapOf(next);
        vi.setSystemTime(at);
        const req = reqOf(ips[next(5)], next(2) ? 'GET' : 'POST');
        const opts = limits[next(5)];
        const got = rateLimit(req, opts);
        expect(got, `request ${i}, cleanup ${cleanup}`).toEqual(asOnMain(req, opts));
        seen[got.allowed ? 'allowed' : 'refused'] += 1;
        if (got.resetAt === at + (opts?.windowMs ?? 60_000) && i > 0) seen.newWindow += 1;
      }
      // the walk reached each case: requests let through, requests refused, and windows that started again
      for (const [k, v] of Object.entries(seen)) expect(v, `${k}, cleanup ${cleanup}`).toBeGreaterThan(20);
      vi.restoreAllMocks();
    }
  });

  // The ruling's sentence in full: main's function is given EVERY request as it would have seen it (a named caller's
  // too, with no name, since on main there was none), and a caller that names none must get that function's answer.
  // A named caller is answered from its own count: a second copy of main's function, given that name's requests only.
  it('with callers that name a count mixed in: a caller that names none still gets main\'s answer, request by request, and a named one its own count\'s', () => {
    for (const cleanup of [0, 0.5]) {
      vi.spyOn(Math, 'random').mockReturnValue(cleanup);
      const asOnMain = asOnMainOf();
      const [A, B] = [`test-mix-a-${cleanup}`, `test-mix-b-${cleanup}`];
      const names = [undefined, undefined, A, A, A, B];
      const own = { [A]: asOnMainOf(), [B]: asOnMainOf() };
      const ips = Array.from({ length: 5 }, freshIp);
      const limits = [{ limit: 10, windowMs: 60_000 }, { limit: 30, windowMs: 60_000 }, { limit: 3, windowMs: 15_000 }, { limit: 5 }];
      let at = T0;
      const next = walkOf(29);
      const seen = { named: 0, plain: 0, refusedPlain: 0, refusedNamed: 0 };
      for (let i = 0; i < 1500; i += 1) {
        at += gapOf(next);
        vi.setSystemTime(at);
        const req = reqOf(ips[next(5)], next(2) ? 'GET' : 'POST');
        const opts = limits[next(4)];
        const bucket = names[next(6)];
        const got = rateLimit(req, { ...opts, bucket });
        const shared = asOnMain(req, opts);
        const want = bucket ? own[bucket](req, opts) : shared;
        expect(got, `request ${i}, cleanup ${cleanup}, ${bucket ?? 'no name'}`).toEqual(want);
        seen[bucket ? 'named' : 'plain'] += 1;
        if (!got.allowed) seen[bucket ? 'refusedNamed' : 'refusedPlain'] += 1;
      }
      // the walk reached every case: both kinds of caller, and refusals of both
      for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(20);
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
  it('is judged on that count alone, per address: neither the shared count nor another name uses it up', () => {
    const ip = freshIp();
    const reads = () => rateLimit(reqOf(ip), { limit: 3, bucket: 'test-reads' });
    const writes = () => rateLimit(reqOf(ip), { limit: 3, bucket: 'test-writes' });
    // five requests that name no count take the shared count past three: a named caller is not refused for them
    for (let i = 0; i < 5; i += 1) rateLimit(reqOf(ip), { limit: 3 });
    expect([reads(), reads(), reads()].map((r) => r.remaining)).toEqual([2, 1, 0]);
    expect(reads()).toEqual({ allowed: false, remaining: 0, resetAt: T0 + 60_000, clientIP: ip });
    // the reads' count is full; the writes' has not begun
    expect([writes().remaining, writes().remaining, writes().allowed, writes().allowed]).toEqual([2, 1, true, false]);
    // the same name is one count, whoever asks and whatever limit they bring; another address has its own
    expect(rateLimit(reqOf(ip), { limit: 99, bucket: 'test-reads' }).remaining).toBe(94);
    expect(rateLimit(reqOf(freshIp()), { limit: 3, bucket: 'test-reads' }).remaining).toBe(2);
  });

  it('its request is still counted in the shared count, as it was before the option: a caller that names none sees it, refused or not', () => {
    const ip = freshIp();
    for (let i = 0; i < 4; i += 1) rateLimit(reqOf(ip), { limit: 2, bucket: 'test-seen-a' }); // two of them refused
    for (let i = 0; i < 3; i += 1) rateLimit(reqOf(ip), { limit: 10, bucket: 'test-seen-b' });
    expect(getRateLimitStatus(reqOf(ip), { limit: 10 })).toEqual({ count: 7, remaining: 3, resetAt: T0 + 60_000 });
    // the eighth, ninth and tenth requests of that address pass a route that brings ten and names none; the eleventh does not
    expect([0, 1, 2, 3].map(() => rateLimit(reqOf(ip), { limit: 10 }).allowed)).toEqual([true, true, true, false]);
    // and the named counts stand where they stood: the shared count's requests never reached them
    expect(rateLimit(reqOf(ip), { limit: 10, bucket: 'test-seen-b' }).remaining).toBe(6);
    // the shared count's window is its own: it began at the address's first request, named or not
    vi.setSystemTime(T0 + 30_000);
    const late = freshIp();
    rateLimit(reqOf(late), { limit: 5 });
    vi.setSystemTime(T0 + 50_000);
    expect(rateLimit(reqOf(late), { limit: 5, bucket: 'test-seen-a' })).toEqual({ allowed: true, remaining: 4, resetAt: T0 + 110_000, clientIP: late });
    expect(getRateLimitStatus(reqOf(late), { limit: 5 })).toEqual({ count: 2, remaining: 3, resetAt: T0 + 90_000 });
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
    // the requests that name none are judged on the shared count, which holds the named ones too
    expect(quiet).toEqual([
      [true, 1, 60_000], [true, 1, 60_010], [true, 0, 60_010], [false, 0, 60_010], [true, 1, 60_020], [false, 0, 60_000],
      [true, 1, 121_000], [true, 1, 121_500], [true, 0, 121_500], [true, 1, 190_000], [true, 1, 190_001],
    ]);
  });

  // The two cleanups are drawn apart (one chance in a hundred each). Each drops only its own count's records, and only
  // those whose minute is past.
  it('a named count\'s cleanup drops that count\'s stale records only: never a live one, never the shared count\'s', () => {
    const draws = [];
    vi.spyOn(Math, 'random').mockImplementation(() => (draws.length ? draws.shift() : 0.5));
    const name = 'test-own-sweep';
    const [x, y] = [freshIp(), freshIp()];
    // x: one request with no name at 0; two named at 50 s (its named count is full until 110 s)
    rateLimit(reqOf(x), { limit: 2 });
    vi.setSystemTime(T0 + 50_000);
    rateLimit(reqOf(x), { limit: 2, bucket: name });
    rateLimit(reqOf(x), { limit: 2, bucket: name });
    // at 61 s x's shared record is past its minute and still in the map. y's named request sweeps the named count
    // only (the shared count's draw says no, the named count's says yes)
    vi.setSystemTime(T0 + 61_000);
    draws.push(0.5, 0);
    rateLimit(reqOf(y), { limit: 2, bucket: name });
    expect(draws).toEqual([]);
    // x's named record is live and stands: its third named request in that minute is refused
    expect(rateLimit(reqOf(x), { limit: 2, bucket: name })).toMatchObject({ allowed: false, resetAt: T0 + 110_000 });

    // the other way round: a named record past its minute, and a live shared record of the same address
    const z = freshIp();
    vi.setSystemTime(T0 + 200_000);
    rateLimit(reqOf(z), { limit: 3, bucket: name });
    vi.setSystemTime(T0 + 261_000);
    for (let i = 0; i < 3; i += 1) rateLimit(reqOf(z), { limit: 3 }); // the shared count of z: a new minute, full
    vi.setSystemTime(T0 + 262_000);
    draws.push(0.5, 0);
    rateLimit(reqOf(y), { limit: 2, bucket: name }); // sweeps z's stale named record
    expect(draws).toEqual([]);
    // z's shared record is live and stands: its fourth request with no name is refused
    expect(rateLimit(reqOf(z), { limit: 3 })).toMatchObject({ allowed: false, resetAt: T0 + 321_000 });
    // and z's named count starts again, as it would have with no sweep
    expect(rateLimit(reqOf(z), { limit: 3, bucket: name })).toMatchObject({ allowed: true, remaining: 2, resetAt: T0 + 322_000 });
  });

  it('applyRateLimit hands the name on: the 429 and its headers are the same, on the named count', () => {
    const ip = freshIp();
    // two requests that name none come first: judged on the shared count, the next request with a limit of two would be refused
    for (let i = 0; i < 2; i += 1) rateLimit(reqOf(ip), { limit: 9 });
    const first = resOf();
    expect(applyRateLimit(reqOf(ip), first, { limit: 2, windowMs: 60_000, bucket: 'test-apply' })).toBe(false);
    expect(first.headers).toEqual({ 'X-RateLimit-Limit': 2, 'X-RateLimit-Remaining': 1, 'X-RateLimit-Reset': Math.ceil((T0 + 60_000) / 1000) });
    expect(applyRateLimit(reqOf(ip), resOf(), { limit: 2, windowMs: 60_000, bucket: 'test-apply' })).toBe(false);
    const refused = resOf();
    expect(applyRateLimit(reqOf(ip), refused, { limit: 2, windowMs: 60_000, bucket: 'test-apply' })).toBe(true);
    expect([refused.statusCode, refused.body.error, refused.body.retryAfter, refused.headers['Retry-After']]).toEqual([429, 'Rate limit exceeded', 60, 60]);
    // the shared count of that address holds all five, as it would have before the option
    expect(getRateLimitStatus(reqOf(ip), { limit: 2 })).toEqual({ count: 5, remaining: 0, resetAt: T0 + 60_000 });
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
    // a route that passes no option sees those six requests in the address's shared count, as before (the preflight
    // was never counted): its own first request is the seventh
    const plain = resOf();
    expect(applySecurityMiddleware(reqOf(ip), plain, { rateLimit: { limit: 7, windowMs: 60_000 } })).toBe(false);
    expect(plain.headers['X-RateLimit-Remaining']).toBe(0);
    expect(applySecurityMiddleware(reqOf(ip), resOf(), { rateLimit: { limit: 7, windowMs: 60_000 } })).toBe(true);
  });
});
