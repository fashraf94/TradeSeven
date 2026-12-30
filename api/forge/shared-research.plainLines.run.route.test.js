// api/forge/shared-research.plainLines.run.route.test.js
//
// Plain plan ideas, Part B, THROUGH A RUN'S ADVANCE (the review of 28 Dec 2026: no row ran the second call through a
// run, where three forms finish side by side in one request). The route's own handler, with `run` `start` and `run`
// `advance` only, on the store double that keeps a transaction's conflicts and the read-before-write rule; the model
// and the search are fakes (no network). The plain lines' switch is a double, so its three settings run whatever ships.
// What is held:
//   - SWITCH ON: each of a direction's three forms gets its own second call, after its own form is stored complete,
//     under its own reservation; all three are settled and nothing stays open; the run ends as it does today;
//   - the call is sent the route word `area` and nothing of the direction: not the typed words, not the area's words,
//     not the sentence a plan opens with;
//   - THE CLOCK IS THE REQUEST'S, shared by the three forms: time that passed anywhere in the request counts for each
//     of them, and with under 2.5 seconds left no call is made and every form still finishes;
//   - THE JOB that finishes a run after the app closes (api/cron/direction-plans-job.js) takes the route's own step, so
//     a run moved only by the job's pass gets the same call. The pass is run here as the cron file wires it, with
//     stepFormClosing itself; the job's own switch is the cron file's to read and is not part of this;
//   - THE QUESTION ALONE (the switch's middle setting): each form's call asks for the question alone and no plain test is
//     stored, on a screen or by the job;
//   - SWITCH OFF: a run makes no such call and stores no plain line, on a screen or by the job.
// The model fake answers by what it is asked (the step's schema), never by the order of the calls. Every sentence here
// is made up; the plain lines are filler about kettles and lanterns. The companies are the stock list's own, as in the
// run's own route test (shared-research.run.route.test.js): the route opens a form only for a listed stock.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeRaceFirestore } from '../_utils/directionPlans/__fixtures__/raceFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const state = vi.hoisted(() => ({ plain: 'off', user: { uid: 'u1' }, db: null, turns: [], answer: null, retrievals: [], logs: [], onRetrieval: null }));

vi.mock('../../src/config/plainLinesFlags.js', () => ({ get PLAIN_LINES_MODE() { return state.plain; } }));
vi.mock('../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'on',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  SHARED_RESEARCH_FORM_MODE: 'allowlist',
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => true }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, runTurn: async (args) => { state.turns.push(args); return state.answer(args); } };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => {
      state.retrievals.push(args);
      if (state.onRetrieval) state.onRetrieval(args);
      return { items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() };
    },
  };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler, stepFormClosing } = await import('./shared-research.js');
const { runJobPass, jobStepOf, JOB_STALLED_MS } = await import('../_utils/directionPlans/job.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { FORM_SCHEMAS, FORM_READ_SCHEMA, FORM_AREA_SCHEMA } = await import('../_utils/sharedResearch/formSchema.js');
const { PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION } = await import('../_utils/plainLines/prompt.js');
const { PLAIN_LINES_SCHEMA } = await import('../_utils/plainLines/lines.js');

const UID = 'u1';
const NOW_MS = Date.parse('2026-12-17T15:00:00.000Z');
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const NAME = { NVDA: 'Nvidia', AVGO: 'Broadcom', MSFT: 'Microsoft', ETN: 'Eaton', DE: 'Deere', CAT: 'Caterpillar' };
const SYMBOLS = ['NVDA', 'AVGO', 'MSFT'];
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const DIRECTION = 'I like AI stocks. How can we play them?';
const AREA = 'AI chips and servers';
const SELLS = 'sells chips that AI data center builders pay for';
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';

const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const turnOk = (output, over = {}) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn', ...over });
const READ = () => turnOk({ reading: 'direction', area: AREA, company: null, noneKind: null, plain: 'How I read the words.' }, { usage: { input: 300, output: 40 }, elapsedMs: 400, costUsd: 0.001 });
const AREA_STEP = () => turnOk({
  findings: SYMBOLS.map((s, i) => ({ tempId: `t${i + 1}`, kind: 'relationship', fact: `${NAME[s]} sells chips to the companies building AI data centers.`, symbol: s, company: NAME[s], item: i + 1, date: null })),
  sellers: SYMBOLS.map((s) => ({ name: NAME[s], symbol: s })),
  candidates: SYMBOLS.map((s, i) => ({ name: NAME[s], symbol: s, role: 'Product owner', sells: `${NAME[s]} ${SELLS}.`, ifRight: 'gains', link: `t${i + 1}` })),
  context: [],
  plain: 'These companies sell chips into AI data centers.',
});
/** A fill that completes the form of `symbol`, with a test the model writes in plain words (kind `news`). */
const fillOf = (symbol) => {
  const [p1, p2] = ['CAT', 'DE', 'ETN'];
  return turnOk({
    findings: [
      { tempId: 't1', kind: 'earnings_fact', fact: `${NAME[symbol]} reported fiscal fourth-quarter sales down 11 percent.`, symbol, company: NAME[symbol], item: 1, date: null },
      { tempId: 't2', kind: 'coverage', fact: `${NAME[p1]} sells machines that compete with ${NAME[symbol]}.`, symbol: p1, company: NAME[p1], item: 2, date: null },
      { tempId: 't3', kind: 'relationship', fact: `${NAME[p2]} supplies electrical parts to ${NAME[symbol]}.`, symbol: p2, company: NAME[p2], item: 3, date: null },
    ],
    question: `Will ${NAME[symbol]}'s sales keep falling through next year?`,
    fact: 't1',
    wrongIf: { text: `${NAME[symbol]} says fewer buyers came back than a year before.`, check: 'news', direction: null, percent: null, date: null, figure: null, refs: ['t1'] },
    peers: [
      { name: NAME[p1], symbol: p1, relation: 'competitor', why: `${NAME[p1]} competes with ${NAME[symbol]} for the same buyers.`, ref: 't2' },
      { name: NAME[p2], symbol: p2, relation: 'supplier', why: `${NAME[p2]} supplies parts that go into what ${NAME[symbol]} sells.`, ref: 't3' },
    ],
    whatToCheck: `Whether ${NAME[symbol]}'s orders keep falling.`,
    plain: `${NAME[symbol]} reported lower sales.`,
  });
};
const chosenIn = (args) => {
  const line = /The chosen stock: ([^\n]*)/.exec(args.user)?.[1] ?? '';
  return Object.keys(NAME).find((s) => line.includes(`(${s})`) || line.includes(s)) ?? null;
};
const PLAIN = () => turnOk({ plainTest: LINE, plainQuestion: ASKED, end: 'done' }, { usage: { input: 1234, output: 56 }, elapsedMs: 1500, costUsd: 0.003028 });
const isPlainTurn = (args) => args.schema === PLAIN_SCHEMA_BOTH || args.schema === PLAIN_SCHEMA_QUESTION;
/** The model fake, by what it is asked. A missing answer is a test's mistake. */
const answers = (args) => {
  if (args.schema === FORM_READ_SCHEMA) return READ();
  if (args.schema === FORM_AREA_SCHEMA) return AREA_STEP();
  if (args.schema === FORM_SCHEMAS.fill) return fillOf(chosenIn(args));
  if (isPlainTurn(args)) return PLAIN();
  throw new Error('test: no model answer for this step');
};

let env;
const sessions = () => [...env.store.keys()].filter((p) => p.startsWith('sharedResearchSessions/')).map((p) => env.doc(p));
const ops = () => [...env.store.keys()].filter((p) => p.startsWith(`playerSpend/${UID}/ops/`)).map((p) => env.doc(p));
const plainOps = () => ops().filter((o) => o.purpose === 'plain_lines');
/** Drive a run with start and advance only until it is over: the last answer and the POSTs made. */
async function drive() {
  const first = await post({ action: 'run', op: 'start', requestId: 'req-run-1', text: DIRECTION });
  expect(first.statusCode, JSON.stringify(first.body)).toBe(200);
  let run = first.body.run;
  let posts = 1;
  while (!['done', 'stopped'].includes(run.state) && posts < 12) {
    const r = await post({ action: 'run', op: 'advance', runId: run.runId });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    posts += 1;
    run = r.body.run;
  }
  return { run, posts };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW_MS);
  env = makeRaceFirestore({ 'agents/agent-1': AGENT });
  Object.assign(state, { plain: 'off', user: { uid: UID }, db: makeMaskedDb(env.db).db, turns: [], retrievals: [], logs: [], answer: answers, onRetrieval: null });
});
afterEach(() => { vi.useRealTimers(); });

describe('SWITCH ON: a direction\'s three forms, finished side by side in one request', () => {
  beforeEach(() => { state.plain = 'both'; });

  it('each form gets its own second call under its own reservation; all are settled, nothing stays open, and the run ends as it does today', async () => {
    const { run, posts } = await drive();
    expect([run.state, run.finished, posts]).toEqual(['done', 3, 4]);
    expect(run.forms.map((f) => [f.symbol, f.state])).toEqual(SYMBOLS.map((s) => [s, 'finished']));
    // the model: one read, one area step, a fill for each form, and one second call for each form
    expect(state.turns.filter((t) => t.schema === FORM_SCHEMAS.fill)).toHaveLength(3);
    expect(state.turns.filter(isPlainTurn)).toHaveLength(3);
    expect(state.turns).toHaveLength(8);
    // each session holds its own lines, written from its own stored test and question
    const stored = sessions();
    expect(stored).toHaveLength(3);
    for (const s of stored) {
      expect(s.form.state).toBe('complete');
      expect(s.plainLines).toMatchObject({
        schema: PLAIN_LINES_SCHEMA, state: 'done', route: 'area',
        call: { made: true, failed: null, timedOut: false, budgetMs: 6000, inputTokens: 1234, outputTokens: 56 },
        test: { by: 'model', written: LINE, shown: LINE, refused: null, keeps: true },
        question: { by: 'model', written: ASKED, shown: ASKED, refused: null },
      });
    }
    // the money: a reservation for each of the eight calls, each closed; the three second calls each under their own
    expect(ops()).toHaveLength(8);
    expect(ops().every((o) => o.state === 'settled')).toBe(true);
    expect(plainOps()).toHaveLength(3);
    expect(new Set(plainOps().map((o) => o.opId ?? o.id)).size).toBe(3);
    expect(env.doc(`playerSpend/${UID}`).open).toEqual({});
  });

  it('the call is sent the route word `area` and nothing of the direction: not the typed words, not the area\'s words, not the sentence a plan opens with', async () => {
    await drive();
    const sent = state.turns.filter(isPlainTurn);
    expect(sent).toHaveLength(3);
    for (const t of sent) {
      expect(t.system).toBe(PLAIN_SYSTEM_BOTH);
      expect(t.user).toMatch(/^Company: [^\n]+\nWhere the plan came from: area\n/);
      const all = `${t.system}\n${t.user}\n${JSON.stringify(t.schema)}`;
      for (const never of [DIRECTION, 'I like AI stocks', AREA, SELLS, 'How I read the words', 'reported fiscal fourth-quarter']) expect(all, never).not.toContain(never);
    }
    // each call names its own company, and the three name three
    expect(new Set(sent.map((t) => /^Company: ([^\n]+)\n/.exec(t.user)[1])).size).toBe(3);
    // the other calls of the run are sent nothing of a plain line
    for (const t of state.turns.filter((x) => !isPlainTurn(x))) expect(`${t.system}\n${t.user}`).not.toMatch(/kettle|lantern/);
  });

  it.each([
    ['21 seconds passed before the first form\'s search answered: each of the three calls gets the 5.5 seconds left to second 26.5', 21_000, 5500],
    ['20 seconds passed: each gets its 6 seconds', 20_000, 6000],
  ])('THE CLOCK IS THE REQUEST\'S, shared by the three forms: %s', async (_what, passedMs, budgetMs) => {
    // the time passes inside the request that fills the forms, at the first search of that request
    state.onRetrieval = () => {
      if (state.retrievals.length === 2 && passedMs > 0) vi.setSystemTime(Date.now() + passedMs);
    };
    const { run } = await drive();
    expect([run.state, run.finished]).toEqual(['done', 3]);
    expect(state.retrievals.length).toBeGreaterThanOrEqual(4);
    expect(sessions().map((s) => s.plainLines.call.budgetMs)).toEqual([budgetMs, budgetMs, budgetMs]);
    expect(sessions().every((s) => s.plainLines.call.made === true)).toBe(true);
  });

  it('under 2.5 seconds left for all three: no second call, nothing more set aside, the lines missing as `no_time`, and every form still finishes', async () => {
    state.onRetrieval = () => { if (state.retrievals.length === 2) vi.setSystemTime(Date.now() + 24_500); };
    const { run } = await drive();
    expect([run.state, run.finished]).toEqual(['done', 3]);
    expect(state.turns.filter(isPlainTurn)).toHaveLength(0);
    expect(plainOps()).toHaveLength(0);
    for (const s of sessions()) {
      expect(s.form.state).toBe('complete');
      expect(s.plainLines).toMatchObject({ state: 'done', call: { made: false, why: 'no_time' }, test: { shown: null, refused: { reason: 'missing', category: 'no_time' } }, question: { shown: null, refused: { reason: 'missing', category: 'no_time' } } });
    }
    expect(ops().every((o) => o.state === 'settled')).toBe(true);
    expect(env.doc(`playerSpend/${UID}`).open).toEqual({});
  });
});

describe('THE JOB THAT FINISHES A RUN AFTER THE APP CLOSES takes the route\'s own step: the second call is made there too', () => {
  /**
   * One pass of the job as api/cron/direction-plans-job.js wires it, with the route's own step, a minute and more after
   * the last move. `beganAgoMs`: how long the function had been running when this pass was handed its work.
   */
  async function pass(beganAgoMs = 0) {
    vi.setSystemTime(Date.now() + JOB_STALLED_MS + 60_000);
    return runJobPass({ db: state.db, t0: Date.now() - beganAgoMs, now: () => Date.now(), step: jobStepOf(stepFormClosing), admissionOf: () => 'owner', noticeAcceptedOf: async () => true });
  }
  /** Start a run on a screen, then let only the job move it: the passes' counts, and the run as stored. */
  async function finishedByTheJob({ beganAgoMs = 0 } = {}) {
    const first = await post({ action: 'run', op: 'start', requestId: 'req-run-1', text: DIRECTION });
    expect(first.statusCode, JSON.stringify(first.body)).toBe(200);
    const runId = first.body.run.runId;
    const passes = [];
    while (passes.length < 8 && env.doc(`sharedResearchSessions/${runId}`).run.open === true) passes.push(await pass(beganAgoMs));
    return { passes, run: env.doc(`sharedResearchSessions/${runId}`).run };
  }

  it('SWITCH ON: every form the job finishes gets its second call, counted from the function\'s own start, and its money is closed', async () => {
    state.plain = 'both';
    const { passes, run } = await finishedByTheJob();
    expect(run.open).toBe(false);
    expect(passes.every((c) => c.failed === 0)).toBe(true);
    expect(passes.reduce((n, c) => n + c.advanced, 0)).toBeGreaterThanOrEqual(1);
    expect(state.turns.filter((t) => t.schema === FORM_SCHEMAS.fill)).toHaveLength(3);
    expect(state.turns.filter(isPlainTurn)).toHaveLength(3);
    const stored = sessions().filter((s) => s.form?.state === 'complete');
    expect(stored).toHaveLength(3);
    for (const s of stored) {
      expect(s.plainLines).toMatchObject({ schema: PLAIN_LINES_SCHEMA, state: 'done', route: 'area', call: { made: true, budgetMs: 6000 }, test: { by: 'model', shown: LINE }, question: { by: 'model', shown: ASKED } });
    }
    expect(plainOps()).toHaveLength(3);
    expect(ops().every((o) => o.state === 'settled')).toBe(true);
    expect(env.doc(`playerSpend/${UID}`).open).toEqual({});
  });

  // THE CLOCK THE TITLE ABOVE NAMES (the review of 28 Dec 2026, LK-3): in the row above no time passes inside a pass,
  // so its 6 seconds would come out for any start. Here time passes, and the call gets what is left to second 26.5
  // of THE FUNCTION, not of the step.
  it.each([
    ['21 seconds pass inside the pass, at its first search', 0, 21_000, 5500],
    ['the function had run 4 seconds before the pass took the run, and 17 more pass at its first search', 4_000, 17_000, 5500],
    ['the function had run 4 seconds, and 16 more pass: the 6 seconds are whole', 4_000, 16_000, 6000],
    ['the function had run 4 seconds, and 20.5 more pass: 2 seconds are left, under the least, so no call is made', 4_000, 20_500, null],
  ])('SWITCH ON, THE JOB\'S CLOCK IS THE FUNCTION\'S OWN START: %s', async (_what, beganAgoMs, passedMs, budgetMs) => {
    state.plain = 'both';
    // the first search of the pass that fills the forms (the run's start made the one before it)
    let moved = false;
    state.onRetrieval = () => {
      if (!moved && state.retrievals.length === 2) { moved = true; vi.setSystemTime(Date.now() + passedMs); }
    };
    const { run } = await finishedByTheJob({ beganAgoMs });
    expect(run.open).toBe(false);
    expect(moved).toBe(true);
    const stored = sessions().filter((x) => x.form?.state === 'complete');
    expect(stored).toHaveLength(3);
    if (budgetMs === null) {
      expect(state.turns.filter(isPlainTurn)).toHaveLength(0);
      expect(stored.map((x) => [x.plainLines.call.made, x.plainLines.call.why])).toEqual([[false, 'no_time'], [false, 'no_time'], [false, 'no_time']]);
    } else {
      expect(state.turns.filter(isPlainTurn)).toHaveLength(3);
      expect(stored.map((x) => x.plainLines.call.budgetMs)).toEqual([budgetMs, budgetMs, budgetMs]);
    }
    expect(ops().every((o) => o.state === 'settled')).toBe(true);
    expect(env.doc(`playerSpend/${UID}`).open).toEqual({});
  });

  it('THE QUESTION ALONE: the job\'s step asks for the question alone, and stores no plain test', async () => {
    state.plain = 'question';
    const { run } = await finishedByTheJob();
    expect(run.open).toBe(false);
    expect(state.turns.filter(isPlainTurn).map((t) => t.schema === PLAIN_SCHEMA_QUESTION)).toEqual([true, true, true]);
    const stored = sessions().filter((x) => x.form?.state === 'complete');
    expect(stored.map((x) => [x.plainLines.test.refused, x.plainLines.test.shown, x.plainLines.question.shown])).toEqual(Array(3).fill([{ reason: 'missing', category: 'question_alone' }, null, ASKED]));
  });

  it('SWITCH OFF: the job fills the three forms as it does today, makes no such call and stores no plain line', async () => {
    const { passes, run } = await finishedByTheJob();
    expect(run.open).toBe(false);
    // the forms were filled: a job whose steps all failed and closed the run would not pass here
    expect(passes.every((c) => c.failed === 0)).toBe(true);
    expect(state.turns.filter((t) => t.schema === FORM_SCHEMAS.fill)).toHaveLength(3);
    expect(sessions().filter((x) => x.form?.state === 'complete')).toHaveLength(3);
    expect(state.turns.filter(isPlainTurn)).toHaveLength(0);
    expect(JSON.stringify([...env.store.entries()])).not.toMatch(/plainLines|plain_lines/);
  });
});

describe('THE QUESTION ALONE: a direction\'s three forms', () => {
  it('each form\'s call asks for the question alone; what the model writes of a test all the same is not kept; the money is closed as with both lines', async () => {
    state.plain = 'question';
    const { run, posts } = await drive();
    expect([run.state, run.finished, posts]).toEqual(['done', 3, 4]);
    const calls = state.turns.filter(isPlainTurn);
    expect(calls).toHaveLength(3);
    for (const t of calls) {
      expect(t.schema).toBe(PLAIN_SCHEMA_QUESTION);
      expect(t.system).toBe(PLAIN_SYSTEM_QUESTION);
      expect(t.user).toMatch(/^Company: [^\n]+\nWhere the plan came from: area\nStored question: [^\n]+$/);
    }
    // the model double answers with a plain test too: it is stored nowhere
    const stored = sessions();
    expect(stored).toHaveLength(3);
    for (const s of stored) {
      expect(s.plainLines.test).toMatchObject({ by: 'model', written: null, shown: null, refused: { reason: 'missing', category: 'question_alone' } });
      expect(s.plainLines.question).toMatchObject({ shown: ASKED, refused: null });
    }
    expect(JSON.stringify([...env.store.entries()])).not.toContain(LINE);
    expect(plainOps()).toHaveLength(3);
    expect(ops().every((o) => o.state === 'settled')).toBe(true);
    expect(env.doc(`playerSpend/${UID}`).open).toEqual({});
  });
});

describe('SWITCH OFF: today\'s run, and nothing more', () => {
  it('no second call is made, nothing more is set aside, and no session holds a plain line', async () => {
    const { run, posts } = await drive();
    expect([run.state, run.finished, posts]).toEqual(['done', 3, 4]);
    expect(state.turns.filter(isPlainTurn)).toHaveLength(0);
    expect(state.turns).toHaveLength(5);
    expect(ops()).toHaveLength(5);
    expect(sessions().some((s) => Object.hasOwn(s, 'plainLines'))).toBe(false);
    expect(JSON.stringify([...env.store.entries()])).not.toMatch(/plainLines|plain_lines/);
  });
});
