// api/forge/shared-research.guideGroundwork.route.test.js
//
// THE GROUNDWORK OF THE ONBOARDING GUIDE, AT THE ROUTE (the plan thread's go of 24 Dec 2026, Part 4). Each row is run as
// the founder and as an invited player, because a new field reaches an invited player only when their allowlist names it
// (invitedPlayers/playerView.js) and is dropped without a word when it does not.
//   1. `startedFrom`: where a direction started. Kept beside `run`, never inside it, so every plan of the run has it; never
//      in a prompt, a search, a log line, the event record or any document but the research session; not valid: dropped,
//      and the run still starts.
//   2. a board row's check day, as a day, and none once it has passed.
//   3. one short code for how a run ended.
//   5. a check day that has passed is not printed: not in the story at Follow, and not on the plan's page, by any of the
//      five ways its plan is answered. (The sixth is the chart's own read, held in the chart's folder: answer.route.test.js.)
// Beside them, one row of monitoring in tabs, the server half (Part C, 25 Dec 2026), because the runs here finish real forms:
// the update panel's list of sources is as long as the count stored with the evidence level.
// (Item 4, the box that asks the phone for no capital, is the screen's: CommandCenterHub.plansBox.jsdom.test.jsx.)
//
// The route's own handler, on the race double (raceFirestore.js) with its masked reads, as in
// shared-research.run.route.test.js. The model, the search and the market reads are fakes: no model call, no vendor call.
// The model fake answers by what it is asked. Every sentence here is made up.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeRaceFirestore } from '../_utils/directionPlans/__fixtures__/raceFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const FOUNDER = 'u1';
const INVITED = 'u2';

const state = vi.hoisted(() => ({ form: 'allowlist', user: { uid: 'u1' }, db: null, turns: [], answer: null, retrievals: [], search: () => 'items', logs: [], lines: [], earnings: {} }));
vi.mock('../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'allowlist',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => uid === 'u1' }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({ ...(await importOriginal()), runTurn: async (args) => { state.turns.push(args); return state.answer(args); } }));
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => ({
  ...(await importOriginal()),
  // the search as its own file answers it: what it found, nothing, or that it failed (retrieval.js, its two shapes)
  retrieve: async (args) => {
    state.retrievals.push(args);
    const gives = state.search(args);
    return gives === 'failed' ? { error: 'retrieval_timeout', elapsedMs: 8000 } : { items: gives === 'nothing' ? [] : ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() };
  },
}));
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => state.close(),
  readEarningsDates: async () => ({ ok: true, dates: state.earnings }),
}));

const { default: handler } = await import('./shared-research.js');
const { NOTICE_VERSION } = await import('../_utils/invitedPlayers/notice.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { FORM_SCHEMAS, FORM_READ_SCHEMA, FORM_AREA_SCHEMA } = await import('../_utils/sharedResearch/formSchema.js');
const { FORM_NO_AREA_SELLER, FORM_NO_LISTED_PAID } = await import('../_utils/sharedResearch/formWords.js');
const L = await import('../_utils/directionPlans/lines.js');

const NOW_MS = Date.parse('2026-12-17T15:00:00.000Z'); // Thursday, 10:00 AM Eastern: the fifth session after it is Thursday, Dec 24
const NAME = { NVDA: 'Nvidia', AVGO: 'Broadcom', MSFT: 'Microsoft', ETN: 'Eaton', DE: 'Deere', CAT: 'Caterpillar' };
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));

const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const turnFailed = () => ({ ok: false, reason: 'invalid_json', usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 2, elapsedMs: 900, costUsd: 0.03 });
const readTurn = (reading, extra = {}) => turnOk({ reading, area: null, company: null, noneKind: null, plain: 'How I read the words.', ...extra });
const areaOf = (symbols) => turnOk({
  findings: symbols.map((s, i) => ({ tempId: `t${i + 1}`, kind: 'relationship', fact: `${NAME[s]} sells chips to the companies building AI data centers.`, symbol: s, company: NAME[s], item: i + 1, date: null })),
  sellers: symbols.map((s) => ({ name: NAME[s], symbol: s })),
  candidates: symbols.map((s, i) => ({ name: NAME[s], symbol: s, role: 'Product owner', sells: `${NAME[s]} sells chips that AI data center builders pay for.`, ifRight: 'gains', link: `t${i + 1}` })),
  context: [],
  plain: 'These companies sell chips into AI data centers.',
});
/** The first look at words read as an idea: nobody on the list is paid in it. */
const NOBODY_PAID = turnOk({
  flow: { payers: [], bought: 'AI gear', paid: [] }, premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
  findings: [], candidates: [], context: [], plain: 'No company on the list is paid in it.',
});
/** A fill that completes the form of `symbol`; with `about` another company, the match fails and a part stays unverified. */
const fillOf = (symbol, { about = symbol } = {}) => {
  const [p1, p2] = ['CAT', 'DE', 'ETN'].filter((s) => s !== symbol);
  return turnOk({
    findings: [
      { tempId: 't1', kind: 'earnings_fact', fact: `${NAME[about]} reported fiscal fourth-quarter sales down 11 percent.`, symbol: about, company: NAME[about], item: 1, date: null },
      { tempId: 't2', kind: 'coverage', fact: `${NAME[p1]} sells machines that compete with ${NAME[symbol]}.`, symbol: p1, company: NAME[p1], item: 2, date: null },
      { tempId: 't3', kind: 'relationship', fact: `${NAME[p2]} supplies electrical parts to ${NAME[symbol]}.`, symbol: p2, company: NAME[p2], item: 3, date: null },
    ],
    question: `Will ${NAME[symbol]}'s sales keep falling through next year?`,
    fact: 't1',
    wrongIf: { text: `${NAME[symbol]}'s shares fall more than 15% from today's close`, check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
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
const answers = ({ read = readTurn('direction', { area: 'AI chips and servers' }), area = areaOf(['NVDA', 'AVGO', 'MSFT']), find = NOBODY_PAID, fill = (s) => fillOf(s), retry = fill } = {}) => (args) => {
  if (args.schema === FORM_READ_SCHEMA) return read;
  if (args.schema === FORM_AREA_SCHEMA) return area;
  if (args.schema === FORM_SCHEMAS.find) return find;
  if (args.schema === FORM_SCHEMAS.fill) return fill(chosenIn(args));
  if (args.schema === FORM_SCHEMAS.retry) return retry(chosenIn(args));
  throw new Error('test: no model answer for this step');
};

let env;
const freshEnv = () => {
  env = makeRaceFirestore({
    'agents/agent-1': { ownerId: FOUNDER, name: 'Atlas', archetype: 'contrarian' },
    'agents/agent-2': { ownerId: INVITED, name: 'Orion', archetype: 'contrarian' },
    'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' },
    [`playerNotices/${INVITED}`]: { userId: INVITED, version: NOTICE_VERSION, acceptedAt: new Date(NOW_MS).toISOString() },
  });
  state.db = makeMaskedDb(env.db).db;
};
async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null, setHeader: () => r, status: (c) => { r.statusCode = c; return r; }, json: (b) => { r.body = b; return r; } };
  await handler(method === 'POST' ? { method, headers: {}, query: {}, body: payload } : { method, headers: {}, query: payload, body: undefined }, r);
  return { status: r.statusCode, body: r.body };
}
const good = (r) => { expect(r.status, JSON.stringify(r.body)).toBe(200); return r.body; };
const post = (uid, body) => send(uid, 'POST', body);
const get = (uid, query) => send(uid, 'GET', query);
const start = (uid, { text = DIRECTION, requestId = 'req-1', ...more } = {}) => post(uid, { action: 'run', op: 'start', requestId, text, ...more });
const tabOf = async (uid) => good(await get(uid, { list: 'plans' }));
const pathsUnder = (prefix) => [...env.store.keys()].filter((p) => p.startsWith(prefix));
const sessions = () => pathsUnder('sharedResearchSessions/').map((p) => env.doc(p));
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);
const planDoc = (id) => env.doc(`ideaPlans/${id}`);

const DIRECTION = 'I like AI stocks. How can we play them?';
const FROM = { place: 'reddit', thought: 'Quetzal says the grid is full' };
/** Start a run and advance it until it is over: every answer, in order. */
async function drive(uid, more) {
  const seen = [good(await start(uid, more)).run];
  while (!['done', 'stopped'].includes(seen.at(-1).state) && seen.length < 12) seen.push(good(await post(uid, { action: 'run', op: 'advance', runId: seen[0].runId })).run);
  expect(['done', 'stopped']).toContain(seen.at(-1).state);
  return seen;
}

const CLOSE = { ok: true, close: 400, date: '2026-12-16' };
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug'];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW_MS);
  vi.stubEnv('INVITED_PLAYER_UIDS', INVITED);
  Object.assign(state, { form: 'allowlist', turns: [], retrievals: [], search: () => 'items', close: () => CLOSE, logs: [], lines: [], earnings: {}, answer: answers() });
  for (const m of CONSOLE) vi.spyOn(console, m).mockImplementation((...args) => { state.lines.push(args.map((a) => (typeof a === 'string' ? a : a instanceof Error ? `${a.stack} ${JSON.stringify(a)}` : JSON.stringify(a))).join(' ')); });
  freshEnv();
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe.each([['the founder', FOUNDER], ['an invited player', INVITED]])('%s', (_who, uid) => {
  // ── monitoring in tabs, Part C: the panel's sources ────────────────────────
  it('a followed plan\'s panel lists as many sources as the level its last step stored, and says that level', async () => {
    await drive(uid);
    const one = (await tabOf(uid)).rows.find((x) => x.symbol === 'AVGO');
    good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));
    const { panel } = good(await get(uid, { panel: one.sessionId }));
    const { evidence } = sessionDoc(one.sessionId).planRow;
    expect([evidence.sources, evidence.level]).toEqual([3, 'supported']);
    expect([panel.sources.length, panel.level]).toEqual([evidence.sources, evidence.level]);
    expect(panel.sources.filter((s) => s.day !== null)).toHaveLength(evidence.dated);
    // the first look's page names the company and its link, and a page of the plan's own steps is the same site as it
    const page = (n) => ({ site: `news${n}.example.com`, url: `https://news${n}.example.com/story-${n}`, day: '2026-12-01' });
    expect(panel.sources).toEqual([{ ...page(2), parts: ['company', 'link', 'peers'] }, { ...page(1), parts: ['fact', 'wrong_if'] }, { ...page(3), parts: ['peers'] }]);
  });

  // ── item 1: where a direction started ──────────────────────────────────────
  describe('where a direction started', () => {
    it('is on the run in every answer, on each plan to choose, and on a plan once it is followed', async () => {
      const seen = await drive(uid, { startedFrom: { ...FROM, thought: `  ${FROM.thought} ` } });
      expect(seen.map((r) => [r.state, r.startedFrom])).toEqual([['reading', FROM], ['finding', FROM], ['finding', FROM], ['done', FROM]]);
      const { runId } = seen[0];
      expect(good(await get(uid, { runId })).run.startedFrom).toEqual(FROM);

      const board = await tabOf(uid);
      expect([board.run.startedFrom, board.rows.map((x) => [x.kind, x.startedFrom])]).toEqual([FROM, Array(3).fill(['choose', FROM])]);
      const one = board.rows[0];
      good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));
      const followed = (await tabOf(uid)).rows.find((x) => x.kind === 'followed');
      expect([followed.planId, followed.startedFrom, followed.direction]).toEqual([one.sessionId, FROM, DIRECTION]);
    });

    it('is kept beside `run` in each form\'s session and on each finished row; the direction is never kept as the thought, nor the thought as the direction', async () => {
      await drive(uid, { startedFrom: FROM });
      expect(sessions()).toHaveLength(3);
      for (const s of sessions()) {
        expect([s.startedFrom, s.planRow.startedFrom]).toEqual([FROM, FROM]);
        expect(Object.hasOwn(s.run, 'startedFrom')).toBe(false);
        expect([s.entry.observation, s.planRow.direction, s.form.input.text]).toEqual([DIRECTION, DIRECTION, DIRECTION]);
        // nowhere else in the document: the two places above and no third
        expect(JSON.stringify(s).split(FROM.thought)).toHaveLength(3);
      }
    });

    it('never reaches a prompt, a search, a log line, the event record or any document but the research session', async () => {
      // a run with a failing plan, two refused starts and a followed plan: the lines a failure prints are looked at too
      state.answer = answers({ fill: (s) => (s === 'AVGO' ? turnFailed() : fillOf(s)) });
      const seen = await drive(uid, { startedFrom: FROM });
      expect((await start(uid, { text: '   ', requestId: 'req-2', startedFrom: FROM })).status).toBe(400);
      expect((await start(uid, { requestId: 'not an id!', startedFrom: FROM })).status).toBe(400);
      const [one] = (await tabOf(uid)).rows;
      good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));

      const holds = (word) => (value) => JSON.stringify(value).includes(word);
      const thought = holds('Quetzal');
      const documents = [...env.store.keys()];
      expect(state.turns.filter(thought)).toEqual([]);
      expect(state.retrievals.filter(thought)).toEqual([]);
      expect(state.logs.filter(thought)).toEqual([]);
      expect(state.lines.filter(thought)).toEqual([]);
      expect(documents.filter((p) => thought(env.doc(p)))).toEqual(pathsUnder('sharedResearchSessions/'));

      // what was looked at was there: the direction is in the prompts, and each kind of place holds something
      expect(state.turns.some(holds('How can we play them'))).toBe(true);
      expect([state.turns.length > 3, state.retrievals.length > 1, state.logs.length > 3, state.lines.length > 0, pathsUnder('ideaEvents/').length > 5, pathsUnder('researchWork/').length, pathsUnder('ideaPlans/').length]).toEqual([true, true, true, true, true, 3, 1]);
      expect(seen.at(-1).forms.map((f) => f.state).sort()).toEqual(['finished', 'finished', 'not_finished']);
    });

    it('a run started without one keeps none: no field on the session or on the row, and none in the answers', async () => {
      const seen = await drive(uid);
      expect(seen.map((r) => r.startedFrom)).toEqual([null, null, null, null]);
      for (const s of sessions()) expect([Object.hasOwn(s, 'startedFrom'), Object.hasOwn(s.planRow, 'startedFrom')]).toEqual([false, false]);
      expect((await tabOf(uid)).rows.map((x) => x.startedFrom)).toEqual([null, null, null]);
    });

    it.each([
      ['a place that is not on the list', { place: 'facebook', thought: 'A thought.' }], ['no thought', { place: 'x' }], ['a blank thought', { place: 'x', thought: ' <> ' }], ['a thought that is not text', { place: 'x', thought: 7 }],
      ['words alone', 'A thought.'], ['a list', [FROM]], ['null', null], ['a number', 1],
    ])('not valid (%s): dropped, and the run still starts', async (_what, startedFrom) => {
      const r = good(await start(uid, { startedFrom }));
      expect([r.run.state, r.run.direction, r.run.startedFrom]).toEqual(['reading', DIRECTION, null]);
      expect(sessions().map((s) => Object.hasOwn(s, 'startedFrom'))).toEqual([false]);
    });

    it('longer than 160 characters: cut, never refused, and the same on the run and on the row', async () => {
      state.answer = answers({ area: areaOf(['NVDA']) });
      const seen = await drive(uid, { startedFrom: { place: 'own_words', thought: `<b>${'power '.repeat(400)}</b>` } });
      const kept = { place: 'own_words', thought: `b${'power '.repeat(27)}`.slice(0, 160).trim() };
      expect(kept.thought.length).toBeGreaterThan(150);
      expect([seen.at(-1).startedFrom, (await tabOf(uid)).rows[0].startedFrom, sessions()[0].startedFrom]).toEqual([kept, kept, kept]);
    });

    it('it is written by the start\'s own write: the same documents, as many times, as a start without one', async () => {
      const writesOf = async (more) => { freshEnv(); const from = env.writes.length; good(await start(uid, more)); return env.writes.slice(from).map(([op, path]) => `${op} ${path.split('/')[0]}`); };
      const without = await writesOf({});
      expect(without.filter((w) => w.endsWith(' sharedResearchSessions'))).toHaveLength(1);
      expect(await writesOf({ startedFrom: FROM })).toEqual(without);
    });

    it('the same press again, with another thought: the same run and its first thought, and nothing new is started', async () => {
      const first = good(await start(uid, { startedFrom: FROM }));
      const again = good(await start(uid, { startedFrom: { place: 'news', thought: 'Another thought.' } }));
      expect([again.replay, again.run.runId, again.run.startedFrom, sessions().length]).toEqual([true, first.run.runId, FROM, 1]);
    });

    it('a ticker given as the direction keeps it too', async () => {
      const seen = await drive(uid, { text: 'NVDA', startedFrom: FROM });
      expect([seen.at(-1).ending, seen.at(-1).startedFrom, (await tabOf(uid)).rows.map((x) => [x.symbol, x.startedFrom])]).toEqual(['all_finished', FROM, [['NVDA', FROM]]]);
    });
  });

  // ── item 3: how a run ended ────────────────────────────────────────────────
  it.each([
    ['every plan finished', {}, 'all_finished', null],
    ['one of three failed', { fill: (s) => (s === 'AVGO' ? turnFailed() : fillOf(s)) }, 'some_finished', L.runSomeFinishedLineOf({ finished: 2, of: 3 })],
    ['a part of each could not be verified', { fill: (s) => fillOf(s, { about: s === 'NVDA' ? 'MSFT' : 'NVDA' }) }, 'nothing_verified', L.RUN_NONE_FINISHED_GIVEN_BACK],
    ['the research failed on each', { fill: () => turnFailed() }, 'none_finished', L.RUN_NONE_FINISHED_GIVEN_BACK],
    ['no company sells into the area', { area: areaOf([]) }, 'no_company', FORM_NO_AREA_SELLER],
    // an idea that found no company: the run says its own line (the founder's line of 30 Dec 2026); the form's line is not the run's
    ['no company is paid in the idea', { read: readTurn('idea') }, 'no_company', L.RUN_NO_LISTED_COMPANY],
    // words whose read failed are researched as an idea, whatever they were: the same answer, and not the same end
    ['no company is paid in the words, taken as an idea because their read failed', { read: turnFailed() }, 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
    ['no company is paid in the words, taken as an idea because the answer of their read could not be used', { read: readTurn('direction') }, 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
    ['words nothing can be researched for', { read: readTurn('none', { noneKind: 'market_view' }) }, 'not_researchable', L.RUN_NONE_LINES.market_view],
    ['the first look failed', { area: turnFailed() }, 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ])('how a run ended, by its code (%s); none while it goes on', async (_what, fakes, ending, message) => {
    state.answer = answers(fakes);
    const seen = await drive(uid);
    expect(seen.slice(0, -1).map((r) => r.ending)).toEqual(seen.slice(0, -1).map(() => null));
    expect([seen.at(-1).ending, seen.at(-1).message]).toEqual([ending, message]);
    expect((await tabOf(uid)).run.ending).toBe(ending);
  });

  // two of the codes say that the research looked and nothing held up, so a search that failed must not read as one that found nothing
  const inAPlan = ({ symbols }) => symbols.length > 0;
  const inTheFirstLook = ({ symbols }) => symbols.length === 0;
  it.each([
    ['each plan\'s own, which found nothing', 'nothing', inAPlan, {}, 'nothing_verified', L.RUN_NONE_FINISHED_GIVEN_BACK],
    ['each plan\'s own, which failed', 'failed', inAPlan, {}, 'none_finished', L.RUN_NONE_FINISHED_GIVEN_BACK],
    ['the first look\'s, which found nothing', 'nothing', inTheFirstLook, { area: areaOf([]) }, 'no_company', FORM_NO_AREA_SELLER],
    ['the first look\'s, which failed', 'failed', inTheFirstLook, { area: areaOf([]) }, 'first_look_failed', FORM_NO_AREA_SELLER],
  ])('the search: %s', async (_what, gives, where, fakes, ending, message) => {
    state.search = (args) => (where(args) ? gives : 'items');
    state.answer = answers(fakes);
    const seen = await drive(uid);
    expect([seen.at(-1).ending, seen.at(-1).message, (await tabOf(uid)).run.ending]).toEqual([ending, message, ending]);
    // each step whose search failed says so, and every other step has nothing about it: what is stored for it is what it always was
    const pass = where === inAPlan ? 2 : 1;
    const steps = sessions().flatMap((s) => s.form.steps);
    expect(steps.filter((step) => step.searched && step.pass === pass).length).toBeGreaterThan(0);
    expect(steps.map((step) => ['searchFailed' in step, step.searchFailed])).toEqual(steps.map((step) => (gives === 'failed' && step.searched && step.pass === pass ? [true, true] : [false, undefined])));
    expect(JSON.stringify(seen)).not.toContain('searchFailed');
  });

  // one plan, and two searches of its own. Its question stays open, and one of the two steps that search fails
  const noQuestion = (s) => { const turn = fillOf(s); return { ...turn, output: { ...turn.output, question: '' } }; };
  it.each([
    ['the first of two, and it was made again', 1, 'nothing_verified'],
    ['the second of two, and none was left to make it again with', 2, 'none_finished'],
  ])('a search that went with a step that failed: %s', async (_what, failing, ending) => {
    let fills = 0;
    state.search = () => { vi.setSystemTime(Date.now() + 1000); return 'items'; }; // each step ends after the one before it
    state.answer = answers({ area: areaOf(['NVDA']), fill: (s) => { fills += 1; return fills === failing ? turnFailed() : noQuestion(s); }, retry: noQuestion });
    const seen = await drive(uid);
    const [{ form }] = sessions();
    expect([form.steps.map((step) => step.kind), form.failedSteps.map((step) => [step.kind, step.searched]), form.searches]).toEqual([['area', 'fill', 'retry'], [['fill', true]], 3]);
    expect([seen.at(-1).ending, seen.at(-1).message]).toEqual([ending, L.RUN_NONE_FINISHED_GIVEN_BACK]);
  });

  // the reason that says the close was not read is written over by the next wrong-if, so the step says it
  const aPastDay = (turn) => ({ ...turn, output: { ...turn.output, wrongIf: { ...turn.output.wrongIf, text: 'Its sales grow again in the next report', check: 'date', direction: null, percent: null, date: '2026-01-01' } } });
  it.each([
    ['the next step wrote another wrong-if, and it did not pass', (s, n) => (n === 1 ? fillOf(s) : aPastDay(fillOf(s))), 'not_verified', 'none_finished'],
    ['the next step read it, and another part did not hold up', (s) => fillOf(s, { about: 'MSFT' }), 'filled', 'nothing_verified'],
  ])('the last close could not be read at first: %s', async (_what, fill, wrongIf, ending) => {
    let [fills, reads] = [0, 0];
    state.close = () => { reads += 1; return reads === 1 ? { ok: false, reason: 'timeout' } : CLOSE; };
    state.answer = answers({ area: areaOf(['NVDA']), fill: (s) => { fills += 1; return fill(s, fills); }, retry: (s) => fill(s, fills + 1) });
    const seen = await drive(uid);
    const [{ form }] = sessions();
    expect(form.steps.map((step) => [step.kind, 'closeFailed' in step, step.closeFailed])).toEqual([['area', false, undefined], ['fill', true, true], ['fill', false, undefined], ['retry', false, undefined]]);
    expect([form.fields.wrongIf.state, (form.fields.wrongIf.reason ?? '').includes('close')]).toEqual([wrongIf, false]);
    expect(seen.at(-1).ending).toBe(ending);
    expect(JSON.stringify(seen)).not.toContain('closeFailed');
  });

  // ── items 2 and 5: a check day ─────────────────────────────────────────────
  describe('a check day that comes before the plan leaves the board', () => {
    const CHECK = '2026-12-21'; // the company's own report, a Monday: before the fifth session, so it is the first check
    const ON_THE_DAY = Date.parse('2026-12-22T04:59:00.000Z'); // 11:59 at night, Eastern, on the check day
    const PASSED = Date.parse('2026-12-22T05:00:00.000Z'); // a minute later: the next Eastern day
    const FIRST_LINE = 'You started following NVIDIA Corporation (NVDA).';
    let id;
    let what;
    beforeEach(async () => {
      state.earnings = { NVDA: [CHECK] };
      state.answer = answers({ area: areaOf(['NVDA']) });
      id = (await drive(uid)).at(-1).runId;
      ({ what } = sessionDoc(id).form.fields.nextCheck);
      expect([sessionDoc(id).form.fields.nextCheck.date, sessionDoc(id).planRow.nextCheck, typeof what]).toEqual([CHECK, CHECK, 'string']);
    });
    const follow = async () => good(await post(uid, { action: 'plan', op: 'save', sessionId: id })).plan;
    const rowNow = async () => (await tabOf(uid)).rows[0];
    /** Both check days a plan's answer holds, and what the check looks at. */
    const saidIn = (plan) => [plan.nextCheck.date, plan.research.fields.nextCheck.date, plan.nextCheck.what, plan.research.fields.nextCheck.what];
    const event = (kind) => pathsUnder('ideaEvents/').map((p) => env.doc(p)).filter((e) => e.kind === kind);

    it('the board\'s row: the day itself until the end of that Eastern day, then none; followed, it is the plan\'s own day, and none once it ended', async () => {
      expect(await rowNow()).toMatchObject({ kind: 'choose', checkDay: CHECK });
      vi.setSystemTime(ON_THE_DAY);
      expect((await rowNow()).checkDay).toBe(CHECK);
      vi.setSystemTime(PASSED);
      expect((await rowNow()).checkDay).toBeNull();
      const { rev } = await follow();
      expect(await rowNow()).toMatchObject({ kind: 'followed', checkDay: null });
      // the nightly check moves the plan's own day on: the row says that one, not the day its research set
      env.store.set(`ideaPlans/${id}`, { ...planDoc(id), nextCheck: { ...planDoc(id).nextCheck, date: '2026-12-29' } });
      expect((await rowNow()).checkDay).toBe('2026-12-29');
      good(await post(uid, { action: 'plan', op: 'stop', planId: id, rev }));
      expect(await rowNow()).toMatchObject({ kind: 'followed', checkDay: null, ended: expect.stringContaining('You stopped following it') });
    });

    it('followed on the check day: the story names it, and every answer has it', async () => {
      vi.setSystemTime(ON_THE_DAY);
      expect(good(await get(uid, { sessionId: id })).form.fields.nextCheck.date).toBe(CHECK);
      const plan = await follow();
      expect(plan.story[0].text).toBe(`${FIRST_LINE} Its next check is Monday, December 21.`);
      expect(saidIn(plan)).toEqual([CHECK, CHECK, what, what]);
      expect(saidIn(good(await post(uid, { action: 'plan', op: 'read', planId: id })).plan)).toEqual([CHECK, CHECK, what, what]);
      expect(event('plan_followed').map((e) => e.summary)).toEqual([plan.story[0].text]);
    });

    it('followed after it: the story ends after its first sentence, in the plan, on the board and in the event record, with no gap counted', async () => {
      vi.setSystemTime(PASSED);
      const plan = await follow();
      expect(plan.story.map((s) => s.text)).toEqual([FIRST_LINE]);
      expect(planDoc(id).story.map((s) => s.text)).toEqual([FIRST_LINE]);
      expect((await rowNow()).lastLine.text).toBe(FIRST_LINE);
      expect(event('plan_followed').map((e) => e.summary)).toEqual([FIRST_LINE]);
      expect(sessionDoc(id).eventGaps).toBeUndefined();
      // a later change of the words can be told apart
      expect(planDoc(id).wordsVersion).toBe(2);
    });

    it('the plan\'s page is not sent it, by any of the five ways it is answered; what the check looks at still is', async () => {
      vi.setSystemTime(PASSED);
      const page = good(await get(uid, { sessionId: id })).form.fields.nextCheck;
      expect([page.date, page.what, page.state]).toEqual([null, what, 'filled']);
      const cut = [null, null, what, what];
      const saved = await follow();
      expect(saidIn(saved)).toEqual(cut);
      expect(saidIn(await follow()), 'the same press again').toEqual(cut);
      expect(saidIn(good(await post(uid, { action: 'plan', op: 'read', planId: id })).plan)).toEqual(cut);
      const stale = await post(uid, { action: 'plan', op: 'stop', planId: id, rev: saved.rev + 1 });
      expect([stale.status, stale.body.error, typeof stale.body.message, saidIn(stale.body.plan)]).toEqual([409, 'plan_stale', 'string', cut]);
      const stopped = good(await post(uid, { action: 'plan', op: 'stop', planId: id, rev: saved.rev })).plan;
      expect([stopped.status, saidIn(stopped)]).toEqual(['ended', cut]);
    });

    it('what is stored keeps its day, whoever reads it', async () => {
      vi.setSystemTime(PASSED);
      await follow();
      const [session, plan] = [JSON.stringify(sessionDoc(id)), JSON.stringify(planDoc(id))];
      await get(uid, { sessionId: id });
      await post(uid, { action: 'plan', op: 'read', planId: id });
      await post(uid, { action: 'plan', op: 'stop', planId: id, rev: 99 });
      await tabOf(uid);
      expect([JSON.stringify(sessionDoc(id)), JSON.stringify(planDoc(id))]).toEqual([session, plan]);
      expect([sessionDoc(id).form.fields.nextCheck.date, planDoc(id).nextCheck.date, planDoc(id).research.fields.nextCheck.date]).toEqual([CHECK, CHECK, CHECK]);
    });
  });
});

describe('with the form\'s switch off', () => {
  it('a start that says where it came from is answered as one that does not, and nothing is read or written for it', async () => {
    state.form = 'off';
    const asked = async (uid, more) => { const [r0, w0] = [env.reads.length, env.writes.length]; const r = await start(uid, more); return [r.status, r.body, env.reads.length - r0, env.writes.length - w0]; };
    for (const uid of [FOUNDER, INVITED]) {
      const without = await asked(uid, {});
      expect(without[0], uid).toBeGreaterThanOrEqual(400);
      expect(await asked(uid, { startedFrom: FROM }), uid).toEqual(without);
      expect(without[3], uid).toBe(0);
    }
    expect([sessions(), state.turns, state.retrievals]).toEqual([[], [], []]);
  });

  it('a finished form read back holds its check day as stored, also a passed one: that answer is not changed', async () => {
    state.earnings = { NVDA: ['2026-12-21'] };
    state.answer = answers({ area: areaOf(['NVDA']) });
    const id = (await drive(FOUNDER)).at(-1).runId;
    vi.setSystemTime(Date.parse('2026-12-23T15:00:00.000Z'));
    expect(good(await get(FOUNDER, { sessionId: id })).form.fields.nextCheck.date).toBeNull();
    state.form = 'off';
    expect(good(await get(FOUNDER, { sessionId: id })).form.fields.nextCheck.date).toBe('2026-12-21');
  });
});
