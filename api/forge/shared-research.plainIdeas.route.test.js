// api/forge/shared-research.plainIdeas.route.test.js
//
// PLAIN PLAN IDEAS, PART A, AT THE ROUTE (the plan thread's go of 27 Dec 2026). A plan opens with a sentence the SCREEN makes from
// two facts its row keeps: where the plan came from (`cameFrom`) and what its company sells (`sells`). This file holds the server's
// half, on the route's own handler, as the founder and as an invited player (a new field reaches an invited player only when their
// allowlist names it: invitedPlayers/playerView.js).
//   D1  "Build the id's keeping now (`offerId` beside `run`, as `startedFrom` is; only an id the catalogue holds is stored), so the
//        mount only fills the list."
//   D2  "The sentence is made on the screen when it is drawn, from the row's stored facts (`cameFrom`, `sells`). Never stored, never
//        on the server."
//   "The invited players' list names `cameFrom` and `sells`, with a test that a pilot player is sent both."
//   Rule 5 of the build: "An opening never reaches a prompt, a search, a log line or the event record. The model gets the direction's
//        text as today."
// The offered directions' switch is off as shipped, so this file hands the route two made-up offers: to a start and to an older row
// (run.js) and, since the mount of 28 Dec 2026, to the tab's own list (offers.js). Every other export of both is its own. The harness is the one of shared-research.guideGroundwork.route.test.js: the race
// double with its masked reads; the model, the search and the market reads are fakes. No model call, no vendor call. Every sentence,
// name and id here is made up.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeRaceFirestore } from '../_utils/directionPlans/__fixtures__/raceFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const FOUNDER = 'u1';
const INVITED = 'u2';

const state = vi.hoisted(() => ({
  form: 'allowlist', user: { uid: 'u1' }, db: null, turns: [], answer: null, retrievals: [], search: () => 'items', logs: [], lines: [], earnings: {},
  // the two made-up offers: the id's one word that is nowhere else in this file's sentences, and the text the research is given
  offers: { 'quetzal-chips': 'Chips for AI data centers', 'another-area': 'Another made-up area' },
}));
vi.mock('../_utils/directionPlans/run.js', async (importOriginal) => ({
  ...(await importOriginal()),
  runOfferOf: (id) => (typeof id === 'string' && Object.hasOwn(state.offers, id) ? state.offers[id] : null),
  runOffersOf: () => Object.entries(state.offers).map(([id, text]) => ({ id, text })),
}));
// WHY THIS STAND-IN IS NEW (the mount, 28 Dec 2026): the tab's list is tonight's three, read by offers.js, and no longer the run's own list
vi.mock('../_utils/directionPlans/offers.js', async (importOriginal) => ({
  ...(await importOriginal()),
  readTabOffers: async () => Object.entries(state.offers).map(([id, text]) => ({ id, text, why: null })),
}));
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
  retrieve: async (args) => {
    state.retrievals.push(args);
    return { items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() };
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
const { offeredDirectionsIsOn } = await import('../_utils/offeredDirections/mode.js');

const NOW_MS = Date.parse('2026-12-17T15:00:00.000Z'); // Thursday, 10:00 AM Eastern
const NAME = { NVDA: 'Nvidia', AVGO: 'Broadcom', MSFT: 'Microsoft', ETN: 'Eaton', DE: 'Deere', CAT: 'Caterpillar' };
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));

const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const turnFailed = () => ({ ok: false, reason: 'invalid_json', usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 2, elapsedMs: 900, costUsd: 0.03 });
const readTurn = (reading, extra = {}) => turnOk({ reading, area: null, company: null, noneKind: null, plain: 'How I read the words.', ...extra });
const sellsLineOf = (s) => `${NAME[s]} sells chips that AI data center builders pay for.`;
const areaOf = (symbols) => turnOk({
  findings: symbols.map((s, i) => ({ tempId: `t${i + 1}`, kind: 'relationship', fact: `${NAME[s]} sells chips to the companies building AI data centers.`, symbol: s, company: NAME[s], item: i + 1, date: null })),
  sellers: symbols.map((s) => ({ name: NAME[s], symbol: s })),
  candidates: symbols.map((s, i) => ({ name: NAME[s], symbol: s, role: 'Product owner', sells: sellsLineOf(s), ifRight: 'gains', link: `t${i + 1}` })),
  context: [],
  plain: 'These companies sell chips into AI data centers.',
});
/** The first look at words read as a thought: one company is paid in it. */
const FIND = turnOk({
  flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'power gear for data centers', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
  findings: [{ tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null }],
  candidates: [{ name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' }],
  context: [],
  plain: 'Eaton is paid for the power gear.',
});
const questionOf = (symbol) => `Will ${NAME[symbol]}'s sales keep falling through next year?`;
const fillOf = (symbol) => {
  const [p1, p2] = ['CAT', 'DE', 'ETN'].filter((s) => s !== symbol);
  return turnOk({
    findings: [
      { tempId: 't1', kind: 'earnings_fact', fact: `${NAME[symbol]} reported fiscal fourth-quarter sales down 11 percent.`, symbol, company: NAME[symbol], item: 1, date: null },
      { tempId: 't2', kind: 'coverage', fact: `${NAME[p1]} sells machines that compete with ${NAME[symbol]}.`, symbol: p1, company: NAME[p1], item: 2, date: null },
      { tempId: 't3', kind: 'relationship', fact: `${NAME[p2]} supplies electrical parts to ${NAME[symbol]}.`, symbol: p2, company: NAME[p2], item: 3, date: null },
    ],
    question: questionOf(symbol),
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
const answers = ({ read = readTurn('direction', { area: 'AI chips and servers' }), area = areaOf(['NVDA', 'AVGO', 'MSFT']), find = FIND, fill = (s) => fillOf(s) } = {}) => (args) => {
  if (args.schema === FORM_READ_SCHEMA) return read;
  if (args.schema === FORM_AREA_SCHEMA) return area;
  if (args.schema === FORM_SCHEMAS.find) return find;
  if (args.schema === FORM_SCHEMAS.fill || args.schema === FORM_SCHEMAS.retry) return fill(chosenIn(args));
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
  // every answer the route gave, with what asked for it: the rows that ask "which answer names the offer's id" read this (review PR-4)
  state.sent.push({ asked: method === 'POST' ? `${payload?.action} ${payload?.op}` : Object.keys(payload ?? {}).sort().join('+'), tab: method === 'GET' && payload?.list === 'plans', status: r.statusCode, body: r.body });
  return { status: r.statusCode, body: r.body };
}
const good = (r) => { expect(r.status, JSON.stringify(r.body)).toBe(200); return r.body; };
const post = (uid, body) => send(uid, 'POST', body);
const get = (uid, query) => send(uid, 'GET', query);
/** A start: by an offer's id (as the tab sends a pick: the id, and no words), or by typed words. */
const start = (uid, { requestId = 'req-1', ...more }) => post(uid, { action: 'run', op: 'start', requestId, ...more });
const tabOf = async (uid) => good(await get(uid, { list: 'plans' }));
const pathsUnder = (prefix) => [...env.store.keys()].filter((p) => p.startsWith(prefix));
const sessions = () => pathsUnder('sharedResearchSessions/').map((p) => env.doc(p));

const OFFER = 'quetzal-chips';
const OFFER_TEXT = 'Chips for AI data centers';
const TYPED = 'I like AI stocks. How can we play them?';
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
  Object.assign(state, { form: 'allowlist', turns: [], retrievals: [], close: () => CLOSE, logs: [], lines: [], sent: [], earnings: {}, answer: answers() });
  for (const m of CONSOLE) vi.spyOn(console, m).mockImplementation((...args) => { state.lines.push(args.map((a) => (typeof a === 'string' ? a : a instanceof Error ? `${a.stack} ${JSON.stringify(a)}` : JSON.stringify(a))).join(' ')); });
  freshEnv();
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('the offered directions\' switch is off: the offers here are this file\'s, handed to the route', () => {
  expect(offeredDirectionsIsOn()).toBe(false);
});

describe.each([['the founder', FOUNDER], ['an invited player', INVITED]])('%s', (_who, uid) => {
  describe('a run from an offered direction', () => {
    it('keeps the offer\'s id beside `run` in each plan\'s session, never inside it, and the research is given the offer\'s words', async () => {
      const seen = await drive(uid, { offerId: OFFER });
      expect(seen.at(-1)).toMatchObject({ state: 'done', finished: 3, direction: OFFER_TEXT });
      expect(sessions()).toHaveLength(3);
      for (const s of sessions()) {
        expect(s.offerId, s.sessionId).toBe(OFFER);
        expect(Object.hasOwn(s.run, 'offerId')).toBe(false);
        expect([s.entry.observation, s.form.input.text, s.planRow.direction]).toEqual([OFFER_TEXT, OFFER_TEXT, OFFER_TEXT]);
      }
    });

    it('each finished row says it came from that offer and keeps its company\'s own "sells" line; the tab sends both, to choose and once followed', async () => {
      await drive(uid, { offerId: OFFER });
      for (const s of sessions()) {
        expect(s.planRow.cameFrom, s.planRow.symbol).toEqual({ kind: 'offered', offerId: OFFER });
        expect(s.planRow.sells).toBe(sellsLineOf(s.planRow.symbol));
      }
      const board = await tabOf(uid);
      expect(board.rows.map((x) => [x.kind, x.cameFrom, x.sells]).sort()).toEqual(['NVDA', 'AVGO', 'MSFT'].map((s) => ['choose', { kind: 'offered', offerId: OFFER }, sellsLineOf(s)]).sort());
      const one = board.rows.find((x) => x.symbol === 'AVGO');
      good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));
      const followed = (await tabOf(uid)).rows.find((x) => x.kind === 'followed');
      expect([followed.planId, followed.cameFrom, followed.sells, followed.direction]).toEqual([one.sessionId, { kind: 'offered', offerId: OFFER }, sellsLineOf('AVGO'), OFFER_TEXT]);
    });

    it('the id never reaches a prompt, a search, a log line, the event record or any document but the research session; no answer of the run names it', async () => {
      // a run with a failing plan and a followed plan: the lines a failure prints are looked at too
      state.answer = answers({ fill: (s) => (s === 'AVGO' ? turnFailed() : fillOf(s)) });
      const seen = await drive(uid, { offerId: OFFER });
      const [one] = (await tabOf(uid)).rows;
      good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));

      const holds = (word) => (value) => JSON.stringify(value).includes(word);
      const id = holds('quetzal');
      expect(state.turns.filter(id)).toEqual([]);
      expect(state.retrievals.filter(id)).toEqual([]);
      expect(state.logs.filter(id)).toEqual([]);
      expect(state.lines.filter(id)).toEqual([]);
      expect([...env.store.keys()].filter((p) => id(env.doc(p)))).toEqual(pathsUnder('sharedResearchSessions/'));
      expect(seen.filter(id)).toEqual([]);

      // what was looked at was there: the offer's words are in the prompts, and each kind of place holds something
      expect(state.turns.some(holds(OFFER_TEXT))).toBe(true);
      expect([state.turns.length > 3, state.retrievals.length > 1, state.logs.length > 3, state.lines.length > 0, pathsUnder('ideaEvents/').length > 5, pathsUnder('researchWork/').length, pathsUnder('ideaPlans/').length]).toEqual([true, true, true, true, true, 3, 1]);
      expect(seen.at(-1).forms.map((f) => f.state).sort()).toEqual(['finished', 'finished', 'not_finished']);
    });

    // Review PR-4. The row above reads the answers of the run's start and its steps. This one reads EVERY answer the route gives about
    // those plans: the run read back, each form, the picture's panel, a plan saved, read and stopped, the same press again, a refusal.
    it('of every answer the route gives, only the tab\'s names the offer\'s id: in its list of offers, and on a row as where the plan came from', async () => {
      const seen = await drive(uid, { offerId: OFFER });
      const { runId } = seen[0];
      const board = (await tabOf(uid)).rows;
      const [one, two] = board;
      const saved = good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId })).plan;
      await get(uid, { runId });
      for (const x of board) await get(uid, { sessionId: x.sessionId });
      await get(uid, { panel: one.sessionId });
      await get(uid, { list: 'open' });
      await get(uid, { list: 'open', runId });
      await post(uid, { action: 'plan', op: 'read', planId: one.sessionId });
      await post(uid, { action: 'plan', op: 'list' });
      await tabOf(uid);
      await post(uid, { action: 'plan', op: 'stop', planId: one.sessionId, rev: saved.rev + 7 });
      await post(uid, { action: 'plan', op: 'stop', planId: one.sessionId, rev: saved.rev });
      const savedTwo = good(await post(uid, { action: 'plan', op: 'save', sessionId: two.sessionId })).plan;
      await tabOf(uid);
      // the same press again (a replay of the start), a press with another offer, and presses the route refuses
      await start(uid, { offerId: OFFER });
      await start(uid, { requestId: 'req-2', offerId: OFFER });
      await post(uid, { action: 'run', op: 'advance', runId });
      await post(uid, { action: 'run', op: 'zzz', runId });
      await post(uid, { action: 'plan', op: 'nope', planId: one.sessionId });
      // review PY-4: the picture and its replay, each press of the picture's panel, the form's own step on a plan of the run, the other
      // list, the notice
      await get(uid, { picture: one.sessionId });
      await get(uid, { picture: one.sessionId, replay: '1' });
      await get(uid, { picture: two.sessionId });
      await get(uid, { panel: two.sessionId });
      for (const op of ['keep', 'mark']) await post(uid, { action: 'panel', op, planId: two.sessionId });
      await post(uid, { action: 'panel', op: 'again', planId: two.sessionId, requestId: 'again-1' });
      await post(uid, { action: 'panel', op: 'stop', planId: two.sessionId, rev: savedTwo.rev + 7 });
      await post(uid, { action: 'panel', op: 'stop', planId: two.sessionId, rev: savedTwo.rev });
      await post(uid, { action: 'form', op: 'step', sessionId: two.sessionId, stepId: '7d9f2c1e-4b6a-4c3d-9e8f-0a1b2c3d4e5f' });
      await get(uid, { list: 'explore' });
      await post(uid, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
      // each was answered as itself, by what was asked: the panel read and its "ask again" and Stop answer whole (a Stop on a revision
      // that moved comes with the plan as it is); a press that names no update is refused before any read; the picture's switch is off
      // in this file, so its answer is the one that says so; a step on a form that is done is refused; the notice is an invited
      // player's action, and Explore's list is not theirs
      const statusesOf = (kind) => [...new Set(state.sent.filter((a) => a.asked === kind).map((a) => a.status))].sort();
      expect(Object.fromEntries(['picture', 'picture+replay', 'panel', 'panel keep', 'panel mark', 'panel again', 'panel stop', 'form step', 'notice accept'].map((kind) => [kind, statusesOf(kind)])))
        .toEqual({ picture: [200], 'picture+replay': [200], panel: [200], 'panel keep': [400], 'panel mark': [400], 'panel again': [200], 'panel stop': [200, 409], 'form step': [400], 'notice accept': [uid === INVITED ? 200 : 400] });
      expect(state.sent.filter((a) => a.asked === 'list' && !a.tab).map((a) => a.status)).toEqual([200, uid === INVITED ? 400 : 200]);
      expect(state.sent.find((a) => a.asked === 'panel stop' && a.status === 409).body.plan.planId).toBe(two.sessionId);

      const id = (value) => JSON.stringify(value ?? null).includes('quetzal');
      // what was asked was answered: each kind of answer is here, the good ones and the refusals
      const asked = state.sent.map((a) => a.asked);
      for (const kind of ['run start', 'run advance', 'runId', 'sessionId', 'panel', 'list', 'list+runId', 'plan save', 'plan read', 'plan list', 'plan stop', 'run zzz', 'plan nope']) expect(asked, kind).toContain(kind);
      expect(state.sent.filter((a) => a.status === 200).length).toBeGreaterThan(15);
      expect(state.sent.filter((a) => a.status !== 200).length).toBeGreaterThan(2);
      // only the tab's answers name the id
      expect(state.sent.filter((a) => id(a.body)).map((a) => a.asked)).toEqual(state.sent.filter((a) => a.tab).map((a) => a.asked));
      expect(state.sent.filter((a) => a.tab)).toHaveLength(3);
      // and there in two places only: the tab's own list of the offers a player may pick (it sent their ids before this build: the pick
      // is sent back by id), and `cameFrom.offerId` on a row. With those two taken out, the answer names it nowhere
      for (const { body } of state.sent.filter((a) => a.tab)) {
        expect(body.offers.map((o) => o.id)).toEqual([OFFER, 'another-area']);
        expect(body.rows.map((x) => x.cameFrom)).toEqual(body.rows.map(() => ({ kind: 'offered', offerId: OFFER })));
        expect(id({ ...body, offers: [], rows: body.rows.map((x) => ({ ...x, cameFrom: { kind: x.cameFrom.kind } })) })).toBe(false);
        // each of the two is seen by that reading when it is left in
        expect(id({ ...body, rows: [] })).toBe(true);
        expect(id({ ...body, offers: [] })).toBe(true);
      }
      // still in no prompt, search, log line or document but the research session, after all of it
      expect([state.turns.filter(id), state.retrievals.filter(id), state.logs.filter(id), state.lines.filter(id)]).toEqual([[], [], [], []]);
      expect([...env.store.keys()].filter((p) => id(env.doc(p))).sort()).toEqual(pathsUnder('sharedResearchSessions/').sort());
    });

    // Rule 4 of the build: "Stored fields are untouched. The stored test (its kind, text, figure, level or day) and the stored question
    // stay as the fill step wrote them. ... The plan check must read exactly what it reads today; a test holds that." Part A stores three
    // facts: these two rows hold where they stand, and that everything else stored is what the same words typed would have stored.
    it('rule 4: the new facts stand in three places of the research session and nowhere else; the form and the followed plan hold none of them', async () => {
      await drive(uid, { offerId: OFFER });
      const [one] = (await tabOf(uid)).rows;
      good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));
      /** Every place a key stands in a stored document, as "a.b.c" (a list's rows by "[]"). */
      const placesOf = (value, key, at = '') => {
        if (value === null || typeof value !== 'object') return [];
        if (Array.isArray(value)) return value.flatMap((x) => placesOf(x, key, `${at.replace(/\.$/, '')}[].`));
        return Object.entries(value).flatMap(([k, v]) => [...(k === key ? [`${at}${k}`] : []), ...placesOf(v, key, `${at}${k}.`)]);
      };
      const everywhere = (key) => [...new Set([...env.store.keys()].flatMap((p) => placesOf(env.doc(p), key).map((place) => `${p.split('/')[0]}: ${place}`)))].sort();
      expect(everywhere('offerId')).toEqual(['sharedResearchSessions: offerId', 'sharedResearchSessions: planRow.cameFrom.offerId']);
      expect(everywhere('cameFrom')).toEqual(['sharedResearchSessions: planRow.cameFrom']);
      // The row's own "sells" is the one new place. The other two were there before this build and are not touched by it: the line an
      // earlier step of the form wrote for each candidate, and the followed plan's own copy of those candidates.
      expect(everywhere('sells')).toEqual(['ideaPlans: research.candidates[].sells', 'sharedResearchSessions: form.candidates[].sells', 'sharedResearchSessions: planRow.sells']);
      // what the plan check reads is the followed plan's own document: it is there, and it holds neither where the plan came from nor the id
      expect(pathsUnder('ideaPlans/')).toEqual([`ideaPlans/${one.sessionId}`]);
      expect(['offerId', 'cameFrom', 'planRow'].flatMap((key) => placesOf(env.doc(`ideaPlans/${one.sessionId}`), key))).toEqual([]);
      // review PY-5: by what is kept and not only by its name. With those two places taken out, no stored document holds the id under
      // any name; left in, each is seen
      const without = (doc, places) => {
        const copy = JSON.parse(JSON.stringify(doc));
        if (places.includes('top')) delete copy.offerId;
        if (places.includes('row') && copy.planRow?.cameFrom) delete copy.planRow.cameFrom.offerId;
        return copy;
      };
      const holding = (places) => [...env.store.keys()].filter((p) => JSON.stringify(without(env.doc(p), places)).includes('quetzal')).sort();
      expect(holding(['top', 'row'])).toEqual([]);
      expect(holding(['row'])).toEqual(pathsUnder('sharedResearchSessions/').filter((p) => env.doc(p).offerId === OFFER).sort());
      expect(holding(['top'])).toEqual(pathsUnder('sharedResearchSessions/').sort());
      expect(holding(['row']).length).toBeGreaterThan(0);
    });

    it('rule 4: the stored test, the stored question, the row and the followed plan are what the same words typed would have stored; only where the plan came from differs', async () => {
      /** A run to its end with one plan followed: each company's stored form fields and row, and the followed plan, ids and all. */
      const storedBy = async (more) => {
        freshEnv();
        await drive(uid, more);
        const one = (await tabOf(uid)).rows.find((x) => x.symbol === 'AVGO');
        good(await post(uid, { action: 'plan', op: 'save', sessionId: one.sessionId }));
        const ids = sessions().flatMap((s) => [s.sessionId, s.run?.runId, s.researchWorkId]).filter((id) => typeof id === 'string' && id.length > 5);
        /** The same value as text, with every id this run made (its sessions', its records', its findings') written as "<id>", so two runs can be compared. */
        const plain = (value) => [...new Set(ids)].reduce((text, id) => text.split(id).join('<id>'), JSON.stringify(value)).replace(/\b(?:[a-z]+_)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '<id>');
        const by = Object.fromEntries(sessions().map((s) => [s.planRow.symbol, s]));
        return {
          fields: Object.fromEntries(Object.entries(by).map(([symbol, s]) => [symbol, plain({ question: s.form.fields.question, wrongIf: s.form.fields.wrongIf, nextCheck: s.form.fields.nextCheck })])),
          rows: Object.fromEntries(Object.entries(by).map(([symbol, { planRow: { cameFrom: _from, ...row } }]) => [symbol, plain(row)])),
          cameFrom: Object.values(by).map((s) => s.planRow.cameFrom),
          plan: plain(env.doc(`ideaPlans/${one.sessionId}`)),
          // review PY-5: the whole stored form, and the whole research session but for the two places the id stands in, under any name
          forms: Object.fromEntries(Object.entries(by).map(([symbol, s]) => [symbol, plain(s.form)])),
          sessions: Object.fromEntries(Object.entries(by).map(([symbol, { offerId: _id, planRow: { cameFrom: _from, ...row }, ...rest }]) => [symbol, plain({ ...rest, planRow: row })])),
          ids: Object.values(by).map((s) => s.offerId ?? null),
        };
      };
      const offered = await storedBy({ offerId: OFFER });
      const typed = await storedBy({ text: OFFER_TEXT });
      expect(Object.keys(offered.fields).sort()).toEqual(['AVGO', 'MSFT', 'NVDA']);
      expect(offered.fields).toEqual(typed.fields);
      // what was compared was there: the stored question, the stored test with its kind, its text and its figure, and the day of the next check
      for (const words of [questionOf('AVGO'), '"check":"price"', "Broadcom's shares fall more than 15% from today's close", '"percent":15', '"date":"20']) expect(offered.fields.AVGO, words).toContain(words);
      expect(offered.rows).toEqual(typed.rows);
      expect(offered.plan).toEqual(typed.plan);
      expect(offered.plan.length).toBeGreaterThan(200);
      expect([offered.cameFrom, typed.cameFrom]).toEqual([Array(3).fill({ kind: 'offered', offerId: OFFER }), Array(3).fill({ kind: 'area', offerId: null })]);
      // and so is everything else the research session keeps: the form whole, and the session whole but for the id's two places
      expect(offered.forms).toEqual(typed.forms);
      expect(offered.sessions).toEqual(typed.sessions);
      expect(offered.forms.AVGO.length).toBeGreaterThan(1000);
      expect(typed.ids).toEqual([null, null, null]);
      expect([offered.ids.includes(OFFER), offered.ids.filter((x) => x !== null && x !== OFFER)]).toEqual([true, []]);
    });

    it('no sentence of an opening is stored or sent: the server keeps a code, an id and the company\'s line', async () => {
      await drive(uid, { offerId: OFFER });
      const everything = JSON.stringify([[...env.store.keys()].map((p) => env.doc(p)), await tabOf(uid), state.turns, state.logs, state.lines]);
      for (const words of ['You said', 'Your direction:', 'If you are right', 'If demand goes up', 'does more business', 'sells more.']) expect(everything, words).not.toContain(words);
    });

    it('it is written by the start\'s own write: the same documents, as many times, as a start with typed words', async () => {
      const writesOf = async (more) => { freshEnv(); const from = env.writes.length; good(await start(uid, more)); return env.writes.slice(from).map(([op, path]) => `${op} ${path.split('/')[0]}`); };
      const typed = await writesOf({ text: TYPED });
      expect(typed.filter((w) => w.endsWith(' sharedResearchSessions'))).toHaveLength(1);
      expect(await writesOf({ offerId: OFFER })).toEqual(typed);
    });

    it('the same press again, with another offer: the same run and its first offer, and nothing new is started', async () => {
      const first = good(await start(uid, { offerId: OFFER }));
      const again = good(await start(uid, { offerId: 'another-area' }));
      expect([again.replay, again.run.runId, again.run.direction, sessions().map((s) => s.offerId)]).toEqual([true, first.run.runId, OFFER_TEXT, [OFFER]]);
    });

    it.each([
      ['an id the list does not hold', 'no-such-offer'], ['a name every object has', 'toString'], ['a number', 7], ['null', null], ['a list', [OFFER]], ['nothing', ''],
    ])('%s: refused, and nothing is kept', async (_what, offerId) => {
      const r = await start(uid, { offerId });
      expect([r.status, r.body.error]).toEqual([400, 'invalid_request']);
      expect(sessions()).toEqual([]);
      // nor with words beside it: an id sent is the direction, known or not
      expect((await start(uid, { requestId: 'req-2', offerId, text: TYPED })).status).toBe(400);
      expect(sessions()).toEqual([]);
    });
  });

  describe('a run from typed words keeps no offer, and its rows say what the words were', () => {
    const rowsOf = async () => (await tabOf(uid)).rows.map((x) => [x.symbol, x.cameFrom, x.sells]);
    const kept = () => sessions().map((s) => [Object.hasOwn(s, 'offerId'), s.planRow.cameFrom]);

    it('an area: each plan came from an area, with its company\'s line', async () => {
      await drive(uid, { text: TYPED });
      expect(kept()).toEqual(Array(3).fill([false, { kind: 'area', offerId: null }]));
      expect((await rowsOf()).sort()).toEqual(['NVDA', 'AVGO', 'MSFT'].map((s) => [s, { kind: 'area', offerId: null }, sellsLineOf(s)]).sort());
    });

    it('a thought: its one plan came from a thought, with its company\'s line', async () => {
      state.answer = answers({ read: readTurn('idea') });
      await drive(uid, { text: 'AI is eating all the power.' });
      expect(kept()).toEqual([[false, { kind: 'thought', offerId: null }]]);
      expect(await rowsOf()).toEqual([['ETN', { kind: 'thought', offerId: null }, 'Eaton sells switchgear that data center builders pay for.']]);
    });

    it('one company named in the words: a company, and no line on what it sells was written, so none is kept', async () => {
      state.answer = answers({ read: readTurn('one_company', { company: { name: 'Deere', symbol: 'DE' } }) });
      await drive(uid, { text: 'Deere will sell more tractors.' });
      expect(kept()).toEqual([[false, { kind: 'company', offerId: null }]]);
      expect(await rowsOf()).toEqual([['DE', { kind: 'company', offerId: null }, null]]);
      // the row's `idea` is the form's question then, as before this build: nothing says it is the company's line
      expect((await tabOf(uid)).rows[0].idea).toBe(questionOf('DE'));
    });

    it('a ticker: a company', async () => {
      await drive(uid, { text: 'NVDA' });
      expect(kept()).toEqual([[false, { kind: 'company', offerId: null }]]);
      expect(await rowsOf()).toEqual([['NVDA', { kind: 'company', offerId: null }, null]]);
    });

    it('words that are exactly an offer\'s, typed: an area as any other; only a pick keeps an offer', async () => {
      await drive(uid, { text: OFFER_TEXT });
      expect(kept()).toEqual(Array(3).fill([false, { kind: 'area', offerId: null }]));
    });
  });

  // The plan thread's ruling on item 6: "an exact catalogue match gives that opening, else typed text gives the typed-area line, else
  // today's line. Skip the extra field." A row stored before this build keeps neither fact.
  describe('a plan whose row was stored before this build', () => {
    /** Every session's row as an older build stored it: the two facts taken out of the stored document itself. */
    const older = () => {
      for (const path of pathsUnder('sharedResearchSessions/')) {
        const { offerId: _id, planRow: { cameFrom: _from, sells: _sells, ...planRow }, ...session } = env.doc(path);
        env.store.set(path, { ...session, planRow });
      }
      // taken out: no stored row says where it came from any more
      expect(sessions().map((s) => [Object.hasOwn(s.planRow, 'cameFrom'), Object.hasOwn(s.planRow, 'sells'), typeof s.planRow.direction])).toEqual(sessions().map(() => [false, false, typeof sessions()[0].planRow.direction]));
    };

    it('its words are exactly an offer\'s: that offer; nothing is said to be its company\'s line', async () => {
      await drive(uid, { text: OFFER_TEXT });
      older();
      expect((await tabOf(uid)).rows.map((x) => [x.cameFrom, x.sells])).toEqual(Array(3).fill([{ kind: 'offered', offerId: OFFER }, null]));
    });
    it('any other typed words: an area', async () => {
      await drive(uid, { text: TYPED });
      older();
      expect((await tabOf(uid)).rows.map((x) => [x.cameFrom, x.sells])).toEqual(Array(3).fill([{ kind: 'area', offerId: null }, null]));
    });
    it('a ticker: a company', async () => {
      await drive(uid, { text: 'NVDA' });
      older();
      expect((await tabOf(uid)).rows.map((x) => [x.cameFrom, x.sells])).toEqual([[{ kind: 'company', offerId: null }, null]]);
    });
  });
});
