// api/cron/plan-wake.test.js
//
// Beta task 3.1 — the nightly job's file: the one guard, the switch, the wiring (what it hands the run), its schedule, and
// that no failure carries the vendor key. The run is run.test.js's; the switch off on the real graph is the dark test's.
// The last block runs the real run through the handler, on the store's double, with the real peer map and gate.

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CRON_TEST_SECRET, cronHeaders } from '../_utils/__fixtures__/cronAuth.js';
import { getSessionForDate } from '../../src/utils/marketCalendar.js';

const state = vi.hoisted(() => ({ on: true, handles: 0, db: { made: 'up' }, runs: [], answer: null, throws: null, real: false }));
vi.mock('../../src/config/planWakeFlags.js', () => ({ get PLAN_WAKE_ENABLED() { return state.on; } }));
vi.mock('../../src/config/sharedResearchFlags.js', async (importOriginal) => ({ ...(await importOriginal()), SHARED_RESEARCH_MODE: 'allowlist', SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => { state.handles += 1; return state.db; } }));
vi.mock('../_utils/planWakes/run.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, runPlanWake: async (p) => { state.runs.push(p); if (state.real) return real.runPlanWake(p); if (state.throws) throw state.throws; return state.answer; } };
});

const { default: handler, config } = await import('./plan-wake.js');
const { researchFormAdmissionOf } = await import('../_utils/sharedResearch/gate.js');
const { PEER_MAP_LINKS } = await import('../_utils/sharedResearch/peerMapData.js');
const { RUN_SCHEDULE } = await import('../_utils/planWakes/model.js');
const { makeWakeDb } = await import('../_utils/planWakes/__fixtures__/wakeDb.js');

const KEY = 'sk-planted-vendor-key-4410';
const VERCEL = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
let printed;
async function call(headers = cronHeaders()) {
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  await handler({ method: 'GET', headers }, r);
  return r;
}
beforeEach(() => {
  Object.assign(state, { on: true, handles: 0, db: { made: 'up' }, runs: [], answer: { ok: true, night: '2026-12-15', state: 'complete' }, throws: null, real: false });
  vi.stubEnv('CRON_SECRET', CRON_TEST_SECRET);
  vi.stubEnv('EODHD_API_KEY', KEY);
  printed = ['log', 'error', 'warn', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('auth and the switch', () => {
  it.each([['no header', {}], ['the vercel-cron header alone', { 'x-vercel-cron': '1' }], ['a wrong secret', { authorization: 'Bearer wrong' }]])('%s: 401, no handle, no run', async (_, headers) => {
    const r = await call(headers);
    expect([r.statusCode, r.body, state.handles, state.runs]).toEqual([401, { error: 'Unauthorized' }, 0, []]);
  });
  it('the switch off: exactly { skipped: true }, no handle, no run', async () => {
    state.on = false;
    const r = await call();
    expect([r.statusCode, r.body, state.handles, state.runs]).toEqual([200, { skipped: true }, 0, []]);
  });
  it('up to 300 seconds', () => expect(config).toEqual({ maxDuration: 300 }));
});

describe('the wiring', () => {
  it('hands the run the database, the clock, its start, the key, the admission check, and the peer map as ids only', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-16T11:45:00.000Z') });
    expect((await call()).statusCode).toBe(200);
    expect(state.runs).toHaveLength(1);
    const p = state.runs[0];
    expect(p).toMatchObject({ db: state.db, handlerStartMs: Date.parse('2026-12-16T11:45:00.000Z'), apiKey: KEY });
    expect(p.now()).toBe(Date.parse('2026-12-16T11:45:00.000Z'));
    expect(p.admissionOf).toBe(researchFormAdmissionOf);
    const map = p.peerMapOn('2026-12-15');
    expect(Object.keys(map).sort()).toEqual(['dueLinkIds', 'linkIds']);
    expect(map.linkIds).toEqual(PEER_MAP_LINKS.map((l) => l.linkId));
    const later = p.peerMapOn('2030-01-02');
    expect(later.dueLinkIds).toEqual(map.linkIds); // every link has expired by then
    expect([...map.dueLinkIds, ...later.dueLinkIds].every((x) => typeof x === 'string')).toBe(true);
    expect(map.dueLinkIds.length).toBeLessThan(map.linkIds.length);
  });
  it('the vendor is asked through the global fetch at the time of the request', async () => {
    await call();
    const f = vi.fn(async () => 'answered');
    vi.stubGlobal('fetch', f);
    expect(await state.runs[0].fetchImpl('u', { a: 1 })).toBe('answered');
    expect(f).toHaveBeenCalledWith('u', { a: 1 });
  });
  it('a refused night answers 500 with its code; a thrown run answers 500 with the error\'s name, and neither the answer nor the log carries the key', async () => {
    state.answer = { ok: false, code: 'calendar_missing' };
    expect(await call()).toMatchObject({ statusCode: 500, body: { ok: false, code: 'calendar_missing' } });
    state.throws = new TypeError(`could not reach https://x?api_token=${KEY}`);
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'plan_wake_failed', name: 'TypeError', code: null }]);
    // the database's own errors are told apart by their number; a code that is text is not passed on
    state.throws = Object.assign(new Error(`9 FAILED_PRECONDITION: ${KEY}`), { code: 9 });
    expect((await call()).body).toEqual({ error: 'plan_wake_failed', name: 'Error', code: 9 });
    state.throws = Object.assign(new Error('x'), { code: KEY });
    expect((await call()).body).toEqual({ error: 'plan_wake_failed', name: 'Error', code: null });
    const said = JSON.stringify([printed.flatMap((s) => s.mock.calls), r.body]);
    expect(said).toContain('TypeError');
    expect(said).not.toContain(KEY);
  });
});

describe('the schedule (R-5)', () => {
  it('one entry, 45 11,12 * * 2-6: two runs a morning, Tuesday to Saturday, after the nightly prices', () => {
    expect(VERCEL.crons.filter((c) => c.path.startsWith('/api/cron/plan-wake'))).toEqual([{ path: '/api/cron/plan-wake', schedule: '45 11,12 * * 2-6' }]);
    // the schedule the rules count the runs left by (model.js runLeftFor, review V-2)
    const [minute, hours, , , days] = VERCEL.crons.find((c) => c.path === '/api/cron/plan-wake').schedule.split(' ');
    expect([minute, hours, days]).toEqual([String(RUN_SCHEDULE.minute), RUN_SCHEDULE.hours.join(','), `${RUN_SCHEDULE.days[0]}-${RUN_SCHEDULE.days.at(-1)}`]);
    expect(RUN_SCHEDULE.days).toEqual([2, 3, 4, 5, 6]);
    const prices = VERCEL.crons.find((c) => c.path === '/api/cron/daily-bars').schedule;
    expect(prices).toBe('15 10,11 * * 2-6');
  });
  it('in either season both runs come after the session\'s night has closed and before the next open', () => {
    for (const [session, day] of [['2026-12-15', '2026-12-16'], ['2026-07-15', '2026-07-16']]) {
      for (const hour of ['11', '12']) {
        const at = Date.parse(`${day}T${hour}:45:00.000Z`);
        expect(at - getSessionForDate(session).closeMs).toBeGreaterThan(8 * 3_600_000);
        expect(getSessionForDate(day).openMs - at).toBeGreaterThan(0);
      }
    }
  });
});

describe('the whole job through its handler: the real run, gate and peer map on the store\'s double', () => {
  const plan = (planId, userId) => ({
    planId, userId, rev: 1, createdAt: '2026-11-13T15:00:00.000Z', status: 'following', choice: { symbol: 'DE', option: 'follow' }, nextCheck: { date: '2026-12-15', rule: 'first_check' },
    health: { state: 'not_checked' }, known: [], research: { fields: { peers: { items: [], dropped: [] } } },
  });
  it('an invited player\'s plan is woken; one whose owner is not admitted is not; the second run finds the night complete', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-16T11:45:00.000Z'), toFake: ['Date'] });
    vi.stubEnv('INVITED_PLAYER_UIDS', 'InvitedPlayerAaaaaaaaaaaaaa1');
    const asked = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ earnings: [] }) }));
    vi.stubGlobal('fetch', asked);
    state.real = true;
    state.db = makeWakeDb({ 'ideaPlans/p-1': plan('p-1', 'InvitedPlayerAaaaaaaaaaaaaa1'), 'ideaPlans/p-2': plan('p-2', 'SomeoneElseBbbbbbbbbbbbbbbb2') });
    const r = await call();
    expect([r.statusCode, r.body.state, r.body.plans.woken, r.body.plans.notWoken.not_admitted]).toEqual([200, 'complete', 1, 1]);
    expect(Object.values(state.db.all('ideaWakes')).map((w) => [w.planId, w.facts.admission])).toEqual([['p-1', 'invited']]);
    expect(asked).toHaveBeenCalledTimes(1);
    expect(new URL(asked.mock.calls[0][0]).searchParams.get('symbols')).toBe('DE.US');
    expect((await call()).body).toEqual({ ok: true, night: '2026-12-15', already: 'complete' });
    expect(asked).toHaveBeenCalledTimes(1);
    expect(JSON.stringify([printed.flatMap((s) => s.mock.calls), r.body, state.db.everything()])).not.toContain(KEY);
    // the answer and the log name no player and no plan
    expect(JSON.stringify([printed.flatMap((s) => s.mock.calls), r.body])).not.toMatch(/InvitedPlayer|SomeoneElse|p-1|p-2/);
  });
});
