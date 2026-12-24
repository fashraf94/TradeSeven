// api/cron/plan-check.test.js
//
// Beta task 3.2, session 2 — the nightly job's file: the one guard, the switch, the wiring (what it hands the run), its
// schedule, and that no failure carries the vendor key. The run is run.test.js's; the switch off on the real graph is the
// dark test's. The last block runs the real run through the handler, on the store's double, with the real gate.

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CRON_TEST_SECRET, cronHeaders } from '../_utils/__fixtures__/cronAuth.js';

const state = vi.hoisted(() => ({ on: true, handles: 0, db: { made: 'up' }, runs: [], answer: null, throws: null, real: false, turns: [], searches: [] }));
vi.mock('../../src/config/planCheckFlags.js', () => ({ get PLAN_CHECK_ENABLED() { return state.on; } }));
vi.mock('../../src/config/sharedResearchFlags.js', async (importOriginal) => ({ ...(await importOriginal()), SHARED_RESEARCH_MODE: 'allowlist', SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => { state.handles += 1; return state.db; } }));
vi.mock('../_utils/planChecks/run.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, runPlanChecks: async (p) => { state.runs.push(p); if (state.real) return real.runPlanChecks(p); if (state.throws) throw state.throws; return state.answer; } };
});
// the form's model turn and its one search: never the real ones here (each would make a paid request)
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({ ...(await importOriginal()), runTurn: async (args) => { state.turns.push(args); return { ok: false, reason: 'the_row_made_no_call' }; } }));
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => ({ ...(await importOriginal()), retrieve: async (args) => { state.searches.push(args); return { error: 'the_row_made_no_search' }; } }));

const { default: handler, config } = await import('./plan-check.js');
const { researchFormAdmissionOf } = await import('../_utils/sharedResearch/gate.js');
const { RUN_SCHEDULE } = await import('../_utils/planWakes/model.js');
const { CHECK_RUN_SCHEDULE } = await import('../_utils/planChecks/night.js');
const { RUN_BUDGET_MS } = await import('../_utils/planChecks/run.js');
const { NIGHT, MORNING, planOfNight, seedOf, checkDbOf, vendorOf } = await import('../_utils/planChecks/__fixtures__/checkNight.js');

const KEY = 'sk-planted-vendor-key-7730';
const VERCEL = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
const ANSWER = { ok: true, night: NIGHT, nightState: 'complete', woken: 0, started: 0 };
let printed;
async function call(headers = cronHeaders()) {
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  await handler({ method: 'GET', headers }, r);
  return r;
}
beforeEach(() => {
  Object.assign(state, { on: true, handles: 0, db: { made: 'up' }, runs: [], answer: { ...ANSWER }, throws: null, real: false, turns: [], searches: [] });
  vi.stubEnv('CRON_SECRET', CRON_TEST_SECRET);
  vi.stubEnv('EODHD_API_KEY', KEY);
  printed = ['log', 'error', 'warn', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const lines = () => printed.flatMap((s) => s.mock.calls);

describe('auth and the switch', () => {
  it.each([['no header', {}], ['the vercel-cron header alone', { 'x-vercel-cron': '1' }], ['a wrong secret', { authorization: 'Bearer wrong' }]])('%s: 401, no handle, no run', async (_, headers) => {
    const r = await call(headers);
    expect([r.statusCode, r.body, state.handles, state.runs]).toEqual([401, { error: 'Unauthorized' }, 0, []]);
  });
  it.each([[false], ['true'], [1], [undefined], [null]])('the switch %j is off: exactly { skipped: true }, no handle, no run (only a literal true is on)', async (flag) => {
    state.on = flag;
    const r = await call();
    expect([r.statusCode, r.body, state.handles, state.runs, lines()]).toEqual([200, { skipped: true }, 0, [], []]);
  });
  it('the switch is asked after the guard: a call without the secret is refused whatever the switch says', async () => {
    state.on = false;
    expect((await call({})).statusCode).toBe(401);
  });
  it('up to 300 seconds, and the run\'s own budget leaves room inside it', () => {
    expect(config).toEqual({ maxDuration: 300 });
    expect(RUN_BUDGET_MS).toBeLessThan(config.maxDuration * 1000);
  });
});

describe('what the handler hands the run', () => {
  it('the database, a clock, the time it started, a new id each run, the vendor key, the network, the form\'s admission check, the form\'s model turn and its one search', async () => {
    const fetched = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetched);
    vi.useFakeTimers({ now: MORNING, toFake: ['Date'] });
    await call();
    await call();
    expect(state.handles).toBe(2);
    const [a, b] = state.runs;
    expect(Object.keys(a).sort()).toEqual(['admissionOf', 'apiKey', 'db', 'fetchImpl', 'handlerStartMs', 'now', 'runId', 'search', 'turn']);
    expect(a.db).toBe(state.db);
    expect([a.handlerStartMs, a.now()]).toEqual([MORNING, MORNING]);
    expect(a.runId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(b.runId).not.toBe(a.runId);
    expect(a.apiKey).toBe(KEY);
    expect(a.admissionOf).toBe(researchFormAdmissionOf);
    // the network is the platform's own fetch, reached only when the run asks
    expect(fetched).not.toHaveBeenCalled();
    await a.fetchImpl('https://example.invalid/x', { method: 'GET' });
    expect(fetched.mock.calls).toEqual([['https://example.invalid/x', { method: 'GET' }]]);
    // the model turn and the search are the form's own, handed their arguments as they are
    const turnArgs = { kind: 'step', system: 's', user: 'u' };
    expect(await a.turn(turnArgs)).toEqual({ ok: false, reason: 'the_row_made_no_call' });
    expect(state.turns).toEqual([turnArgs]);
    const searchArgs = { question: 'q', symbols: ['DE'] };
    expect(await a.search(searchArgs)).toEqual({ error: 'the_row_made_no_search' });
    expect(state.searches).toEqual([searchArgs]);
  });

  it('with no vendor key in the environment the run is handed none: the reads are then said as not read, by the run', async () => {
    vi.stubEnv('EODHD_API_KEY', '');
    await call();
    expect(state.runs[0].apiKey).toBe('');
  });
});

describe('the answer', () => {
  it('a run\'s answer is answered as it is, 200, and logged once', async () => {
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([200, ANSWER]);
    expect(lines()).toEqual([['[planCheck] run', JSON.stringify(ANSWER)]]);
  });
  it('a night the run refused is 500, with its code, logged as an error', async () => {
    state.answer = { ok: false, code: 'calendar_gap' };
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { ok: false, code: 'calendar_gap' }]);
    expect(printed[1].mock.calls).toEqual([['[planCheck] the night was refused', '{"ok":false,"code":"calendar_gap"}']]);
  });
  it('a run that throws is 500 with the error\'s name and numeric code only: never its message, which can carry the key', async () => {
    state.throws = Object.assign(new Error(`request to https://eodhd.com/api/news?api_token=${KEY} failed`), { code: 9 });
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'plan_check_failed', name: 'Error', code: 9 }]);
    expect(lines()).toEqual([['[planCheck] run failed', '{"name":"Error","code":9}']]);
    expect(JSON.stringify([lines(), r.body])).not.toContain(KEY);
    // a code that is not a number is not answered
    state.throws = Object.assign(new TypeError(`bad ${KEY}`), { code: `E_${KEY}` });
    const s = await call();
    expect(s.body).toEqual({ error: 'plan_check_failed', name: 'TypeError', code: null });
    expect(JSON.stringify([lines(), s.body])).not.toContain(KEY);
  });
});

describe('the schedule', () => {
  const entries = VERCEL.crons.filter((c) => c.path === '/api/cron/plan-check');

  it('one entry: every five minutes of the 13:00 hour UTC, Tuesday to Saturday, as the night script counts its runs', () => {
    expect(entries).toEqual([{ path: '/api/cron/plan-check', schedule: '*/5 13 * * 2-6' }]);
    const [minutes, hour, , , days] = entries[0].schedule.split(' ');
    expect(minutes).toBe(`*/${CHECK_RUN_SCHEDULE.everyMinutes}`);
    expect(Number(hour)).toBe(CHECK_RUN_SCHEDULE.hour);
    expect(days).toBe(`${CHECK_RUN_SCHEDULE.days[0]}-${CHECK_RUN_SCHEDULE.days.at(-1)}`);
    expect(CHECK_RUN_SCHEDULE.days).toEqual([2, 3, 4, 5, 6]);
    expect(CHECK_RUN_SCHEDULE.runs).toBe(60 / CHECK_RUN_SCHEDULE.everyMinutes);
  });
  it('its first run is after the wake job\'s last, on the same days', () => {
    const wakeLast = Math.max(...RUN_SCHEDULE.hours) * 60 + RUN_SCHEDULE.minute;
    expect(CHECK_RUN_SCHEDULE.hour * 60).toBeGreaterThan(wakeLast);
    expect(CHECK_RUN_SCHEDULE.days).toEqual([...RUN_SCHEDULE.days]);
    // 7:00 AM Central standard time is 13:00 UTC
    expect(new Date(Date.UTC(2026, 11, 19, CHECK_RUN_SCHEDULE.hour, 0)).toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })).toBe('7:00 AM');
  });
});

describe('the real run, through the handler', () => {
  const INVITED = 'InvitedPlayerAaaaaaaaaaaaaa1';
  const OTHER = 'SomeoneElseBbbbbbbbbbbbbbbb2';

  it('checks the admitted player\'s woken plan and leaves the other\'s; a second call finds nothing to do; no line and no answer names a player, a plan or the key', async () => {
    vi.useFakeTimers({ now: MORNING, toFake: ['Date'] });
    vi.stubEnv('INVITED_PLAYER_UIDS', INVITED);
    const vendor = vendorOf();
    vi.stubGlobal('fetch', vendor.fetchImpl);
    const mine = planOfNight({ planId: 'plan-mine', userId: INVITED });
    const theirs = planOfNight({ planId: 'plan-theirs', userId: OTHER });
    const second = seedOf({ plan: theirs });
    state.db = checkDbOf({ ...seedOf({ plan: mine }), ...Object.fromEntries(Object.entries(second).filter(([k]) => /^(?:ideaPlans|ideaPlanIndex|ideaWakes)\//.test(k))) });
    state.real = true;
    const r = await call();
    expect(r.statusCode).toBe(200);
    expect(r.body).toMatchObject({ ok: true, night: NIGHT, woken: 2, started: 2, paidSteps: 0, updatesWritten: 1 });
    expect(r.body.outcomes).toEqual({ applied: 1, not_admitted: 1 });
    const all = state.db.everything();
    expect(Object.values(all).filter((d) => d?.schema === 'fantasytrades.update/1').map((u) => u.userId)).toEqual([INVITED]);
    expect([all['ideaPlans/plan-mine'].rev, all['ideaPlans/plan-theirs'].rev]).toEqual([2, 1]);
    // the vendor was asked with the environment's key, once for each read of the one admitted plan
    expect([vendor.asked.earnings.length, vendor.asked.news.length, vendor.asked.other.length]).toEqual([1, 1, 0]);
    expect(state.turns).toEqual([]);
    expect(state.searches).toEqual([]);
    // again: the admitted plan is done; the other is still woken and still not admitted
    const again = await call();
    expect(again.body).toMatchObject({ ok: true, woken: 1, started: 1, updatesWritten: 0, outcomes: { not_admitted: 1 } });
    const said = JSON.stringify([lines(), r.body, again.body]);
    expect(said).not.toContain(KEY);
    expect(said).not.toMatch(/InvitedPlayer|SomeoneElse|plan-mine|plan-theirs|Deere|"DE"/);
    expect(JSON.stringify(all)).not.toContain(KEY);
  });
});
