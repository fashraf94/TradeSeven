// api/tournament/schedulerGuard.interJob.test.js
//
// The scheduler guard (row F, Dec 2026), the build prompt's rule 7: a job that calls another job over HTTP is still
// admitted. Two server-to-server calls carry the scheduler's secret today, and no handler calls any of the guarded jobs
// over HTTP otherwise (Phase 0 report, section 3):
//   1. training-pick → POST /api/tournament/activate-training-pod (now on the one guard, api/_utils/cronSecretAuth.js);
//   2. the tournament orchestrator → POST /api/agent/decide (fenced, BUILD_RULES §1: it keeps its own check,
//      isInternalDeployCaller, which this change does not touch).
// Each row takes the request exactly as the caller builds it — fetch's own Headers lower-case the names, as the HTTP
// hop does — and hands it to the receiving side's real check. Nothing leaves the process: fetch is a stub.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CRON_TEST_SECRET } from '../_utils/__fixtures__/cronAuth.js';

const h = vi.hoisted(() => ({ activations: [], group: null, pick: null }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => ({ fake: 'db' }) }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => ({ uid: 'player-1' }) }));
vi.mock('../_utils/trainingLifecycle.js', async (importOriginal) => ({
  ...(await importOriginal()),
  applyTrainingPick: async () => h.pick,
}));
vi.mock('../_utils/tournamentGroupService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getGroup: async () => h.group,
}));
vi.mock('../_utils/tournamentOrchestrator.js', async (importOriginal) => ({
  ...(await importOriginal()),
  activateTrainingPod: async (_db, group) => { h.activations.push(group.id); return { deployed: 4 }; },
}));

import trainingPick from './training-pick.js';
import activateTrainingPodHandler from './activate-training-pod.js';
import { buildDeployRequest } from '../_utils/tournamentOrchestrator.js';
import { isInternalDeployCaller } from '../agent/decide.js';
import { isCronSecretValid } from '../_utils/cronSecretAuth.js';
import { GROUP_STATUS } from '../../src/constants/leagueTournament.js';

const GROUP_ID = 'grp_interjob_1';
const fakeRes = () => ({ code: null, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
/** What the receiving handler sees after the HTTP hop: lower-cased header names, the query parsed off the URL. */
function receivedRequest(url, init) {
  const u = new URL(url);
  return {
    method: init.method,
    headers: Object.fromEntries(new Headers(init.headers)),
    query: Object.fromEntries(u.searchParams),
    body: init.body,
  };
}

let fetchCalls;
const ENV_KEYS = ['CRON_SECRET', 'TOURNAMENT_DEPLOY_BASE_URL', 'VERCEL_PROJECT_PRODUCTION_URL'];
let savedEnv;
beforeEach(() => {
  savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, Object.prototype.hasOwnProperty.call(process.env, k) ? process.env[k] : undefined]));
  process.env.CRON_SECRET = CRON_TEST_SECRET;
  process.env.TOURNAMENT_DEPLOY_BASE_URL = 'https://deploy.example.test';
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  h.activations = [];
  h.group = { isTraining: true, status: GROUP_STATUS.BATTLE };
  h.pick = { complete: true, status: GROUP_STATUS.BATTLE, currentPickIndex: 12 };
  fetchCalls = [];
  vi.stubGlobal('fetch', vi.fn((url, init) => { fetchCalls.push([url, init]); return new Promise(() => {}); }));
  for (const m of ['log', 'error', 'warn']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => {
  for (const k of ENV_KEYS) { if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k]; }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Drives training-pick to its 12th pick, which fires the activation call; returns the request that call sent. */
async function activationCallFromTrainingPick() {
  const res = fakeRes();
  await trainingPick({ method: 'POST', headers: { authorization: 'Bearer player-token' }, query: { nextArc: '1' }, body: { groupId: GROUP_ID, symbol: 'AAPL' } }, res);
  expect(res.code).toBe(200);
  expect(fetchCalls).toHaveLength(1);
  const [url, init] = fetchCalls[0];
  expect(url.startsWith('https://deploy.example.test/api/tournament/activate-training-pod')).toBe(true);
  return receivedRequest(url, init);
}

describe('training-pick → activate-training-pod', () => {
  it('the call training-pick sends is admitted by the guard, and the activation runs', async () => {
    const req = await activationCallFromTrainingPick();
    expect(req.method).toBe('POST');
    expect(isCronSecretValid(req)).toBe(true);
    const res = fakeRes();
    await activateTrainingPodHandler(req, res);
    expect(res.code).toBe(200);
    expect(h.activations).toEqual([GROUP_ID]);
  });

  it('with no CRON_SECRET at either end, the call ("Bearer undefined") is refused — the morning backstop recovers it', async () => {
    delete process.env.CRON_SECRET;
    const req = await activationCallFromTrainingPick();
    expect(req.headers.authorization).toBe('Bearer undefined');
    const res = fakeRes();
    await activateTrainingPodHandler(req, res);
    expect([res.code, res.body]).toEqual([401, { error: 'Unauthorized' }]);
    expect(h.activations).toEqual([]);
  });

  it('a sender and a receiver with different secrets do not meet', async () => {
    const req = await activationCallFromTrainingPick();
    process.env.CRON_SECRET = `${CRON_TEST_SECRET}-rotated`;
    const res = fakeRes();
    await activateTrainingPodHandler(req, res);
    expect(res.code).toBe(401);
    expect(h.activations).toEqual([]);
  });
});

describe('the orchestrator → /api/agent/decide (fenced; its own check is unchanged)', () => {
  it('the deploy request passes decide.js\'s internal-caller check, and the one guard reads it the same way', () => {
    const { url, headers } = buildDeployRequest({ agentId: 'agent-1', odUserId: 'player-1', groupId: GROUP_ID, symbols: ['AAPL'] });
    expect(url).toBe('https://deploy.example.test/api/agent/decide');
    const received = receivedRequest(url, { method: 'POST', headers }).headers;
    expect(isInternalDeployCaller(received)).toBe(true);
    expect(isCronSecretValid({ headers: received })).toBe(true);
  });

  it('with no CRON_SECRET, both refuse the deploy request', () => {
    delete process.env.CRON_SECRET;
    const { url, headers } = buildDeployRequest({ agentId: 'agent-1', odUserId: 'player-1', groupId: GROUP_ID, symbols: ['AAPL'] });
    const received = receivedRequest(url, { method: 'POST', headers }).headers;
    expect(received.authorization).toBe('Bearer undefined');
    expect(isInternalDeployCaller(received)).toBe(false);
    expect(isCronSecretValid({ headers: received })).toBe(false);
  });
});
