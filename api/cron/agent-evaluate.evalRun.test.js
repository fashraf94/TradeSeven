// api/cron/agent-evaluate.evalRun.test.js
//
// Eval-cron instrumentation (build report docs/audits/20260923_BUILD_EVAL_DEFERRED_BEAT.md;
// discovery docs/audits/20260918_PHASE0_EVAL_CRON_SCALING.md :271, :293 R2, :298 R7).
//
//   D1  `tickMs` on every evaluation entry — admission (the lock) → the
//       authoritative final update.
//   D2  agentEvalRuns/{runId}, one measurement document per evaluation run,
//       ALWAYS ON: `lockSkipped` and `deferred` counted apart (`skipped` stays
//       their sum, plus F3's `dormant` battles, which are counted apart too and
//       persisted — so the sum is exact only for a run with no dormant battle),
//       the deferred battles listed, the write bounded and
//       non-fatal, and sent BEFORE the response.
//   D3  the deferred beat, dark behind EVAL_DEFERRED_BEAT_ENABLED: one
//       `check_deferred` status-feed entry per unreached battle, capped at 25,
//       none unless 5 s of the hard ceiling remain.
//
// The seam is the REAL exported handler (and, for D1, the real
// processAgentBattle), never a re-implementation of its loop: the market data,
// the model, the tournament ledger, the sweeps and firebase init are doubled,
// the sequence between them is production code. Time is a FAKE CLOCK, advanced
// only where a row says so — a tick "costs" what its fixture charges at its own
// final score write — so every elapsed figure below is exact arithmetic.
//
// Flags: tick capture is mocked FALSE (the legacy-fixture rule: this suite's
// world has no capture store), and the beat flag is a getter each row sets,
// so both of its states run against one module graph.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FieldValue } from 'firebase-admin/firestore';
import {
  FROZEN_NOW,
  makeTickBattle,
  makePriceTable,
  makeRankingsDoc,
  makeTechDocs,
  makeIntradayCandles,
  makeHoldResult,
  makeToolUseResponse,
  makeTickDb,
  deepClone,
  TIMING_ENTRY_KEYS,
} from '../_utils/__fixtures__/tickStampsHarness.js';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';

// The scheduler guard admits only the bearer (row F): the made-up test secret for this file.
withCronTestSecret();

const mocks = vi.hoisted(() => ({
  getStockAnalysisData: vi.fn(),
  fetchIntradayBatch: vi.fn(),
  create: vi.fn(),
  logEvaluation: vi.fn(async () => false),
  runRepairSweep: vi.fn(async () => ({ scanned: 0 })),
  // An error the doubled live-context builder throws instead of building.
  liveBlockError: null,
  marketOpen: true,
}));
const world = vi.hoisted(() => ({ db: null, battles: null }));
const flags = vi.hoisted(() => ({ beat: false, callsMode: 'on' }));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class AnthropicMock { constructor() { this.messages = { create: (...a) => mocks.create(...a) }; } },
}));
vi.mock('../_utils/marketDataCache.js', () => ({
  getStockAnalysisData: mocks.getStockAnalysisData,
  fetchIntradayBatch: mocks.fetchIntradayBatch,
  fetchIntradayCandles: vi.fn(async () => []),
  filterToLatestSession: vi.fn((c) => ({ candles: c || [], sessionDate: '2026-09-09' })),
}));
vi.mock('../_utils/marketSchedule.js', async (importOriginal) => ({ ...(await importOriginal()), isMarketOpen: () => mocks.marketOpen }));
vi.mock('../_utils/agentBattleService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  findActiveAgentBattles: vi.fn(async () => (typeof world.battles === 'function' ? world.battles() : world.battles.map(deepClone))),
}));
vi.mock('../_utils/canonicalOpenSweep.js', () => ({ runCanonicalOpenSweep: vi.fn(async () => ({ skipped: true })) }));
vi.mock('../_utils/masterySettlement.js', async (importOriginal) => ({ ...(await importOriginal()), runRepairSweep: (...a) => mocks.runRepairSweep(...a) }));
vi.mock('../_utils/tournamentAgentLedger.js', () => ({
  resolveTournamentContext: vi.fn(async () => null), excludeHeldByOthers: vi.fn(), excludeHeldSymbols: vi.fn(),
  reserveSymbol: vi.fn(), confirmSwap: vi.fn(), releaseReservation: vi.fn(),
}));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => world.db }));
vi.mock('../_utils/battlePatternLogger.js', () => ({ logBattlePattern: vi.fn(async () => {}) }));
vi.mock('../_utils/voiceLayerAnticipation.js', async (importOriginal) => ({ ...(await importOriginal()), generateAnticipation: vi.fn(async () => null) }));
vi.mock('../_utils/voiceLayerTradeNarration.js', async (importOriginal) => ({ ...(await importOriginal()), generateTradeNarration: vi.fn(async () => null) }));
vi.mock('../_utils/shadowLogger.js', async (importOriginal) => ({
  ...(await importOriginal()),
  logEvaluation: (...a) => mocks.logEvaluation(...a),
  logVisionTransition: vi.fn(async () => false),
  logAnticipation: vi.fn(async () => false),
}));
// THE PROMPT BUILDER, doubled (fenced module — doubled in tests only, never
// edited; the timing and astraFindings suites' precedent). Real everywhere
// unless a row sets `mocks.liveBlockError`, which fails the build before any
// request is dispatched.
vi.mock('../_utils/agentEvalPromptAssembly.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    buildLiveContextBlock: async (...args) => {
      if (mocks.liveBlockError) throw mocks.liveBlockError;
      return real.buildLiveContextBlock(...args);
    },
  };
});
vi.mock('../../src/config/featureFlags.js', async (importOriginal) => ({
  ...(await importOriginal()),
  TICK_CAPTURE_ENABLED: false,
  get EVAL_DEFERRED_BEAT_ENABLED() { return flags.beat; },
  // The real value ('on'); a getter so the release-view rows can drive the global gate.
  get CALL_RECORDS_MODE() { return flags.callsMode; },
}));

const cron = await import('./agent-evaluate.js');
const handler = cron.default;
const { processAgentBattle, composeEvalRunRecord, DEFERRED_BEAT_CAP, EVAL_RUN_DEFERRED_ID_CAP } = cron;
const cronTool = await import('../_utils/agentEvalToolSchema.js');

const HERE = dirname(fileURLToPath(import.meta.url));
const FROZEN_MS = Date.parse(FROZEN_NOW);
const iso = (offsetMs) => new Date(FROZEN_MS + offsetMs).toISOString();
const advance = (ms) => { vi.setSystemTime(new Date(Date.now() + ms)); };

/**
 * The 17 run-document keys: the build prompt's 13, in its order, plus C6's `dormant` after `lockSkipped`,
 * plus capacity Build 1's three blocks at the end — `pool`, `anthropic`, `eodhd`
 * (docs/audits/20261115_BUILD_EVAL_CAPACITY_1.md Part 4; the one sanctioned edit of this file).
 */
const RUN_KEYS = [
  'startedAt', 'endedAt', 'wallMs', 'budgetMs', 'battlesTotal', 'evaluated', 'lockSkipped', 'dormant',
  'deferred', 'deferredBattleIds', 'deferredTruncated', 'triggered', 'modelCalls', 'budgetSkipped',
  'pool', 'anthropic', 'eodhd',
];
const TICK_MS = 97_000; // three ticks = 291 s > TIME_BUDGET_MS (290 s): the loop breaks before the fourth

// ---------------------------------------------------------------------------
// The world

/** A CPU-passive battle: lock → scores → one final score write, no model. The cheapest real tick. */
function cpuBattle(id, overrides = {}) {
  return {
    id, isCpu: true, agentId: `agent-${id}`, ownerId: `owner-${id}`, status: 'active',
    activatedAt: FROZEN_NOW, expiresAt: '2026-09-10T00:00:00.000Z',
    strategyPreset: 'balanced', timing: { tradingDays: [] }, agentContext: {},
    executionMode: 'copilot', pendingProposal: null, proposalHistory: [], battleLedger: [],
    statusFeed: [], gameplanMeeting: null, gameplanMeetingHistory: [], chatExchanges: [],
    chatBudgetUsed: 0, dailyReviews: [], dailyGrades: {},
    trades: [], scoreState: { peakScore: 0, bankedBadgePoints: { total: 0 } }, thresholdHistory: {},
    cronState: {
      evaluatingAt: null, vwapTicks: {}, intradayMomentum: {}, stagnationTicks: {},
      lastTickPrice: {}, lastTickTimestamp: {}, vwapFireGuard: {},
    },
    portfolio: {
      star: [{ symbol: 'NVDA', baseATR: 3.1, direction: null }], core: [], support: [],
      bench: { stocks: [], crypto: null }, startingPrices: { NVDA: 120.5 },
    },
    opponent: { portfolio: { star: [], core: [], support: [], bench: { stocks: [], crypto: null }, startingPrices: {} } },
    ...overrides,
  };
}
const cpuBattles = (prefix, n, from = 1) => Array.from({ length: n }, (_, i) => cpuBattle(`${prefix}${i + from}`));

const isSentinel = (v) => !!v && typeof v === 'object' && typeof v.isEqual === 'function';

function setPath(obj, dotted, value) {
  const parts = dotted.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Every battle in one store, the run documents in another, and every write in
 * order. A battle write RECORDS its payload as sent (sentinels by reference);
 * a completed tick — the write that carries `scoreState.lastScoredAt` — then
 * charges its fixture's cost to the clock. `runDocWrite`: 'ok' | 'reject' |
 * 'hang'; `hangBeats`: the ids whose beat write never answers ('all' for every
 * one); `beatCostMs`: time the FIRST beat write charges to the clock.
 */
function makeRunDb({ battles, costs = {}, missing = [], runDocWrite = 'ok', hangBeats = [], beatCostMs = 0 }) {
  let beatCharged = false;
  const docs = new Map(battles.filter((b) => !missing.includes(b.id)).map((b) => [b.id, deepClone(b)]));
  const writes = [];
  const runDocs = [];
  const order = [];
  const shared = {
    'indexIntelligence/stockRankings': makeRankingsDoc(),
    ...Object.fromEntries(Object.entries(makeTechDocs()).map(([s, d]) => [`stockTechnicalScores/${s}`, d])),
  };
  const snap = (id, data) => ({ exists: data != null, id, data: () => (data == null ? undefined : deepClone(data)) });
  const emptyQuery = {
    where: () => emptyQuery, orderBy: () => emptyQuery, limit: () => emptyQuery, startAfter: () => emptyQuery,
    get: async () => ({ docs: [], empty: true, size: 0 }),
  };

  function writeBattle(id, payload) {
    if (!docs.has(id)) throw new Error(`5 NOT_FOUND: no document to update: agentBattles/${id}`);
    writes.push({ path: `agentBattles/${id}`, id, payload: deepClone(payload) });
    for (const [k, v] of Object.entries(payload)) if (!isSentinel(v)) setPath(docs.get(id), k, deepClone(v));
    if (Object.hasOwn(payload, 'scoreState.lastScoredAt') && costs[id]) advance(costs[id]);
  }
  const battleRef = (id) => ({
    id, path: `agentBattles/${id}`,
    get: async () => snap(id, docs.get(id) ?? null),
    update: async (payload) => {
      if (isSentinel(payload.statusFeed)) {
        if (hangBeats === 'all' || hangBeats.includes(id)) return new Promise(() => {});
        if (beatCostMs && !beatCharged) { beatCharged = true; advance(beatCostMs); }
      }
      writeBattle(id, payload);
    },
    collection: (sub) => ({ doc: (subId) => genericRef(`agentBattles/${id}/${sub}`, subId) }),
  });
  const genericRef = (col, id) => ({
    id, path: `${col}/${id}`,
    get: async () => snap(id, shared[`${col}/${id}`] ?? null),
    set: async () => { throw new Error(`unexpected set on ${col}/${id}`); },
    update: async () => { throw new Error(`unexpected update on ${col}/${id}`); },
    collection: (sub) => ({ doc: (subId) => genericRef(`${col}/${id}/${sub}`, subId) }),
  });
  const runRef = (id) => ({
    id, path: `agentEvalRuns/${id}`,
    set: async (data) => {
      if (runDocWrite === 'reject') throw new Error('14 UNAVAILABLE: run document write refused');
      if (runDocWrite === 'hang') return new Promise(() => {});
      order.push('run_doc');
      runDocs.push({ id, data: deepClone(data) });
    },
  });

  return {
    collection(col) {
      return {
        doc: (id) => {
          if (col === 'agentBattles') return battleRef(id);
          if (col === 'agentEvalRuns') return runRef(id);
          return genericRef(col, id);
        },
        where: () => emptyQuery, orderBy: () => emptyQuery, limit: () => emptyQuery,
        get: async () => ({ docs: [], empty: true, size: 0 }),
      };
    },
    getAll: async (...refs) => Promise.all(refs.map((r) => r.get())),
    runTransaction: async (cb) => cb({
      get: (ref) => ref.get(),
      update: (ref, payload) => {
        const [col, id] = ref.path.split('/');
        if (col !== 'agentBattles') throw new Error(`unexpected transaction update on ${ref.path}`);
        writeBattle(id, payload);
      },
      set: (ref) => { throw new Error(`unexpected transaction set on ${ref.path}`); },
    }),
    __docs: docs,
    __writes: writes,
    __runDocs: runDocs,
    __order: order,
  };
}

function makeRes(order) {
  const out = { statusCode: null, payload: null, sends: 0 };
  out.status = (code) => { out.statusCode = code; return out; };
  out.json = (payload) => { order.push('response'); out.sends += 1; out.payload = payload; return out; };
  return out;
}

async function runHandler(battles, opts = {}) {
  world.battles = battles;
  world.db = makeRunDb({ battles: Array.isArray(battles) ? battles : [], ...opts });
  const res = makeRes(world.db.__order);
  await handler({ headers: cronHeaders() }, res);
  return { res, db: world.db, run: world.db.__runDocs[0] ?? null };
}

/** The beat each deferred battle is sent, compared through the SDK's own sentinel equality. */
const beatWrites = (db) => db.__writes.filter((w) => isSentinel(w.payload.statusFeed));
const expectBeat = (write, { at, runId }) => {
  expect(Object.keys(write.payload)).toEqual(['statusFeed']);
  expect(write.payload.statusFeed.isEqual(FieldValue.arrayUnion({ kind: 'check_deferred', at, reason: 'budget', runId }))).toBe(true);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(FROZEN_NOW));
  flags.beat = false;
  flags.callsMode = 'on';
  mocks.marketOpen = true;
  mocks.getStockAnalysisData.mockReset();
  mocks.fetchIntradayBatch.mockReset();
  mocks.create.mockReset();
  mocks.logEvaluation.mockReset();
  mocks.logEvaluation.mockImplementation(async () => false);
  mocks.runRepairSweep.mockReset();
  mocks.runRepairSweep.mockImplementation(async () => ({ scanned: 0 }));
  mocks.liveBlockError = null;
  const prices = makePriceTable();
  mocks.getStockAnalysisData.mockImplementation(async (s) => (prices[s] ? { price: prices[s], daily: [] } : {}));
  mocks.fetchIntradayBatch.mockImplementation(async () => ({ NVDA: makeIntradayCandles() }));
  mocks.create.mockImplementation(async () => makeToolUseResponse(makeHoldResult()));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); world.db = null; world.battles = null; });

// ---------------------------------------------------------------------------
// D2 — the run document

describe('D2 — agentEvalRuns/{runId}: one record per evaluation run, always on', () => {
  it('TEST 1 — a run that breaks after N battles records deferred = total − N, the ids in loop order, and its wall time', async () => {
    const battles = cpuBattles('c', 6);
    // 1 s BEFORE the market gate (the mastery repair sweep): the run's clock
    // starts at the handler's start, not at the gate, so it is on the record.
    mocks.runRepairSweep.mockImplementationOnce(async () => { advance(1_000); return { scanned: 0 }; });
    const { res, run, db } = await runHandler(battles, { costs: { c1: TICK_MS, c2: TICK_MS, c3: TICK_MS } });

    expect(run, 'the run document was not written').not.toBeNull();
    expect(run.id, 'runId is the run\'s start instant — the handler\'s, not the gate\'s').toBe(FROZEN_NOW);
    expect(run.data.startedAt).toBe(run.id);
    expect(Object.keys(run.data)).toEqual(RUN_KEYS);
    expect(run.data).toEqual({
      startedAt: FROZEN_NOW,
      endedAt: iso(292_000),
      wallMs: 292_000, // exact under the fake clock: 1 s before the gate + 3 × 97 s, nothing else charges it
      budgetMs: 290_000,
      battlesTotal: 6,
      evaluated: 3, // N
      lockSkipped: 0,
      dormant: 0, // C6: counted on the record, none here
      deferred: 3, // total − N
      deferredBattleIds: ['c4', 'c5', 'c6'],
      deferredTruncated: 0,
      triggered: 0,
      modelCalls: 0,
      budgetSkipped: 0,
      // Capacity Build 1 (Part 4): K = 1, the cutoff in force is TIME_BUDGET_MS, three battles
      // started one at a time; no model call carried headers; the market-data layer is doubled here,
      // so no EODHD request reached the guard's counters.
      pool: { k: 1, startCutoffMs: 290_000, maxInFlight: 1, dispatched: 3 },
      anthropic: {
        requestsLimit: null, inputTokensLimit: null, outputTokensLimit: null,
        minRequestsRemaining: null, minInputTokensRemaining: null, minOutputTokensRemaining: null, responses429: 0,
      },
      // `timeouts` is null — not measured — while the EODHD guard is off (review OB-1).
      eodhd: { requests: { eod: 0, realTime: 0, intraday: 0, other: 0 }, timeouts: null, non2xx: { 429: 0, '5xx': 0, other: 0 } },
    });
    // …and the unreached battles got nothing else: no lock, no tick, no write.
    expect(db.__writes.filter((w) => ['c4', 'c5', 'c6'].includes(w.id))).toEqual([]);
    expect(res.payload).toMatchObject({ evaluated: 3, deferred: 3, lockSkipped: 0, skipped: 3, duration: 292_000 });
  });

  it('the deferred list is in ROTATION order — oldest `lastEvalStartedAt` first — not in query order', async () => {
    // Queried newest-first with the never-evaluated battle last; the loop
    // sorts before it runs, so c0 ('' sorts first) takes the whole budget and
    // the three it never reached are listed oldest-first.
    const stamped = (id, at) => cpuBattle(id, { cronState: { ...cpuBattle(id).cronState, lastEvalStartedAt: at } });
    const battles = [
      stamped('d1', '2026-09-09T15:00:00.000Z'),
      stamped('d2', '2026-09-09T14:00:00.000Z'),
      stamped('d3', '2026-09-09T13:00:00.000Z'),
      cpuBattle('c0'),
    ];
    const { run } = await runHandler(battles, { costs: { c0: 291_000 } });
    expect(run.data).toMatchObject({ evaluated: 1, deferred: 3, deferredBattleIds: ['d3', 'd2', 'd1'] });
  });

  it('TEST 2 — lock-skips and deferrals are counted apart, and `skipped` is exactly their sum', async () => {
    const battles = cpuBattles('c', 6);
    battles[1].cronState.evaluatingAt = FROZEN_NOW; // c2's lock is held by another invocation (age < 120 s at its turn)
    const { res, run } = await runHandler(battles, { costs: { c1: TICK_MS, c3: TICK_MS, c4: TICK_MS } });

    // c1 97 s · c2 lock-skipped (0 s) · c3 194 s · c4 291 s · c5 breaks.
    expect(res.payload).toMatchObject({ evaluated: 3, lockSkipped: 1, deferred: 2, skipped: 3 });
    expect(res.payload.skipped).toBe(res.payload.lockSkipped + res.payload.deferred);
    expect(run.data).toMatchObject({ battlesTotal: 6, evaluated: 3, lockSkipped: 1, deferred: 2, deferredBattleIds: ['c5', 'c6'] });
  });

  // BaggerBomb cleanup C6 (#998 MT1-6): a battle held back before its first trading day (F3) is a bucket of its own on
  // the run document, so `battlesTotal` adds up: evaluated + lockSkipped + dormant + deferred.
  it('C6 — a dormant battle is counted on the run document, and battlesTotal adds up', async () => {
    const dormant = cpuBattle('z1', { gameMode: 'baggerbomb_agent', timing: { tradingDays: ['2026-09-10'] } }); // starts tomorrow (the run is Sep 9, 11:00 ET)
    const battles = [...cpuBattles('c', 3), dormant];
    battles[1].cronState.evaluatingAt = FROZEN_NOW; // c2's lock is held by another invocation
    const { res, run } = await runHandler(battles);
    expect(run.data).toMatchObject({ battlesTotal: 4, evaluated: 2, lockSkipped: 1, dormant: 1, deferred: 0 });
    const { battlesTotal, evaluated, lockSkipped, dormant: held, deferred } = run.data;
    expect(evaluated + lockSkipped + held + deferred).toBe(battlesTotal);
    expect(res.payload).toMatchObject({ dormant: 1, lockSkipped: 1, skipped: 2 }); // the response's own sum, unchanged
  });

  it('C6 — a run with no dormant battle records dormant: 0, and skipped is still lockSkipped + deferred', async () => {
    const { res, run } = await runHandler(cpuBattles('c', 2));
    expect(run.data.dormant).toBe(0);
    expect(res.payload.skipped).toBe(run.data.lockSkipped + run.data.deferred);
  });

  it('the response only GAINS keys: every key it carried before is still there, `lockSkipped` and `deferred` beside them', async () => {
    const { res } = await runHandler(cpuBattles('c', 2));
    expect(res.statusCode).toBe(200);
    for (const key of ['evaluated', 'triggered', 'swapped', 'held', 'errors', 'skipped', 'expired', 'duration']) {
      expect(res.payload, `the response lost "${key}"`).toHaveProperty(key);
    }
    expect(res.payload).toMatchObject({ lockSkipped: 0, deferred: 0, skipped: 0 });
  });

  it('`evaluated` is the LOOP\'s: an expiry completion counts in the response but not on the run document', async () => {
    const expired = cpuBattle('x1', { expiresAt: '2026-09-09T14:00:00.000Z', agentId: 'agent-missing' });
    const { res, run } = await runHandler([expired, ...cpuBattles('c', 2)]);
    expect(res.payload).toMatchObject({ expired: 1, evaluated: 3 }); // completeBattle counts into `evaluated`
    expect(run.data).toMatchObject({ battlesTotal: 2, evaluated: 2, deferred: 0 });
  });

  it('the run\'s model activity: one triggered tick, one dispatched call, no budget skip', async () => {
    const { run } = await runHandler([makeTickBattle({ id: 'full-1' }), ...cpuBattles('c', 1)]);
    expect(run.data).toMatchObject({ battlesTotal: 2, evaluated: 2, triggered: 1, modelCalls: 1, budgetSkipped: 0 });
  });

  it('a late full tick that the per-battle guard budget-skips counts as triggered and budget-skipped, with no model call', async () => {
    // c0 costs 250 s, so the full tick meets the 44 s pre-call guard with 40 s left.
    const { run } = await runHandler([cpuBattle('c0'), makeTickBattle({ id: 'full-1' })], { costs: { c0: 250_000 } });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(run.data).toMatchObject({ evaluated: 2, triggered: 1, modelCalls: 0, budgetSkipped: 1, deferred: 0 });
  });

  it('a prompt build that throws counts as triggered with NO model call — `modelCalls` is dispatches, not attempts', async () => {
    // The identity the report states: triggered − modelCalls − budgetSkipped
    // = refresh failures + build failures. This row is the build failure.
    mocks.liveBlockError = new Error('live context unavailable');
    const { run } = await runHandler([makeTickBattle({ id: 'full-1' })]);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(run.data).toMatchObject({ evaluated: 1, triggered: 1, modelCalls: 0, budgetSkipped: 0 });
  });

  it('the list holds 200 ids and COUNTS the rest (composer, at the boundary)', () => {
    const ids = (n) => Array.from({ length: n }, (_, i) => `b${i + 1}`);
    const record = (n) => composeEvalRunRecord({ startTime: FROZEN_MS, endTime: FROZEN_MS + 1, battlesTotal: n, evaluated: 0, summary: {}, deferredBattleIds: ids(n) });
    expect(EVAL_RUN_DEFERRED_ID_CAP).toBe(200);
    expect(record(200)).toMatchObject({ deferred: 200, deferredTruncated: 0 });
    expect(record(200).deferredBattleIds).toHaveLength(200);
    expect(record(201)).toMatchObject({ deferred: 201, deferredTruncated: 1 });
    expect(record(201).deferredBattleIds).toEqual(ids(200));
    expect(Object.keys(record(0))).toEqual(RUN_KEYS);
  });

  it('a market-open run with no active battles still leaves its record', async () => {
    const { res, run } = await runHandler([]);
    expect(res.payload).toMatchObject({ evaluated: 0, message: 'No active agent battles' });
    expect(run.data).toMatchObject({ battlesTotal: 0, evaluated: 0, deferred: 0, deferredBattleIds: [], deferredTruncated: 0, wallMs: 0 });
  });

  it('a market-CLOSED invocation is not an evaluation run: no record, response unchanged', async () => {
    mocks.marketOpen = false;
    const { res, db } = await runHandler(cpuBattles('c', 2));
    expect(db.__runDocs).toEqual([]);
    expect(res.payload).toEqual({ skipped: true, reason: 'market_closed', expired: 0, duration: 0 });
  });

  it('the record goes out BEFORE the response — a function may be frozen once its response ends', async () => {
    const { res, db } = await runHandler(cpuBattles('c', 2));
    expect(db.__order).toEqual(['run_doc', 'response']);
    expect(res.sends).toBe(1);
  });

  // A battle whose rotation key cannot be read throws inside the sort — the
  // handler's outer catch, the one path no battle's own try can absorb.
  const poisoned = (id, thrown) => {
    const b = cpuBattle(id);
    Object.defineProperty(b, 'cronState', { get() { throw thrown; }, enumerable: false });
    return b;
  };
  async function runPoisoned(thrown) {
    world.battles = () => [poisoned('p1', thrown), poisoned('p2', thrown)];
    world.db = makeRunDb({ battles: [] });
    const res = makeRes(world.db.__order);
    await handler({ headers: cronHeaders() }, res);
    return res;
  }

  it('a run that THROWS after the market gate is still recorded, before its 500 (a platform kill never reaches the `finally`, and leaves no record)', async () => {
    const res = await runPoisoned(new Error('unreadable rotation key'));
    expect(res.statusCode).toBe(500);
    expect(res.payload).toEqual({ error: 'unreadable rotation key' });
    expect(world.db.__order).toEqual(['run_doc', 'response']);
    expect(world.db.__runDocs[0].data).toMatchObject({ battlesTotal: 2, evaluated: 0, deferred: 0 });
  });

  it('a thrown NON-Error still leaves a reply: the record, then a 500 — never a crash in the `finally`', async () => {
    const nothing = undefined; // what `Promise.reject()` with no reason delivers to an `await`
    const res = await runPoisoned(nothing);
    expect(res.statusCode).toBe(500);
    expect(res.payload).toEqual({ error: 'undefined' });
    expect(world.db.__order).toEqual(['run_doc', 'response']);
  });
});

describe('D2 — the write is bounded and never costs the run (TEST 5)', () => {
  it('TEST 5 — a refused write is logged; the run completes and the response is byte-identical to a recorded run', async () => {
    const fixture = () => cpuBattles('c', 6);
    const costs = { c1: TICK_MS, c2: TICK_MS, c3: TICK_MS };
    const recorded = await runHandler(fixture(), { costs });
    vi.setSystemTime(new Date(FROZEN_NOW));
    const refused = await runHandler(fixture(), { costs, runDocWrite: 'reject' });

    expect(refused.run).toBeNull();
    expect(refused.res.statusCode).toBe(200);
    expect(JSON.stringify(refused.res.payload)).toBe(JSON.stringify(recorded.res.payload));
    // …the battles were written exactly as in the recorded run…
    expect(JSON.stringify(refused.db.__writes)).toBe(JSON.stringify(recorded.db.__writes));
    // …and the loss is loud, naming the run.
    const logged = console.error.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(logged).toContain('[evalRun]');
    expect(logged).toContain(FROZEN_NOW);
    expect(logged).toContain('UNAVAILABLE');
  });

  it('a write that never answers is abandoned at 2 s and the response still goes out', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(FROZEN_NOW));
    world.battles = cpuBattles('c', 2);
    world.db = makeRunDb({ battles: world.battles, runDocWrite: 'hang' });
    const res = makeRes(world.db.__order);
    const done = handler({ headers: cronHeaders() }, res);
    await vi.advanceTimersByTimeAsync(1_999);
    expect(res.sends, 'the response must wait for the bounded write').toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(res.statusCode).toBe(200);
    expect(res.payload).toMatchObject({ evaluated: 2 });
    expect(console.error.mock.calls.map((c) => c.join(' ')).join('\n')).toContain('eval_run_write_timeout_2000ms');
  });
});

// ---------------------------------------------------------------------------
// D3 — the deferred beat

describe('D3 — the deferred beat (flag ON)', () => {
  beforeEach(() => { flags.beat = true; });

  it('TEST 3 — 30 deferred: 25 beats, to the first 25 in loop order; the run document lists all 30', async () => {
    expect(DEFERRED_BEAT_CAP).toBe(25);
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 30)];
    const { run, db } = await runHandler(battles, { costs: { c0: 291_000 } });

    const beats = beatWrites(db);
    expect(beats.map((w) => w.id)).toEqual(Array.from({ length: 25 }, (_, i) => `d${i + 1}`));
    for (const w of beats) expectBeat(w, { at: iso(291_000), runId: FROZEN_NOW });
    // The five past the cap got nothing — the run document is their record.
    expect(db.__writes.filter((w) => ['d26', 'd27', 'd28', 'd29', 'd30'].includes(w.id))).toEqual([]);
    expect(run.data.deferred).toBe(30);
    expect(run.data.deferredBattleIds).toEqual(Array.from({ length: 30 }, (_, i) => `d${i + 1}`));
    expect(run.data.deferredTruncated).toBe(0);
  });

  it('TEST 3 — 205 deferred: 25 beats, 200 ids listed and `deferredTruncated: 5` — both caps bind', async () => {
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 205)];
    const { run, db } = await runHandler(battles, { costs: { c0: 291_000 } });
    expect(beatWrites(db)).toHaveLength(25);
    expect(run.data).toMatchObject({ deferred: 205, deferredTruncated: 5 });
    expect(run.data.deferredBattleIds).toEqual(Array.from({ length: 200 }, (_, i) => `d${i + 1}`));
  });

  it('TEST 3 — under 5 s of the hard ceiling left: no beats at all, and the run document is complete', async () => {
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 30)];
    const { run, db } = await runHandler(battles, { costs: { c0: 295_001 } }); // 4.999 s left of 300 s
    expect(beatWrites(db)).toEqual([]);
    expect(run.data).toMatchObject({ deferred: 30, deferredTruncated: 0 });
    expect(run.data.deferredBattleIds).toHaveLength(30);
    expect(console.log.mock.calls.map((c) => c.join(' ')).join('\n')).toContain('[deferredBeat] no beats: 4999ms');
  });

  it('the boundary: exactly 5 s left still beats', async () => {
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 3)];
    const { db } = await runHandler(battles, { costs: { c0: 295_000 } });
    expect(beatWrites(db).map((w) => w.id)).toEqual(['d1', 'd2', 'd3']);
  });

  it('one battle\'s failed beat costs only that battle its beat', async () => {
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 3)];
    const { run, db } = await runHandler(battles, { costs: { c0: 291_000 }, missing: ['d2'] });
    expect(beatWrites(db).map((w) => w.id)).toEqual(['d1', 'd3']);
    const logged = console.error.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(logged).toContain('beat not written for battle d2');
    expect(console.log.mock.calls.map((c) => c.join(' ')).join('\n')).toContain('2/3 beat(s) written');
    expect(run.data.deferredBattleIds).toEqual(['d1', 'd2', 'd3']);
  });

  /** The handler with timers faked, so a write that never answers meets its real 2 s bound. */
  function startBoundedRun(battles, opts) {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(FROZEN_NOW));
    world.battles = battles;
    world.db = makeRunDb({ battles, ...opts });
    const res = makeRes(world.db.__order);
    return { res, done: handler({ headers: cronHeaders() }, res) };
  }
  const errors = () => console.error.mock.calls.map((c) => c.join(' ')).join('\n');
  const logs = () => console.log.mock.calls.map((c) => c.join(' ')).join('\n');

  it('beats that never answer are WAITED for, up to 2 s, then abandoned; the run document and the response follow', async () => {
    const { res, done } = startBoundedRun([cpuBattle('c0'), ...cpuBattles('d', 3)], { costs: { c0: 291_000 }, hangBeats: 'all' });
    await vi.advanceTimersByTimeAsync(1_999);
    // Still inside the bound: the beats are awaited, so neither the record nor the response has gone.
    expect(world.db.__runDocs).toEqual([]);
    expect(res.sends).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(world.db.__order).toEqual(['run_doc', 'response']);
    expect(world.db.__runDocs[0].data).toMatchObject({ deferred: 3 });
    for (const id of ['d1', 'd2', 'd3']) {
      expect(errors()).toContain(`beat unconfirmed (it may still land) for battle ${id}: deferred_beat_write_timeout_2000ms`);
    }
    expect(logs()).toContain('0/3 beat(s) written');
  });

  it('each beat is bounded ON ITS OWN: one hung write costs only its own beat and its own log line', async () => {
    const { done } = startBoundedRun([cpuBattle('c0'), ...cpuBattles('d', 3)], { costs: { c0: 291_000 }, hangBeats: ['d2'] });
    await vi.advanceTimersByTimeAsync(2_000);
    await done;
    expect(beatWrites(world.db).map((w) => w.id)).toEqual(['d1', 'd3']);
    expect(errors()).toContain('beat unconfirmed (it may still land) for battle d2');
    expect(errors()).not.toContain('beats not written');
    expect(logs()).toContain('2/3 beat(s) written for 3 deferred battle(s)');
  });

  it('the run\'s wall time INCLUDES the beats: the record is closed after them', async () => {
    const battles = [cpuBattle('c0'), ...cpuBattles('d', 3)];
    const { run, res } = await runHandler(battles, { costs: { c0: 291_000 }, beatCostMs: 1_500 });
    expect(run.data).toMatchObject({ wallMs: 292_500, endedAt: iso(292_500) });
    expect(res.payload.duration).toBe(292_500);
  });
});

describe('D3 — flag OFF (TEST 4): no status-feed write, the record and the stamp still there', () => {
  const fixture = () => [makeTickBattle({ id: 'full-1' }), cpuBattle('c1'), ...cpuBattles('d', 3)];
  const costs = { c1: 291_000 };

  it('TEST 4 — zero beats and zero writes to the deferred battles; the run document still lists them; the entry carries tickMs', async () => {
    const { run, db } = await runHandler(fixture(), { costs });
    expect(beatWrites(db)).toEqual([]);
    expect(db.__writes.filter((w) => ['d1', 'd2', 'd3'].includes(w.id))).toEqual([]);
    expect(run.data).toMatchObject({ battlesTotal: 5, evaluated: 2, deferred: 3, deferredBattleIds: ['d1', 'd2', 'd3'], triggered: 1, modelCalls: 1 });
    const final = db.__writes.find((w) => w.id === 'full-1' && Array.isArray(w.payload.evaluations));
    const entry = final.payload.evaluations.at(-1);
    // A NUMBER, never null (and never NaN — `typeof NaN` is 'number' too).
    expect(Number.isFinite(entry.tickMs), `tickMs was ${entry.tickMs}`).toBe(true);
    expect(entry.tickMs).toBeGreaterThanOrEqual(0);
    expect(Object.keys(entry).indexOf('tickMs')).toBe(Object.keys(entry).indexOf('callMs') + 1);
  });

  it('anti-vacuous: the SAME fixture with the flag on beats all three', async () => {
    flags.beat = true;
    const { db } = await runHandler(fixture(), { costs });
    expect(beatWrites(db).map((w) => w.id)).toEqual(['d1', 'd2', 'd3']);
  });
});

// ---------------------------------------------------------------------------
// D1 — tickMs, on the real processAgentBattle

describe('D1 — tickMs: admission → the authoritative final update', () => {
  async function runTick({ battle = makeTickBattle(), summary = { evaluated: 0, held: 0, triggered: 0, skipped: 0, swapped: 0 } } = {}) {
    const db = makeTickDb({ battle, rankingsDoc: makeRankingsDoc(), techDocs: makeTechDocs() });
    const finalUpdate = () => db.__updates.find((u) => Array.isArray(u.evaluations)) || null;
    return { db, summary, finalUpdate };
  }

  it('counts from the lock to the final update: time before admission is out, time after the entry is composed is in', async () => {
    const { db, summary, finalUpdate } = await runTick();
    // 1 s inside the lock transaction — BEFORE admission, so not the tick's.
    const txn = db.runTransaction.bind(db);
    let first = true;
    db.runTransaction = async (cb) => { if (first) { first = false; advance(1_000); } return txn(cb); };
    // 2 s in the first price fetch — after admission, before the entry.
    let fetched = false;
    const prices = makePriceTable();
    mocks.getStockAnalysisData.mockImplementation(async (s) => {
      if (!fetched) { fetched = true; advance(2_000); }
      return prices[s] ? { price: prices[s], daily: [] } : {};
    });
    // 3 s in the shadow log — AFTER the entry is composed, before the final update.
    mocks.logEvaluation.mockImplementation(async () => { advance(3_000); return false; });

    await processAgentBattle(db, makeTickBattle(), summary, Date.now(), new Map(), { everEnabled: false });
    const entry = finalUpdate().evaluations.at(-1);
    expect(entry.tickMs).toBe(5_000);
    expect(entry.buildMs).toBe(0);
    expect(entry.callMs).toBe(0);
    // …and the persisted document holds the same number: the restamp rode the write.
    expect(db.__store.battle.evaluations.at(-1).tickMs).toBe(5_000);
  });

  it('tickMs is one of the sanctioned timing keys, composed right after callMs', () => {
    expect(TIMING_ENTRY_KEYS).toEqual(['promptBuiltAt', 'buildMs', 'callMs', 'tickMs']);
  });

  it('absent on early exits: a CPU-passive tick and a lock-skip write no entry and no tickMs', async () => {
    const cpu = cpuBattle('c1');
    const db = makeRunDb({ battles: [cpu] });
    const summary = { evaluated: 0, held: 0, skipped: 0 };
    await processAgentBattle(db, cpu, summary, Date.now(), new Map(), { everEnabled: false });
    const locked = cpuBattle('c2', { cronState: { ...cpu.cronState, evaluatingAt: FROZEN_NOW } });
    const lockedDb = makeRunDb({ battles: [locked] });
    await processAgentBattle(lockedDb, locked, summary, Date.now(), new Map(), { everEnabled: false });
    expect(summary).toMatchObject({ evaluated: 1, lockSkipped: 1, skipped: 1 });
    const payloads = JSON.stringify([...db.__writes, ...lockedDb.__writes].map((w) => w.payload));
    expect(payloads).not.toContain('tickMs');
    expect(payloads).not.toContain('"evaluations"');
  });

  it('`modelCalls` counts a DISPATCHED call even when it throws', async () => {
    const { db, summary, finalUpdate } = await runTick();
    mocks.create.mockImplementation(async () => { throw Object.assign(new Error('overloaded'), { status: 529 }); });
    await processAgentBattle(db, makeTickBattle(), summary, Date.now(), new Map(), { everEnabled: false });
    expect(summary.modelCalls).toBe(1);
    expect(finalUpdate().evaluations.at(-1).haikuError).not.toBeNull();
    expect(Number.isFinite(finalUpdate().evaluations.at(-1).tickMs)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// The rules posture, in the DEFAULT run (the emulator suite is not in CI)

/**
 * The statements of every `match <path> {` block whose path matches `pathRe`,
 * comments stripped, NESTED blocks included (a nested grant is a new surface).
 */
function ruleBlocks(text, pathRe) {
  const blocks = [];
  const re = new RegExp(`match ${pathRe.source} \\{`, 'g');
  while (re.exec(text) !== null) {
    let depth = 1;
    let i = re.lastIndex;
    for (; i < text.length && depth > 0; i += 1) {
      if (text[i] === '{') depth += 1;
      else if (text[i] === '}') depth -= 1;
    }
    const body = text.slice(re.lastIndex, i - 1);
    blocks.push(body.split('\n').map((l) => l.replace(/\/\/.*$/, '').trim()).filter(Boolean));
  }
  return blocks;
}

describe('firestore.rules — agentEvalRuns is server-only (source tripwire)', () => {
  const rules = readFileSync(resolve(HERE, '../../firestore.rules'), 'utf8');

  it('exactly ONE block for the collection, and it says exactly `allow read, write: if false;` (proven against the emulator in test/rules/agentEvalRunsDenials.rules.mjs)', () => {
    expect(ruleBlocks(rules, /\/agentEvalRuns\/\{[^}/]+\}/)).toEqual([['allow read, write: if false;']]);
    // Every mention of the collection is that block or its comment — no second path names it.
    const named = rules.split('\n').filter((l) => l.includes('agentEvalRuns') && !l.trim().startsWith('//'));
    expect(named.map((l) => l.trim())).toEqual(['match /agentEvalRuns/{runId} {']);
  });

  it('no wildcard-first path can grant it either: the root default-deny, and recursive matches pinned to ANOTHER named collection', () => {
    // `/{a}` or `/{a}/{b}/…` — any path whose FIRST segment is a wildcard could name the collection — unless
    // its LAST collection segment is a fixed name: pilot P1a's collection-group read
    // `/{path=**}/hypothesisVersions/{versionId}` matches hypothesisVersions documents and nothing else.
    const heads = [...rules.matchAll(/match (\/\{[^\n]*?\}) \{/g)].map((m) => m[1]);
    expect(heads).toEqual(['/{path=**}/hypothesisVersions/{versionId}', '/{document=**}']);
    for (const head of heads.filter((h) => h !== '/{document=**}')) {
      expect(head).toMatch(/^\/\{[a-z]+=\*\*\}\/(?!agentEvalRuns\/)[A-Za-z]+\/\{[^}/]+\}$/);
    }
    expect(ruleBlocks(rules, /\/\{document=\*\*\}/)).toEqual([['allow read, write: if false;']]);
  });
});

// ---------------------------------------------------------------------------
// The cockpit's own release switch (build prompt BUILD_PROMPT_COCKPIT_RELEASE_SWITCH): the handler
// reads the control document ONCE per run — after the active battles are known, before the first
// battle resolves its calls mode — and never in a run that evaluates nothing.
describe('the release cohort — the control view is read once per run, before the loop', () => {
  /** Run the real handler over `battles`, logging every collection the handler touches, in order. */
  async function runLogged(battles, { query } = {}) {
    world.battles = battles;
    world.db = makeRunDb({ battles });
    const seq = [];
    const collection = world.db.collection.bind(world.db);
    world.db.collection = (name) => { seq.push(name); return collection(name); };
    const res = makeRes(world.db.__order);
    await handler({ headers: cronHeaders(), query }, res);
    return { res, seq };
  }
  it('three battles → exactly ONE read of cockpitConfig, and it comes before every battle tick', async () => {
    const { seq } = await runLogged([cpuBattle('c1'), cpuBattle('c2'), cpuBattle('c3')]);
    expect(seq.filter((n) => n === 'cockpitConfig')).toHaveLength(1);
    // Every battle's own tick (one `agentBattles` access each) comes AFTER the one control read.
    const after = seq.slice(seq.indexOf('cockpitConfig') + 1);
    expect(after.filter((n) => n === 'agentBattles').length).toBeGreaterThanOrEqual(3);
  });
  it('no active battle → no read; the settle-only run → no read', async () => {
    expect((await runLogged([])).seq).not.toContain('cockpitConfig');
    expect((await runLogged([cpuBattle('c1')], { query: { mode: 'settle' } })).seq).not.toContain('cockpitConfig');
  });
  it("global 'off' and 'shadow' → no read (nothing to learn below 'on')", async () => {
    for (const mode of ['off', 'shadow']) {
      flags.callsMode = mode;
      expect((await runLogged([cpuBattle('c1')])).seq, mode).not.toContain('cockpitConfig');
    }
  });
  it('a control read that throws cannot fail the run: the battles still evaluate', async () => {
    world.battles = [cpuBattle('c1')];
    world.db = makeRunDb({ battles: world.battles });
    const collection = world.db.collection.bind(world.db);
    world.db.collection = (name) => { if (name === 'cockpitConfig') throw new Error('control down'); return collection(name); };
    const res = makeRes(world.db.__order);
    await handler({ headers: cronHeaders() }, res);
    expect(res.statusCode).toBe(200);
    expect(res.payload.evaluated).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// The release cohort, through the REAL handler and a REAL model-calling check (build prompt
// BUILD_PROMPT_COCKPIT_RELEASE_SWITCH): a non-allowlisted, agent-mode, real-owner battle is checked
// `on` — the request carries the `on` tool with `declarations` — only when the control document
// admits it. Absent, disabled, malformed, a read error, a League battle and a CPU seat get the base
// tool, byte for byte: the dark state changes nothing the model sees.
describe('the release cohort — what the model is sent', () => {
  const CONTROL = { shareBp: 10000, disabled: false, salt: 'salt-a' };
  /** Run the handler over one battle with the control document served through the wrapped `collection`; return the model request. */
  async function requestFor(battle, control, { throws = false } = {}) {
    world.battles = [battle];
    world.db = makeRunDb({ battles: [battle] });
    const collection = world.db.collection.bind(world.db);
    world.db.collection = (name) => (name === 'cockpitConfig'
      ? { doc: () => ({ get: async () => { if (throws) throw new Error('control down'); return { exists: control !== undefined, data: () => control }; } }) }
      : collection(name));
    const res = makeRes(world.db.__order);
    await handler({ headers: cronHeaders() }, res);
    expect(mocks.create, 'the check dispatched exactly one model call').toHaveBeenCalledTimes(1);
    const request = mocks.create.mock.calls[0][0];
    mocks.create.mockClear();
    return request;
  }
  const { buildTradeDecisionTool, TRADE_DECISION_TOOL } = cronTool;
  afterEach(async () => { const { resetReleaseView } = await import('../_utils/callRecords/release.js'); resetReleaseView(); });

  it('in the cohort → the `on` tool (with `declarations`), exactly the one buildTradeDecisionTool({ declarations: \'on\' }) builds', async () => {
    const req = await requestFor(makeTickBattle({ id: 'cohort-1' }), CONTROL);
    expect(req.tools[0].input_schema.properties.declarations).toBeTruthy();
    expect(req.tools[0]).toEqual(buildTradeDecisionTool({ declarations: 'on' }));
  });

  it('no document, a disabled one, a malformed one, a failing read, League and a CPU-owned battle → the BASE tool, with no `declarations`', async () => {
    const cases = [
      [makeTickBattle({ id: 'a' }), undefined, {}, 'no document'],
      [makeTickBattle({ id: 'b' }), { ...CONTROL, disabled: true }, {}, 'disabled'],
      [makeTickBattle({ id: 'c' }), { ...CONTROL, shareBp: 'all' }, {}, 'malformed'],
      [makeTickBattle({ id: 'd' }), CONTROL, { throws: true }, 'a failing read'],
      [makeTickBattle({ id: 'e', gameMode: 'baggerbomb_tournament' }), CONTROL, {}, 'League'],
      [makeTickBattle({ id: 'f', ownerId: 'cpu-2' }), CONTROL, {}, 'a CPU-owned battle'],
    ];
    for (const [battle, control, opts, why] of cases) {
      const req = await requestFor(battle, control, opts);
      expect(req.tools[0].input_schema.properties.declarations, why).toBeUndefined();
      expect(req.tools[0], why).toEqual(TRADE_DECISION_TOOL);
    }
  });
});
