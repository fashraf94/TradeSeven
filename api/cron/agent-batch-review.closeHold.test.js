// api/cron/agent-batch-review.closeHold.test.js
//
// Pilot audit, item D: the day's one review is written AFTER the day has closed.
//
// The job's first run is 20:25 UTC. In summer that is 4:25 PM ET, after the close; all winter it is 3:25 PM ET, 35
// minutes before it. The winter run reviewed battles that were still being played, and since a day has one review, the
// run after the close found "already reviewed": the day was told from a score the last half hour could still change.
//
// The REAL job at its real run times, on made-up battles, with a made-up model answer. No model is called.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';
import { MAINTAINED_HOLIDAY_YEARS, getSessionForDate } from '../../src/utils/marketCalendar.js';

withCronTestSecret();
const model = vi.hoisted(() => ({ calls: [] }));
const store = vi.hoisted(() => ({ battles: new Map() }));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    constructor() {
      this.messages = {
        create: async (args) => {
          model.calls.push(args);
          return { content: [{ type: 'tool_use', name: 'submit_batch_review', input: { selfGrade: 'B', lessonLearned: 'L', daySummary: `call ${model.calls.length}`, proposedRules: [] } }] };
        },
      };
    }
  },
}));
vi.mock('../_utils/marketDataCache.js', () => ({ getStockAnalysisData: vi.fn(async () => ({ price: { current: 100 } })) }));
vi.mock('../_utils/gemmaClient.js', () => ({
  callGemmaVoice: vi.fn(async () => '{"response":"Debrief."}'),
  parseVoiceLayerResponse: vi.fn(() => ({ response: 'Debrief.' })),
}));
vi.mock('firebase-admin/firestore', () => ({ FieldValue: { arrayUnion: (...v) => ({ __arrayUnion: v }), serverTimestamp: () => 'ts', delete: () => null } }));
vi.mock('../_utils/firebaseAdmin.js', () => {
  const snapOf = (b) => ({ id: b.id, exists: true, data: () => { const { id: _id, ...rest } = b; return rest; } });
  const battles = {
    where: (field, _op, value) => {
      const rows = () => [...store.battles.values()].filter((b) => b[field] === value);
      const q = (n) => ({ limit: (m) => q(m), get: async () => ({ docs: rows().slice(0, n).map(snapOf) }) });
      return q(Infinity);
    },
    doc: (id) => ({
      get: async () => snapOf(store.battles.get(id)),
      update: async (patch) => { store.battles.set(id, { ...store.battles.get(id), ...patch }); },
    }),
  };
  const agents = { doc: (id) => ({ get: async () => ({ id, exists: true, data: () => ({ name: 'Agent', archetype: 'analyst' }) }), update: async () => {}, set: async () => {} }) };
  return { getFirebaseAdmin: () => ({ collection: (c) => (c === 'agentBattles' ? battles : agents) }) };
});

const { default: handler, isBeforeTodaysClose } = await import('./agent-batch-review.js');

const battle = (id, tradingDays, over = {}) => ({
  id, agentId: 'agent-1', ownerId: 'owner-1', status: 'active', timing: { tradingDays },
  trades: [], evaluations: [{ day: 1, decision: 'HOLD' }], proposalHistory: [], dailyReviews: [], statusFeed: [], chatExchanges: [],
  scoreState: { currentScore: 10, activeScore: 10, bankedScore: 0, bankedBadgePoints: { total: 0 } },
  agentContext: { agentName: 'Agent' }, battleLedger: [], dailyGrades: {}, ...over,
});
const put = (b) => store.battles.set(b.id, b);
const reviews = (id) => store.battles.get(id).dailyReviews;
const score = (id, value) => put({ ...store.battles.get(id), scoreState: { ...store.battles.get(id).scoreState, currentScore: value } });
const complete = (id, iso) => put({ ...store.battles.get(id), status: 'completed', completedAt: iso, reviewPending: true });
const promptOf = (i) => model.calls[i]?.messages?.[0]?.content ?? '';

/** One run of the job at the time the scheduler would fire it. */
async function run(iso) {
  vi.setSystemTime(new Date(iso));
  const res = { statusCode: null, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  await handler({ headers: cronHeaders(), query: {} }, res);
  expect(res.statusCode).toBe(200);
  return res.body;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  store.battles.clear();
  model.calls = [];
  for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('a winter day: Monday, December 28, 2026 closes at 21:00 UTC', () => {
  const DAY = '2026-12-28';

  it('D1 the 3:25 PM ET run writes no review, asks no model, and says one battle waits', async () => {
    put(battle('b1', [DAY]));
    const out = await run(`${DAY}T20:25:00Z`);
    expect(reviews('b1')).toEqual([]);
    expect(model.calls).toHaveLength(0);
    expect(out).toEqual({ reviewed: 0, skipped: 0, errors: 0, details: [], waitingForClose: 1 });
  });

  it('D2 a battle that ends at the close is reviewed after it, once, from its final score', async () => {
    put(battle('b1', [DAY]));
    await run(`${DAY}T20:25:00Z`);                  // score 10
    score('b1', 55);                                 // the last half hour
    complete('b1', `${DAY}T21:00:20Z`);
    await run(`${DAY}T21:25:00Z`);
    await run(`${DAY}T22:25:00Z`);
    expect(model.calls).toHaveLength(1);
    expect(promptOf(0)).toContain('Score: 55');
    expect(reviews('b1').map((r) => r.date)).toEqual([DAY]);
    expect(store.battles.get('b1').reviewPending).toBe(false);
  });

  it('D3 a battle with days still to play is reviewed after each close, once', async () => {
    put(battle('b1', [DAY, '2026-12-29']));
    for (const at of ['20:25', '21:25', '22:25']) await run(`${DAY}T${at}:00Z`);
    expect(reviews('b1').map((r) => r.date)).toEqual([DAY]);
    expect(model.calls).toHaveLength(1);
  });

  it('D4 a battle already over is reviewed before the close all the same: its numbers are final', async () => {
    put(battle('over', ['2026-12-27']));
    complete('over', '2026-12-28T02:00:00Z');
    put(battle('playing', [DAY]));
    const out = await run(`${DAY}T20:25:00Z`);
    expect(reviews('over')).toHaveLength(1);
    expect(reviews('playing')).toEqual([]);
    expect(out).toMatchObject({ reviewed: 1, waitingForClose: 1 });
  });

  it('D5 a battle in both lists is one battle, and it does not wait', async () => {
    put(battle('b1', [DAY]));
    put({ ...store.battles.get('b1'), reviewPending: true, completedAt: `${DAY}T19:00:00Z` }); // still "active" to the other query
    const out = await run(`${DAY}T20:25:00Z`);
    expect(reviews('b1')).toHaveLength(1);
    expect(out).not.toHaveProperty('waitingForClose');
  });
});

describe('the days on which nothing changes', () => {
  it('DC1 summer, July 15, 2026: 20:25 UTC is 25 minutes after the close, and the review is written', async () => {
    put(battle('b1', ['2026-07-15']));
    const out = await run('2026-07-15T20:25:00Z');
    expect(reviews('b1')).toHaveLength(1);
    expect(out).toEqual({ reviewed: 1, skipped: 0, errors: 0, details: [expect.objectContaining({ battleId: 'b1', status: 'reviewed' })] });
  });

  it('DC2 an early close in winter, December 24, 2026: 20:25 UTC is after the 18:00 UTC close', async () => {
    put(battle('b1', ['2026-12-24']));
    await run('2026-12-24T20:25:00Z');
    expect(reviews('b1')).toHaveLength(1);
  });

  it('DC3 a weekday holiday, January 1, 2027: nothing waits, and a day nobody played has nothing to review', async () => {
    put(battle('b1', ['2027-01-04'], { evaluations: [] }));
    const out = await run('2027-01-01T20:25:00Z');
    expect(out).toMatchObject({ reviewed: 0, skipped: 1 });
    expect(out).not.toHaveProperty('waitingForClose');
  });

  it('DC4 no battle at all: the same short answer as before, at any hour', async () => {
    expect(await run('2026-12-28T20:25:00Z')).toEqual({ reviewed: 0, message: 'No active agent battles' });
  });
});

describe('the close the job waits for is the calendar’s', () => {
  it('the last millisecond before the close is before it; the close itself is not', () => {
    for (const day of ['2026-12-28', '2026-12-24', '2026-07-15', '2027-11-26', '2027-03-12', '2027-03-15']) {
      const { closeMs } = getSessionForDate(day);
      expect([day, isBeforeTodaysClose(closeMs - 1), isBeforeTodaysClose(closeMs)]).toEqual([day, true, false]);
    }
  });

  it('a weekend, a holiday and a year the calendar does not hold are never "before the close"', () => {
    for (const iso of ['2026-12-26T15:00:00Z', '2027-01-01T15:00:00Z', '2027-12-24T15:00:00Z', '2028-03-01T15:00:00Z']) {
      expect([iso, isBeforeTodaysClose(Date.parse(iso))]).toEqual([iso, false]);
    }
  });

  it('the day is New York’s: a run by hand at 8:30 PM there, when the date in London is already tomorrow’s, waits for nothing', () => {
    for (const iso of ['2026-12-29T01:30:00Z', '2026-07-16T00:30:00Z']) {
      expect([iso, isBeforeTodaysClose(Date.parse(iso))]).toEqual([iso, false]);
    }
  });

  it('on every trading day of every maintained year, at least two of the runs come after the close', () => {
    const { crons } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
    const [{ schedule }] = crons.filter((c) => c.path === '/api/cron/agent-batch-review');
    const [, minute, hours] = /^(\d+) ([\d,]+) \* \* 1-5$/.exec(schedule);
    const few = [];
    let days = 0;
    for (const year of MAINTAINED_HOLIDAY_YEARS) {
      for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86_400_000) {
        const day = new Date(t).toISOString().slice(0, 10);
        const session = getSessionForDate(day);
        if (!session?.isTradingDay) continue;
        days += 1;
        const after = hours.split(',').filter((h) => t + (Number(h) * 60 + Number(minute)) * 60_000 >= session.closeMs);
        if (after.length < 2) few.push([day, after]);
      }
    }
    expect(days).toBeGreaterThan(500);
    expect(few).toEqual([]);
  });
});
