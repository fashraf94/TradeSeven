// api/_utils/sharedResearch/gate.addressLimit.test.js
//
// THE RESEARCH ROUTE'S GATE IN FRONT OF THE REAL LIMITER BY INTERNET ADDRESS (plans from a direction, the follow-up of
// 23 Dec 2026). gate.test.js doubles the security middleware; here it is the real one, with the real limiter behind it,
// so these rows count what an address is let through.
//
// The founder's ruling of 23 Dec 2026, on the address limit: "For the research route's requests only (everything that
// goes through `gateSharedResearchRoute`), an internet address's reads and its writes each keep their own count. The
// figures do not change: ten writes and thirty reads a minute." "A test with the screen's rhythm: a read every five
// seconds and eight "next step" requests a minute, for three minutes, with no refusal. And a test that the eleventh
// write in a minute and the thirty-first read are still refused." "The per-player limiter is not touched."
//
// Before the ruling the limiter kept one count for an address, whatever the request: with the screen's rhythm the
// first ten requests of a minute, of any kind, used up the writes' ten, and four of a minute's eight "next step"
// requests were refused.
//
// "Every other caller of the limiter behaves exactly as today": a research request is JUDGED on its own count (reads or
// writes), and is still ADDED to the one count every other route reads for that address, as it always was. The last
// rows hold that against main's limiter, request by request.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const state = vi.hoisted(() => ({ mode: 'on', ideaOn: new Set(), user: { uid: 'u1' } }));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
}));
vi.mock('../callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => false }));
vi.mock('../hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => state.ideaOn.has(uid) }));
vi.mock('../authMiddleware.js', () => ({ requireAuth: async () => state.user }));

const { gateSharedResearchRoute, RATE_LIMITS, ADDRESS_COUNTS, resetUidRateLimits } = await import('./gate.js');
const { rateLimit } = await import('../rateLimit.js');
const { applySecurityMiddleware } = await import('../security.js');

const T0 = Date.parse('2026-12-23T15:00:00.000Z');
let n = 0;
/** An address no other row has used: the limiter's counts live for the whole file. */
const freshIp = () => { n += 1; return `198.51.100.${n}`; };
const resOf = () => {
  const r = { statusCode: null, body: null, headers: {} };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r;
  return r;
};
/** One request through the gate, as `uid`, from `ip`. `[let in, status, the body's error]`. */
async function send(ip, method, { uid = 'u1', query = {}, body = undefined } = {}) {
  state.user = { uid };
  const res = resOf();
  const out = await gateSharedResearchRoute({ method, headers: { 'x-forwarded-for': ip }, query, body }, res);
  return [out !== null, res.statusCode, res.body?.error ?? null, res];
}
const readRun = (ip, opts) => send(ip, 'GET', { query: { runId: 'run-1' }, ...opts });
const readTab = (ip, opts) => send(ip, 'GET', { query: { list: 'plans' }, ...opts });
const nextStep = (ip, opts) => send(ip, 'POST', { body: { action: 'run', op: 'advance', runId: 'run-1' }, ...opts });
const IN = [true, null, null];
const BY_ADDRESS = [false, 429, 'Rate limit exceeded'];
const BY_PLAYER = [false, 429, 'rate_limited'];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  Object.assign(state, { mode: 'on', ideaOn: new Set(['u1', 'u2', 'u3', 'u4']), user: { uid: 'u1' } });
  resetUidRateLimits();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the figures, and the two counts the gate names', () => {
  it('ten writes and thirty reads a minute, unchanged; an address\'s reads and its writes each have a count of their own', () => {
    expect(RATE_LIMITS).toEqual({ GET: { limit: 30, windowMs: 60_000 }, POST: { limit: 10, windowMs: 60_000 } });
    expect(ADDRESS_COUNTS).toEqual({ GET: 'shared-research-reads', POST: 'shared-research-writes' });
    expect(ADDRESS_COUNTS.GET).not.toBe(ADDRESS_COUNTS.POST);
    expect(Object.isFrozen(ADDRESS_COUNTS)).toBe(true);
  });
});

describe('the screen\'s rhythm', () => {
  it('a read of the run every five seconds and eight "next step" requests a minute, for three minutes: no refusal', async () => {
    const ip = freshIp();
    const events = [];
    for (let ms = 0; ms < 180_000; ms += 5_000) events.push([ms, 'read']);
    for (let ms = 0; ms < 180_000; ms += 7_500) events.push([ms, 'step']);
    events.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
    expect([events.filter((e) => e[1] === 'read').length, events.filter((e) => e[1] === 'step').length]).toEqual([36, 24]);
    const refused = [];
    for (const [ms, kind] of events) {
      vi.setSystemTime(T0 + ms);
      const [inside, status, error] = await (kind === 'read' ? readRun(ip) : nextStep(ip));
      if (!inside) refused.push([ms, kind, status, error]);
    }
    expect(refused).toEqual([]);
  });

  it('with the whole tab read as well (on opening, after the start, when the run ends) and the start itself: still no refusal', async () => {
    const ip = freshIp();
    const events = [[0, 'tab'], [100, 'start'], [200, 'tab']];
    for (let ms = 1_000; ms < 180_000; ms += 5_000) events.push([ms, 'read']);
    for (let ms = 1_000; ms < 180_000; ms += 7_500) events.push([ms, 'step']);
    events.push([179_900, 'tab']);
    events.sort((a, b) => a[0] - b[0]);
    const refused = [];
    for (const [ms, kind] of events) {
      vi.setSystemTime(T0 + ms);
      const sent = kind === 'read' ? readRun(ip) : kind === 'tab' ? readTab(ip) : kind === 'start' ? send(ip, 'POST', { body: { action: 'run', op: 'start' } }) : nextStep(ip);
      const [inside, status, error] = await sent;
      if (!inside) refused.push([ms, kind, status, error]);
    }
    expect(refused).toEqual([]);
  });
});

describe('the limits still hold, by address', () => {
  // two players at one address, so that the per-player limiter (ten writes, thirty reads each) is not what refuses
  it('the eleventh write of an address in a minute is refused, by the address limiter, with its wait in seconds', async () => {
    const ip = freshIp();
    for (let i = 0; i < 10; i += 1) expect(await nextStep(ip, { uid: i % 2 ? 'u1' : 'u2' }).then((r) => r.slice(0, 3)), String(i)).toEqual(IN);
    vi.setSystemTime(T0 + 20_000);
    const [inside, status, error, res] = await nextStep(ip, { uid: 'u3' });
    expect([inside, status, error]).toEqual(BY_ADDRESS);
    expect([res.body.retryAfter, res.headers['Retry-After'], res.headers['X-RateLimit-Limit'], res.headers['X-RateLimit-Remaining']]).toEqual([40, 40, 10, 0]);
    // a minute after the first write the count starts again
    vi.setSystemTime(T0 + 60_001);
    expect((await nextStep(ip, { uid: 'u3' })).slice(0, 3)).toEqual(IN);
  });

  it('the thirty-first read of an address in a minute is refused, by the address limiter', async () => {
    const ip = freshIp();
    for (let i = 0; i < 30; i += 1) expect(await readRun(ip, { uid: i % 2 ? 'u1' : 'u2' }).then((r) => r.slice(0, 3)), String(i)).toEqual(IN);
    const [inside, status, error, res] = await readTab(ip, { uid: 'u3' });
    expect([inside, status, error]).toEqual(BY_ADDRESS);
    expect([res.headers['X-RateLimit-Limit'], res.headers['X-RateLimit-Remaining']]).toEqual([30, 0]);
  });

  it('an address\'s reads never use up its writes, and its writes never use up its reads', async () => {
    const ip = freshIp();
    // thirty reads first: every one of the ten writes still passes, and the eleventh is refused
    for (let i = 0; i < 30; i += 1) await readRun(ip, { uid: i % 2 ? 'u1' : 'u2' });
    for (let i = 0; i < 10; i += 1) expect((await nextStep(ip, { uid: i % 2 ? 'u3' : 'u4' })).slice(0, 3), String(i)).toEqual(IN);
    expect((await nextStep(ip, { uid: 'u3' })).slice(0, 3)).toEqual(BY_ADDRESS);
    // and the other way round, from another address
    const other = freshIp();
    for (let i = 0; i < 10; i += 1) await nextStep(other, { uid: i % 2 ? 'u1' : 'u2' });
    for (let i = 0; i < 30; i += 1) expect((await readRun(other, { uid: i % 2 ? 'u3' : 'u4' })).slice(0, 3), String(i)).toEqual(IN);
    expect((await readRun(other, { uid: 'u3' })).slice(0, 3)).toEqual(BY_ADDRESS);
  });

  it('every kind of read shares the reads\' count, every kind of write the writes\'; another address is not touched', async () => {
    const ip = freshIp();
    // the tab's read, the run's read and the older lists are all reads
    const reads = [() => readTab(ip), () => readRun(ip), () => send(ip, 'GET', { query: { list: 'open' } })];
    for (let i = 0; i < 30; i += 1) expect((await reads[i % 3]())[0], String(i)).toBe(true);
    expect((await readRun(ip, { uid: 'u2' })).slice(0, 3)).toEqual(BY_ADDRESS);
    // a start, a "next step", the older form's requests and any other method are all writes
    const writes = [
      () => send(ip, 'POST', { uid: 'u2', body: { action: 'run', op: 'start' } }), () => nextStep(ip, { uid: 'u3' }),
      () => send(ip, 'POST', { uid: 'u4', body: { action: 'form' } }), () => send(ip, 'DELETE', { uid: 'u2' }), () => send(ip, 'PUT', { uid: 'u3' }),
    ];
    const answers = [];
    for (let i = 0; i < 11; i += 1) answers.push((await writes[i % 5]())[1]);
    // DELETE and PUT are counted as writes and then refused as methods (405); the eleventh write is the address's 429
    expect(answers).toEqual([null, null, null, 405, 405, null, null, null, 405, 405, 429]);
    expect((await nextStep(freshIp())).slice(0, 3)).toEqual(IN);
  });
});

describe('what is not changed', () => {
  it('the per-player limiter: a player\'s eleventh write in a minute is refused by it, from whatever address, with its own code', async () => {
    // eleven writes of one player from eleven addresses: no address is near its ten
    for (let i = 0; i < 10; i += 1) expect((await nextStep(freshIp())).slice(0, 3), String(i)).toEqual(IN);
    expect((await nextStep(freshIp())).slice(0, 3)).toEqual(BY_PLAYER);
    // that player's reads have their own thirty
    for (let i = 0; i < 30; i += 1) expect((await readRun(freshIp()))[0], String(i)).toBe(true);
    expect((await readRun(freshIp())).slice(0, 3)).toEqual(BY_PLAYER);
  });

  it('the address limiter still stands in front: a refused request reaches neither the sign-in check nor the player\'s count', async () => {
    const ip = freshIp();
    for (let i = 0; i < 10; i += 1) await nextStep(ip, { uid: 'u2' });
    // u1 has sent nothing; its eleven requests from the full address are all refused by the address, and none is counted against u1
    for (let i = 0; i < 11; i += 1) expect((await nextStep(ip, { uid: 'u1' })).slice(0, 3), String(i)).toEqual(BY_ADDRESS);
    for (let i = 0; i < 10; i += 1) expect((await nextStep(freshIp(), { uid: 'u1' })).slice(0, 3), String(i)).toEqual(IN);
  });

  it('another route\'s requests never use up the research route\'s counts', async () => {
    const ip = freshIp();
    // another route (no option) takes the address's shared count past the research route's ten and thirty
    const other = () => applySecurityMiddleware({ method: 'POST', headers: { 'x-forwarded-for': ip } }, resOf(), { rateLimit: { limit: 60, windowMs: 60_000 } });
    for (let i = 0; i < 35; i += 1) expect(other(), String(i)).toBe(false);
    // the research route is not refused for it: its own ten writes and thirty reads are whole
    for (let i = 0; i < 10; i += 1) expect((await nextStep(ip, { uid: i % 2 ? 'u1' : 'u2' })).slice(0, 3), String(i)).toEqual(IN);
    expect((await nextStep(ip, { uid: 'u3' })).slice(0, 3)).toEqual(BY_ADDRESS);
    for (let i = 0; i < 30; i += 1) expect((await readRun(ip, { uid: i % 2 ? 'u3' : 'u4' })).slice(0, 3), String(i)).toEqual(IN);
    expect((await readRun(ip, { uid: 'u1' })).slice(0, 3)).toEqual(BY_ADDRESS);
  });

  // "Every other caller of the limiter behaves exactly as today." Today a research request adds one to the count every
  // route reads for that address. It still does: a route that names no count is refused exactly when it was.
  it('the research route\'s requests are still counted in the count every other route reads, refused or not, as they were', async () => {
    const ip = freshIp();
    for (let i = 0; i < 11; i += 1) await nextStep(ip, { uid: i % 2 ? 'u1' : 'u2' }); // the eleventh refused
    for (let i = 0; i < 4; i += 1) await readRun(ip, { uid: 'u3' });
    // fifteen research requests: another route's first request from that address is the sixteenth in the shared count
    expect(rateLimit({ headers: { 'x-forwarded-for': ip } }, { limit: 60 }).remaining).toBe(44);
    const small = resOf();
    expect(applySecurityMiddleware({ method: 'POST', headers: { 'x-forwarded-for': ip } }, small, { rateLimit: { limit: 10, windowMs: 60_000 } })).toBe(true);
    expect([small.statusCode, small.body.error]).toEqual([429, 'Rate limit exceeded']);
  });

  it('another route gets the answers main\'s limiter gave it, request by request, with the research route\'s requests mixed in', async () => {
    // main's limiter (commit 1400330f1): one count for an address, whatever the request, each judged by its own limit
    const main = new Map();
    const asOnMain = (ip, { limit, windowMs }) => {
      const now = Date.now();
      let record = main.get(ip);
      if (!record || record.windowStart < now - windowMs) record = { windowStart: now, count: 0 };
      record.count += 1;
      main.set(ip, record);
      return { blocked: record.count > limit, remaining: Math.max(0, limit - record.count) };
    };
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const ips = [freshIp(), freshIp(), freshIp()];
    const OTHER = { limit: 8, windowMs: 60_000 };
    let at = T0;
    // a fixed, uneven walk with no randomness of its own (whole-number steps, the high bits read)
    let s = 41;
    const next = (mod) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 16) % mod; };
    const seen = { other: 0, otherBlocked: 0, otherLetIn: 0, research: 0 };
    for (let i = 0; i < 600; i += 1) {
      at += next(100) < 3 ? 61_000 : [0, 200, 500, 1_500, 2_500, 5_000][next(6)];
      vi.setSystemTime(at);
      const ip = ips[next(3)];
      const kind = ['read', 'read', 'step', 'other', 'other'][next(5)];
      if (kind === 'other') {
        const res = resOf();
        const blocked = applySecurityMiddleware({ method: 'POST', headers: { 'x-forwarded-for': ip } }, res, { rateLimit: OTHER });
        expect({ blocked, remaining: res.headers['X-RateLimit-Remaining'] }, `request ${i}`).toEqual(asOnMain(ip, OTHER));
        seen.other += 1;
        seen[blocked ? 'otherBlocked' : 'otherLetIn'] += 1;
      } else {
        // on main the gate handed the limiter the method's figures and no name
        resetUidRateLimits();
        await (kind === 'read' ? readRun(ip) : nextStep(ip));
        asOnMain(ip, kind === 'read' ? RATE_LIMITS.GET : RATE_LIMITS.POST);
        seen.research += 1;
      }
    }
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(20);
    vi.restoreAllMocks();
  });

  it('with the switch off the gate still answers 404 after the address limiter, which counts the request', async () => {
    state.mode = 'off';
    const ip = freshIp();
    for (let i = 0; i < 10; i += 1) expect((await nextStep(ip)).slice(0, 3)).toEqual([false, 404, 'disabled']);
    expect((await nextStep(ip)).slice(0, 3)).toEqual(BY_ADDRESS);
  });
});
