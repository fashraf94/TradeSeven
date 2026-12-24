// api/cron/schedulerGuard.everyHandler.test.js
//
// THE SCHEDULER GUARD ON EVERY HANDLER (row F, Dec 2026), at run time. Every handler on THE LIST
// (api/_utils/__fixtures__/scheduledJobHandlers.js) is called, on GET and on POST, with each credential the one
// meaning refuses — the x-vercel-cron header alone, "Bearer undefined" with no secret, "Bearer " with an empty one, a
// blank secret sent exactly, a wrong or lower-case bearer, the x-admin-secret header, ?secret= and ?testMode=true —
// and must answer 401 { error: 'Unauthorized' } before any work. Then with the bearer, it must get past the guard. Every
// other method (PUT, PATCH, DELETE, HEAD, OPTIONS, and GET or POST where the handler serves only one) gets the same
// refused credentials and must answer 401, 405 or a bodiless preflight, before any work.
//
// "Work" is anything that costs or writes: a Firestore handle (getFirestore is a fake that counts and throws), an
// outside request (fetch counts and throws) or a model call (the Anthropic client counts and throws). Nothing leaves
// the process and nothing is spent. The handlers that answer 405 to a method before their guard are called only on
// the method they serve; activate-training-pod is called with ?nextArc=1, past its dark gate. The rate limiter some
// handlers run first is real: each call comes from its own made-up address, so it never answers for the guard.
//
// The clock is pinned (session 2 review, L3-3): Date reads a fixed weekday instant, so what an admitted call does does
// not depend on the day the suite runs. Unpinned, the count of admitted calls that started work moved with the wall
// clock (a holiday, a weekend, a time window) and fell below its floor on 25 Dec 2026, when eight fantasytimes
// handlers answer "Market holiday" before any work. Only Date is faked; timers stay real.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GUARDED_HANDLERS } from '../_utils/__fixtures__/scheduledJobHandlers.js';
import { CRON_TEST_SECRET } from '../_utils/__fixtures__/cronAuth.js';

const reached = vi.hoisted(() => ({ firestore: 0, model: 0 }));
vi.mock('firebase-admin/app', async (importOriginal) => ({
  ...(await importOriginal()),
  getApps: () => [{}],
  initializeApp: () => ({}),
  cert: () => ({}),
}));
vi.mock('firebase-admin/firestore', async (importOriginal) => ({
  ...(await importOriginal()),
  getFirestore: () => { reached.firestore += 1; throw new Error('PAST_THE_GATE'); },
}));
vi.mock('@anthropic-ai/sdk', () => {
  const refuse = async () => { reached.model += 1; throw new Error('NO_MODEL_CALL_IN_TESTS'); };
  class Anthropic {
    constructor() {
      this.messages = { create: refuse, countTokens: refuse, batches: { create: refuse, retrieve: refuse, results: refuse, list: refuse } };
      this.beta = { messages: this.messages };
    }
  }
  return { default: Anthropic, Anthropic };
});

const REPO = resolve(import.meta.dirname, '../..');
const load = (file) => import(pathToFileURL(resolve(REPO, file)).href);

let fetchSpy;
let address = 0;
/** For the anti-vacuous row: what each admitted call did, by handler and method. */
const admittedDid = new Map();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(PINNED_NOW);
  reached.firestore = 0;
  reached.model = 0;
  fetchSpy = vi.fn(async (url) => { throw new Error(`no outside call in tests: ${url}`); });
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubEnv('CRON_SECRET', CRON_TEST_SECRET);
  for (const name of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'ADMIN_SECRET']) vi.stubEnv(name, '');
  for (const name of ['EODHD_API_KEY', 'PERPLEXITY_API_KEY', 'CLAUDE_API_KEY', 'ANTHROPIC_API_KEY', 'EXA_API_KEY']) vi.stubEnv(name, 'not-a-real-key');
  for (const m of ['log', 'warn', 'error', 'info', 'debug']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const workStarted = () => reached.firestore > 0 || reached.model > 0 || fetchSpy.mock.calls.length > 0;
/** The errors the counters throw: a throw past the guard is admitted only when it is one of them. */
const WORK_SENTINEL = /PAST_THE_GATE|NO_MODEL_CALL_IN_TESTS|no outside call in tests/;
/** A fixed weekday instant: Monday 21 Dec 2026, 11:50 AM Central, the market open. */
const PINNED_NOW = Date.parse('2026-12-21T17:50:00Z');

/** One call, as Vercel would make it; the answer, or the error thrown past the handler. */
async function call(handler, { method, headers = {}, query = {}, body = {} }) {
  address += 1;
  const ip = `10.${(address >> 16) & 255}.${(address >> 8) & 255}.${address & 255}`;
  const req = { method, headers: { 'x-forwarded-for': ip, ...headers }, query, body, url: '/api/x', socket: { remoteAddress: ip } };
  const captured = {};
  const res = {
    status(code) { captured.code = code; return this; },
    json(payload) { captured.body = payload; return this; },
    send(payload) { captured.body = payload; return this; },
    end() { return this; },
    setHeader() { return this; },
    getHeader() { return undefined; },
  };
  try {
    await handler(req, res);
  } catch (err) {
    captured.thrown = err?.message;
  }
  return captured;
}

// Each refused credential: the stored secret (undefined = not set), the headers, the query.
const REFUSED = [
  ['the x-vercel-cron header alone (secret set)', CRON_TEST_SECRET, { 'x-vercel-cron': '1' }, {}],
  ['the x-vercel-cron header alone (secret not set)', undefined, { 'x-vercel-cron': '1' }, {}],
  ['the header with a wrong bearer', CRON_TEST_SECRET, { 'x-vercel-cron': '1', authorization: 'Bearer wrong-secret' }, {}],
  ['"Bearer undefined" with no secret', undefined, { authorization: 'Bearer undefined' }, {}],
  ['"Bearer undefined" plus the header, with no secret', undefined, { authorization: 'Bearer undefined', 'x-vercel-cron': '1' }, {}],
  ['"Bearer " with an empty secret', '', { authorization: 'Bearer ' }, {}],
  ['a blank secret sent exactly', '   ', { authorization: 'Bearer    ' }, {}],
  ['a wrong secret', CRON_TEST_SECRET, { authorization: 'Bearer wrong-secret' }, {}],
  ['a lower-case "bearer"', CRON_TEST_SECRET, { authorization: `bearer ${CRON_TEST_SECRET}` }, {}],
  ['the x-admin-secret header with the secret', CRON_TEST_SECRET, { 'x-admin-secret': CRON_TEST_SECRET }, {}],
  ['?secret=<secret>', CRON_TEST_SECRET, {}, { secret: CRON_TEST_SECRET }],
  ['?testMode=true&force=true with the header', CRON_TEST_SECRET, { 'x-vercel-cron': '1' }, { testMode: 'true', force: 'true' }],
  ['nothing at all', CRON_TEST_SECRET, {}, {}],
];

describe.each(GUARDED_HANDLERS)('$file', (entry) => {
  const methods = entry.methods ?? ['GET', 'POST'];

  it(`refuses every credential but the bearer (${methods.join(' and ')}), with 401 and before any work`, async () => {
    const handler = (await load(entry.file)).default;
    const wrong = [];
    for (const method of methods) {
      for (const [name, secret, headers, query] of REFUSED) {
        vi.stubEnv('CRON_SECRET', secret);
        const r = await call(handler, { method, headers, query: { ...(entry.query ?? {}), ...query } });
        if (r.code !== 401 || JSON.stringify(r.body) !== '{"error":"Unauthorized"}' || workStarted()) {
          wrong.push(`${method} ${name}: ${JSON.stringify(r)} work=${workStarted()}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);

  // Past the guard, a call must end in work or in an answer of its own; a throw that is not one of the counters'
  // sentinels (a TypeError, a name left undefined) or a 5xx with no work started is a handler broken past its guard
  // (session 2 review, L3-3). The counters are reset per call, so a POST never inherits its GET's work.
  it(`admits the bearer (${methods.join(' and ')})`, async () => {
    const handler = (await load(entry.file)).default;
    const problems = [];
    for (const method of methods) {
      reached.firestore = 0;
      reached.model = 0;
      fetchSpy.mockClear();
      const r = await call(handler, { method, headers: { authorization: `Bearer ${CRON_TEST_SECRET}` }, query: { ...(entry.query ?? {}) } });
      if (r.code === 401 && JSON.stringify(r.body) === '{"error":"Unauthorized"}') problems.push(`${method}: refused: ${JSON.stringify(r)}`);
      if (r.code === undefined && r.thrown === undefined) problems.push(`${method}: neither an answer nor a throw`);
      if (r.thrown !== undefined && !WORK_SENTINEL.test(r.thrown)) problems.push(`${method}: a throw past the guard that is not a work sentinel: ${r.thrown}`);
      if (r.code >= 500 && !workStarted()) problems.push(`${method}: a ${r.code} before any work: ${JSON.stringify(r.body)}`);
      admittedDid.set(`${entry.file} ${method}`, workStarted() ? 'work' : `answer ${r.code}`);
    }
    expect(problems).toEqual([]);
  }, 120_000);

  // Every method the handler does not serve (the others of GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), with each
  // refused credential: a 401 { error: 'Unauthorized' } from the guard, a 405 from a method gate before it, or, for
  // OPTIONS only, a bodiless 200 preflight, and never any work. A branch planted before the guard for a method the
  // rows above never send is caught here, whatever its source looks like (session 2 review, L4-1).
  const OTHER_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].filter((m) => !methods.includes(m));
  it(`answers every other method (${OTHER_METHODS.join(', ')}) with 401, 405 or a preflight, and before any work`, async () => {
    const handler = (await load(entry.file)).default;
    const wrong = workStarted() ? ['loading the handler started work'] : [];
    for (const method of OTHER_METHODS) {
      for (const [name, secret, headers, query] of REFUSED) {
        vi.stubEnv('CRON_SECRET', secret);
        reached.firestore = 0;
        reached.model = 0;
        fetchSpy.mockClear();
        const r = await call(handler, { method, headers, query: { ...(entry.query ?? {}), ...query } });
        const refused = r.code === 401 && JSON.stringify(r.body) === '{"error":"Unauthorized"}';
        const wrongMethod = r.code === 405;
        const preflight = method === 'OPTIONS' && r.code === 200 && r.body === undefined;
        if (!(refused || wrongMethod || preflight) || r.thrown !== undefined || workStarted()) {
          wrong.push(`${method} ${name}: ${JSON.stringify(r)} work=${workStarted()}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

describe('the matrix covers THE LIST, and its "no work" is not vacuous', () => {
  it('has every listed handler, and the list has 58', () => {
    expect(GUARDED_HANDLERS).toHaveLength(58); // 56 → 57: the check on a followed plan (api/cron/plan-check.js, beta task 3.2); 57 → 58: the job that finishes a run of plans from a direction (api/cron/direction-plans-job.js, session 3)
  });
  // The refusal rows say "before any work"; that means something only if the same counters see work once a call is
  // admitted. Every admitted call either started work (a Firestore handle, a request, a model call) or answered on its
  // own before any (a switch that is off: { skipped: true }); most started work.
  it('the counters see work on admitted calls', () => {
    const calls = GUARDED_HANDLERS.flatMap((e) => (e.methods ?? ['GET', 'POST']).map((m) => `${e.file} ${m}`));
    expect(calls.filter((k) => !admittedDid.has(k)), 'an admission row that did not run').toEqual([]);
    const worked = calls.filter((k) => admittedDid.get(k) === 'work');
    // At the pinned instant, with the list's 58 handlers (24 Dec 2026), 77 of the 112 admitted calls start work (counted
    // per call); the other 35 answer first: a switch that is off or a time window (200: 14 calls), a missing parameter
    // (400: 14), a method served only after the guard (405: 7).
    // The floor proves the counters are wired; the admission rows above check each call.
    expect(worked.length).toBeGreaterThanOrEqual(60);
  });
});
