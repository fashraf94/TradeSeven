// api/forge/shared-research.peerMap.route.test.js
//
// The peer map, first version (beta task 1.4) — AT THE ROUTE, on the atomic in-memory Firestore double with the model,
// the search and the market reads as seams (no network, no model call), as the form's own route test runs:
//   - the switch off: nothing reads the map (rule 4), and neither does the builder's path with it on or off;
//   - on: the map is read once per pass-2 step, after the model's turn, with the session's list and today; the last
//     step reads the map's peers' earnings in a read of their own, beside the one it makes with no map (task 1.7 review,
//     KB-3); the final form holds them first, with their evidence;
//   - the model never sees the map (rule 1): a step after one whose form was not final sends the model the same system
//     prompt, user message and search as when the map holds nothing for the stock, a stored name the map's peer alone
//     would bring into the step's checks included; a pass-1 step never reads it;
//   - a form that stops after two failed steps gets no map peers;
//   - a map peer's name is the session's stored name, as every other company on the form (rule 7); a customer link's
//     sentence (beta task 1.7) names both companies by the names the form shows them under;
//   - a reader that throws leaves the step and the form as they would be with no map.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  form: 'allowlist', allowlisted: true, db: null, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], closeAnswer: null, earningsAnswer: null,
  mapReads: [], mapCalls: [], mapEmpty: false, mapThrow: null, universe: 'off', mapAnswer: null,
}));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'on',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  get SHARED_RESEARCH_UNIVERSE_MODE() { return state.universe; },
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => state.allowlisted }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => ({ uid: 'u1' }) }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return typeof next === 'function' ? next(args) : next;
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => {
      state.retrievals.push(args);
      return state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => state.closeAnswer ?? { ok: true, close: 400, date: '2026-12-09' },
  readEarningsDates: async (args) => { state.earnings.push(args); return (typeof state.earningsAnswer === 'function' ? state.earningsAnswer(args) : state.earningsAnswer) ?? { ok: true, dates: {} }; },
}));
// the reader, watched: every call of every function it exports is counted (`mapCalls`) with the number of model turns
// before it, and peerMapPeersOf's with its arguments (`mapReads`); `mapEmpty` makes it hold nothing; `mapThrow` names a
// function that throws; `mapAnswer` is peerMapPeersOf's answer
vi.mock('../_utils/sharedResearch/peerMap.js', async (importOriginal) => {
  const real = await importOriginal();
  const watched = {};
  for (const [k, v] of Object.entries(real)) {
    watched[k] = typeof v !== 'function' ? v : (...args) => {
      state.mapCalls.push({ fn: k, turnsBefore: state.turns.length });
      if (k === 'peerMapPeersOf') state.mapReads.push({ args, turnsBefore: state.turns.length });
      if (state.mapThrow === k) throw new Error('test: the peer map cannot be read');
      if (state.mapEmpty && k === 'peerMapPeersOf') return { peers: [], offList: [] };
      if (state.mapEmpty && k === 'peerMapSymbolsOf') return [];
      if (state.mapAnswer && k === 'peerMapPeersOf') return state.mapAnswer;
      return v(...args);
    };
  }
  return watched;
});

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { etDateOf } = await import('../_utils/sharedResearch/session.js');
const { sessionAfter } = await import('../_utils/sharedResearch/formSchedule.js');
const { peerMapPeersOf: realPeersOf } = await vi.importActual('../_utils/sharedResearch/peerMap.js');
const { PEER_MAP_LINKS } = await import('../_utils/sharedResearch/peerMapData.js');
const { gameUniverse } = await import('../_utils/sharedResearch/companies.js');
/** A calendar day `n` days after another, worked out here and not by the code under test. */
const daysAfter = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

const AGENT = { ownerId: 'u1', name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
let env;
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
// beta task 1.5: a sentence form's first request is its read step (its own request, no search). These rows read the
// sentence as an idea first, so the steps that follow are main's, unchanged; the read's call is counted where a row
// counts calls
const READ_IDEA = () => ({ ok: true, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states a trend.' }, usage: { input: 300, output: 40 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 400, costUsd: 0.001, stopReason: 'end_turn' });
const cutOff = { ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' };
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = () => state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
const openForm = (text, requestId = 'req-1') => post({ action: 'form', op: 'open', requestId, text });
const stepForm = (sessionId, n) => post({ action: 'form', op: 'step', sessionId, stepId: uuid(n) });
const readAsIdea = async (sessionId, n = 100) => {
  state.turnQueue.push(READ_IDEA());
  const r = await post({ action: 'form', op: 'step', sessionId, stepId: uuid(n) });
  expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
  expect(r.body.form.route).toMatchObject({ state: 'read', kind: 'idea' });
  return r;
};

/** A Constellation Energy fill: the fact, a price wrong-if, and the agent's peers (`peers`: how many of Eaton and GE Vernova). */
const CEG_FILL = ({ peers = 2 } = {}) => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'Constellation Energy reported third-quarter earnings up 12 percent.', symbol: 'CEG', company: 'Constellation Energy', item: 1, date: null },
    { tempId: 't2', kind: 'relationship', fact: 'Eaton supplies grid equipment to Constellation Energy.', symbol: 'ETN', company: 'Eaton', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'GE Vernova supplies turbines to Constellation Energy.', symbol: 'GEV', company: 'GE Vernova', item: 3, date: null },
  ],
  question: "Will Constellation Energy's earnings keep rising next year?",
  fact: 't1',
  wrongIf: { text: "Constellation Energy's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [
    { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies grid equipment that Constellation Energy buys.', ref: 't2' },
    { name: 'GE Vernova', symbol: 'GEV', relation: 'supplier', why: 'GE Vernova supplies turbines that Constellation Energy buys.', ref: 't3' },
  ].slice(0, peers),
  whatToCheck: "Whether Constellation Energy's earnings keep rising.",
  plain: 'Constellation Energy reported higher earnings.',
});

/** A United Parcel Service fill: the map gives Amazon as its customer (a customer link, task 1.7). */
const UPS_FILL = ({ peers = 2 } = {}) => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'United Parcel Service reported third-quarter revenue down 4 percent.', symbol: 'UPS', company: 'United Parcel Service', item: 1, date: null },
    { tempId: 't2', kind: 'coverage', fact: 'FedEx delivers parcels in competition with United Parcel Service.', symbol: 'FDX', company: 'FedEx', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'Boeing supplies cargo aircraft to United Parcel Service.', symbol: 'BA', company: 'Boeing', item: 3, date: null },
  ],
  question: "Will United Parcel Service's revenue keep falling next year?",
  fact: 't1',
  wrongIf: { text: "United Parcel Service's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [
    { name: 'FedEx', symbol: 'FDX', relation: 'competitor', why: 'FedEx competes with United Parcel Service for parcel customers.', ref: 't2' },
    { name: 'Boeing', symbol: 'BA', relation: 'supplier', why: 'Boeing supplies the cargo aircraft United Parcel Service flies.', ref: 't3' },
  ].slice(0, peers),
  whatToCheck: "Whether United Parcel Service's revenue keeps falling.",
  plain: 'United Parcel Service reported lower revenue.',
});

beforeEach(() => {
  env = makeSrFirestore({ 'agents/agent-1': AGENT });
  Object.assign(state, {
    form: 'allowlist', allowlisted: true, db: env.db, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], closeAnswer: null, earningsAnswer: null,
    mapReads: [], mapCalls: [], mapEmpty: false, mapThrow: null, universe: 'off', mapAnswer: null,
  });
});

describe('the switch off: nothing reads the map (rule 4)', () => {
  it.each([
    ['off', { form: 'off' }],
    ['on, but the player is not on the allowlist', { allowlisted: false }],
    ['an unknown value', { form: 'on' }],
  ])('%s: the form action is refused, and the map is never read', async (_, over) => {
    Object.assign(state, over);
    const open = await openForm('CEG');
    const step = await stepForm('9a8b7c6d-5e4f-4a3b-8c2d-0000000000ff', 1);
    const read = await get({ sessionId: '9a8b7c6d-5e4f-4a3b-8c2d-0000000000ff' });
    expect([open.statusCode, step.statusCode]).toEqual([400, 400]);
    expect(read.statusCode).not.toBe(200);
    expect(state.turns).toEqual([]);
    expect(state.mapReads).toEqual([]);
    expect(state.mapCalls).toEqual([]);
  });
});

describe('the builder\'s path never reads the map, with the form\'s switch on or off (rule 4)', () => {
  it.each([['on', 'allowlist'], ['off', 'off']])('the form switch %s: a builder session opens, takes a step to the model and reads back, and nothing of the map is called', async (_, form) => {
    state.form = form;
    const o = await post({ action: 'open', requestId: 'req-b1', entry: { kind: 'observation', observation: 'Data centers are running short of power.' } });
    expect(o.statusCode, JSON.stringify(o.body)).toBe(200);
    const id = o.body.session.sessionId;
    searched();
    state.turnQueue.push(turnOk({}));
    const step = await post({ action: 'step', sessionId: id, stepId: uuid(1), intent: 'build', goal: 'map_segments' });
    expect(step.statusCode).not.toBe(500);
    // the builder's step reached the model: the path ran
    expect(state.turns).toHaveLength(1);
    const read = await get({ sessionId: id });
    expect(read.statusCode).toBe(200);
    expect(read.body.form).toBeUndefined();
    expect(state.mapCalls).toEqual([]);
  });
});

describe('the switch on: read by code after the model\'s turn, joined once the form is final', () => {
  it('Constellation Energy: one read, after the one model turn, with the game list and today; Microsoft first, from the map, with its evidence', async () => {
    const todayEt = etDateOf(new Date().toISOString());
    state.earningsAnswer = { ok: true, dates: { MSFT: [sessionAfter(todayEt, 2)] } };
    const o = await openForm('CEG');
    searched();
    state.turnQueue.push(CEG_FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.mapReads).toHaveLength(1);
    expect(state.mapCalls.map((c) => [c.fn, c.turnsBefore])).toEqual([['peerMapSymbolsOf', 1], ['peerMapPeersOf', 1]]);
    const [{ args: [symbol, opts], turnsBefore }] = state.mapReads;
    expect([symbol, opts.universe, opts.todayEt, turnsBefore]).toEqual(['CEG', gameUniverse, todayEt, 1]);
    // the last step's earnings reads: the step's own symbols, the read it makes with no map, then the map's peer in a read
    // of its own (task 1.7 review, KB-3), so a read that fails for a map symbol never takes a date away. Then, since how long to follow a plan is
    // said on every plan (the go of 30 Dec 2026): the form finished, its test holds no day and neither read listed a report of Constellation's own,
    // so the step asks once more, for Constellation alone, from today to 98 days ahead. The two reads before it are as they were, letter for letter.
    expect(state.earnings.map((e) => e.symbols)).toEqual([['CEG', 'ETN', 'GEV'], ['MSFT'], ['CEG']]);
    expect(state.earnings[1]).toMatchObject({ from: state.earnings[0].from, to: state.earnings[0].to });
    expect([state.earnings[0].from, state.earnings[0].to, state.earnings[2].from, state.earnings[2].to]).toEqual([todayEt, daysAfter(todayEt, 31), todayEt, daysAfter(todayEt, 98)]);
    const peers = r.body.form.fields.peers;
    const [msft] = realPeersOf('CEG', { universe: gameUniverse, todayEt }).peers;
    // the link's date is read from the record, so a newer connections file needs no edit here
    const { expiresOn } = PEER_MAP_LINKS.find((l) => l.linkId === 'ai-data-center-electricity/CEG/power-crane-ppa');
    expect(peers.items.map((p) => [p.symbol, p.relation, p.from])).toEqual([['MSFT', 'customer', 'map'], ['ETN', 'supplier', 'research'], ['GEV', 'supplier', 'research']]);
    expect(peers.items[0]).toEqual({
      symbol: 'MSFT', name: msft.name, relation: 'customer', from: 'map', source: 'connections', linkId: 'ai-data-center-electricity/CEG/power-crane-ppa', otherLinkIds: [],
      link: msft.link, figure: null, quote: msft.quote, url: msft.url, publishedDate: '2024-09-20', namedAs: null, expiresOn, dueForRecheck: todayEt > expiresOn,
      research: null,
    });
    expect(peers.confirmed).toMatch(/^The peer map confirmed Microsoft Corporation \(MSFT\)\. This session's research confirmed .*\(ETN\) and .*\(GEV\)\.$/);
    expect(r.body.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(r.body.form.list).toBe('game');
    // Microsoft reports within five sessions: the check is its report day
    expect(r.body.form.fields.nextCheck).toMatchObject({ rule: 'earnings', earningsSymbol: 'MSFT', date: sessionAfter(todayEt, 2) });
    // the stored form is the answered one
    expect(env.doc(`sharedResearchSessions/${o.body.session.sessionId}`).form.fields.peers).toEqual(peers);
  });
  it('a stock the map does not hold: the read finds nothing; the agent\'s peers are marked from this session\'s research; the earnings read is as before', async () => {
    const o = await openForm('DE');
    searched();
    state.turnQueue.push(turnOk({
      findings: [
        { tempId: 't1', kind: 'earnings_fact', fact: 'Deere reported fiscal fourth-quarter sales down 11 percent.', symbol: 'DE', company: 'Deere', item: 1, date: null },
        { tempId: 't2', kind: 'coverage', fact: 'Caterpillar sells tractors and loaders that compete with Deere.', symbol: 'CAT', company: 'Caterpillar', item: 2, date: null },
        { tempId: 't3', kind: 'relationship', fact: 'Eaton supplies electrical parts to Deere.', symbol: 'ETN', company: 'Eaton', item: 3, date: null },
      ],
      question: "Will Deere's sales to farmers keep falling through next year?",
      fact: 't1',
      wrongIf: { text: "Deere's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
      peers: [
        { name: 'Caterpillar', symbol: 'CAT', relation: 'competitor', why: 'Caterpillar competes with Deere for machine buyers.', ref: 't2' },
        { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies parts that go into Deere machines.', ref: 't3' },
      ],
      whatToCheck: "Whether Deere's orders from farmers keep falling.",
      plain: 'Deere reported lower sales.',
    }));
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form.next).toBe('done');
    expect(state.mapReads.map((m) => [m.args[0], m.turnsBefore])).toEqual([['DE', 1]]);
    expect(state.earnings[0].symbols).toEqual(['DE', 'CAT', 'ETN']);
    expect(r.body.form.fields.peers).toMatchObject({
      items: [{ symbol: 'CAT', from: 'research' }, { symbol: 'ETN', from: 'research' }], dropped: [], state: 'filled', reason: null,
      confirmed: 'This session\'s research confirmed Caterpillar Inc (CAT) and Eaton Corporation PLC (ETN).',
    });
  });
  it('a map peer off the session\'s list (Corning, as for Meta on the game list): recorded in dropped, never in the earnings read', async () => {
    const todayEt = etDateOf(new Date().toISOString());
    const glw = realPeersOf('META', { universe: gameUniverse, todayEt }).offList;
    expect(glw.map((p) => p.symbol)).toEqual(['GLW']);
    state.mapAnswer = { peers: realPeersOf('CEG', { universe: gameUniverse, todayEt }).peers, offList: glw };
    const o = await openForm('CEG');
    searched();
    state.turnQueue.push(CEG_FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    // the last read is the chosen company's own, 98 days ahead (how long to follow a plan): Corning is in none of the three
    expect(state.earnings.map((e) => e.symbols)).toEqual([['CEG', 'ETN', 'GEV'], ['MSFT'], ['CEG']]);
    expect(r.body.form.fields.peers.dropped).toEqual([{ name: glw[0].name, symbol: 'GLW', reason: glw[0].reason, from: 'map', source: 'connections', linkId: glw[0].linkId, otherLinkIds: [] }]);
  });
  it('a research-list session: the map is read with the session\'s own list, not the game\'s', async () => {
    state.universe = 'on';
    const o = await openForm('TSM');
    expect(o.body.form).toMatchObject({ list: 'research', pass: 2 });
    searched();
    state.turnQueue.push(turnOk({}));
    await stepForm(o.body.session.sessionId, 1);
    expect(state.mapReads.map((m) => [m.args[0], m.args[1].universe.research, m.args[1].universe === gameUniverse])).toEqual([['TSM', true, false]]);
  });
});

describe('a pass-1 step never reads the map', () => {
  it('a sentence opens at pass 1, with no stock chosen: its first step reaches the model, and nothing of the map is called or logged', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const o = await openForm('Data centers are running short of power.');
      expect(o.body.form).toMatchObject({ pass: 1, choice: null });
      await readAsIdea(o.body.session.sessionId);
      searched();
      state.turnQueue.push(turnOk({}));
      await stepForm(o.body.session.sessionId, 1);
      expect(state.turns).toHaveLength(2); // the read's call, then the find's
      expect(state.turns.at(-1).system).toContain('This step finds who gets paid');
      expect(state.mapCalls).toEqual([]);
      expect(logged.mock.calls.filter((c) => String(c[0]).includes('peer map'))).toEqual([]);
    } finally {
      logged.mockRestore();
    }
  });
});

/** A fill whose extra finding names Microsoft only as "Microsoft Azure": its symbol stands only where a stored name for Microsoft matches those words. */
const MSFT_AS_AZURE = () => {
  const t = CEG_FILL({ peers: 1 });
  return { ...t, output: { ...t.output, findings: [...t.output.findings, { tempId: 't4', kind: 'relationship', fact: 'Microsoft Azure signed a 20-year power deal with Constellation Energy.', symbol: 'MSFT', company: 'Microsoft Azure', item: 2, date: null }] } };
};
/** The same for a customer link (task 1.7 review, KC-5): a finding names Amazon only as "Amazon Web Services". */
const AMZN_AS_AWS = () => {
  const t = UPS_FILL({ peers: 1 });
  return { ...t, output: { ...t.output, findings: [...t.output.findings, { tempId: 't4', kind: 'relationship', fact: 'Amazon Web Services ships its servers with United Parcel Service.', symbol: 'AMZN', company: 'Amazon Web Services', item: 2, date: null }] } };
};

describe('the model never sees the map (rule 1)', () => {
  /** Two steps of a form (Constellation Energy's unless said) whose first step leaves it open; the model's inputs on each step. */
  async function twoSteps({ peers, closeAnswer = null, seed = {}, first = null, symbol = 'CEG', fill = CEG_FILL }) {
    env = makeSrFirestore({ 'agents/agent-1': AGENT, ...seed });
    Object.assign(state, { db: env.db, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], mapReads: [], mapCalls: [], closeAnswer });
    const o = await openForm(symbol);
    searched();
    state.turnQueue.push(first ?? fill({ peers }));
    const firstStep = await stepForm(o.body.session.sessionId, 1);
    expect(firstStep.statusCode, JSON.stringify(firstStep.body)).toBe(200);
    // the second step fills what is left: two peers, and the close is read
    state.closeAnswer = null;
    searched();
    state.turnQueue.push(fill({ peers: 2 }));
    const second = await stepForm(o.body.session.sessionId, 2);
    expect(second.statusCode, JSON.stringify(second.body)).toBe(200);
    // the ids the store mints differ run to run: each is numbered in order of first appearance before comparing
    const ids = new Map();
    const numbered = (text) => text.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (id) => {
      if (!ids.has(id)) ids.set(id, `#${ids.size + 1}`);
      return ids.get(id);
    });
    return {
      first: firstStep.body.form, second: second.body.form,
      inputs: state.turns.map((t) => numbered(JSON.stringify({ system: t.system, user: t.user, schema: t.schema }))), searches: state.retrievals.map((x) => numbered(JSON.stringify(x))),
    };
  }
  it.each([
    ['the peers left open by the fill', { peers: 1 }],
    ['a form the price-close rule reopened', { peers: 2, closeAnswer: { ok: false, reason: 'no_bar' } }],
    // the session's stored name for Microsoft differs from the list's, and the first step's finding names it only in
    // those words: the map's peer alone must not bring that name into the step's checks
    ['a stored name for the map\'s peer that the agent wrote but did not resolve', { peers: 1, seed: { 'peerRankings/MSFT': { name: 'Microsoft Azure Corporation' } }, first: MSFT_AS_AZURE() }],
    // the same for a customer link (task 1.7): Amazon as United Parcel Service's customer, its stored name the agent's words
    ['a customer link\'s peer, its stored name the words the agent wrote', { peers: 1, symbol: 'UPS', fill: UPS_FILL, mapPeer: 'AMZN', seed: { 'peerRankings/AMZN': { name: 'Amazon Web Services Inc' } }, first: AMZN_AS_AWS() }],
  ])('%s: the next step sends the model the same words as when the map holds nothing, and the form between steps holds no map peer', async (_, setup) => {
    const peer = setup.mapPeer ?? 'MSFT';
    state.mapEmpty = false;
    const withMap = await twoSteps(setup);
    state.mapEmpty = true;
    const without = await twoSteps(setup);
    expect(withMap.inputs).toHaveLength(2);
    expect(withMap.inputs).toEqual(without.inputs);
    expect(withMap.searches).toEqual(without.searches);
    expect(withMap.first.next).toBe('step');
    const numberedPeers = (f) => JSON.stringify(f.fields.peers).replace(/f_[0-9a-f-]{36}/g, 'f_#');
    expect(numberedPeers(withMap.first)).toBe(numberedPeers(without.first));
    expect(withMap.first.fields.peers.items.some((p) => p.from === 'map' || p.symbol === peer)).toBe(false);
    // once final, the map's peer is there
    expect(withMap.second.next).toBe('done');
    expect(withMap.second.fields.peers.items[0]).toMatchObject({ symbol: peer, from: 'map' });
    expect(without.second.fields.peers.items.some((p) => p.symbol === peer)).toBe(false);
  });
});

describe('a form that stops after two failed steps gets no map peers', () => {
  it('the steps failed before the checks: the map is never read, and the peers stay as they were', async () => {
    const o = await openForm('CEG');
    for (const n of [1, 2]) {
      searched();
      state.turnQueue.push(cutOff);
      await stepForm(o.body.session.sessionId, n);
    }
    const form = env.doc(`sharedResearchSessions/${o.body.session.sessionId}`).form;
    expect(form.state).toBe('incomplete');
    expect(form.fields.peers.items).toEqual([]);
    expect(form.fields.peers.confirmed).toBeUndefined();
    expect(state.mapReads).toEqual([]);
  });
});

describe('a map peer\'s name is the session\'s own (rule 7)', () => {
  it('Microsoft\'s stored name, read with the step\'s names though the agent never wrote Microsoft: one name for it on the form', async () => {
    env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/MSFT': { name: 'Microsoft Corp' } });
    state.db = env.db;
    const o = await openForm('CEG');
    searched();
    state.turnQueue.push(CEG_FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.turns[0].user).not.toMatch(/Microsoft/);
    expect(state.mapReads[0].args[1].names).toMatchObject({ MSFT: 'Microsoft Corp' });
    const peers = r.body.form.fields.peers;
    expect(peers.items[0]).toMatchObject({ symbol: 'MSFT', name: 'Microsoft Corp', from: 'map' });
    expect(peers.confirmed).toMatch(/^The peer map confirmed Microsoft Corp \(MSFT\)\. /);
  });
  it('a customer link (beta task 1.7): its sentence names both companies as the form does — Amazon by its stored name, UPS as the form\'s choice, even when the store renames UPS after the choice (review KB-1)', async () => {
    env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/AMZN': { name: 'Amazon.com, Inc. (stored)' } });
    state.db = env.db;
    const o = await openForm('UPS');
    const chosenName = o.body.form.choice.name;
    // the store names United Parcel Service otherwise by the time of the last step: the form still shows its choice's name
    await env.db.collection('peerRankings').doc('UPS').set({ name: 'UPS, as the store renamed it' });
    searched();
    state.turnQueue.push(UPS_FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form.choice.name).toBe(chosenName);
    expect(chosenName).not.toBe('UPS, as the store renamed it');
    expect(state.mapReads[0].args[1].names).toMatchObject({ AMZN: 'Amazon.com, Inc. (stored)', UPS: chosenName });
    const peers = r.body.form.fields.peers;
    expect(r.body.form.next).toBe('done');
    expect(peers.items.map((p) => [p.symbol, p.from, p.relation])).toEqual([['AMZN', 'map', 'customer'], ['FDX', 'research', 'competitor'], ['BA', 'research', 'supplier']]);
    const [amzn] = peers.items;
    expect(amzn).toMatchObject({ name: 'Amazon.com, Inc. (stored)', source: 'kb-major-customers', linkId: 'UPS/major_customer/amazon-com-inc/FY2025', namedAs: null });
    expect(amzn.link).toBe(`${chosenName} got about 10.6% of its total revenue from Amazon.com, Inc. (stored) in 2025.`);
    expect(amzn.link).not.toMatch(/renamed/);
    expect(amzn.figure).toMatchObject({ value: 10.6, qualifier: 'approximately', base: 'total_revenue' });
  });
});

describe('the chosen stock\'s name in a customer link\'s sentence, on a player\'s pick (task 1.7 review, KB-1 and RB)', () => {
  /** A find step that offers United Parcel Service as Amazon's supplier, so the player can pick it. */
  const FIND_UPS = () => turnOk({
    flow: { payers: [{ name: 'Amazon', symbol: 'AMZN' }], bought: 'parcel delivery for online orders', paid: [{ name: 'United Parcel Service', symbol: 'UPS' }] },
    premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
    findings: [{ tempId: 't1', kind: 'relationship', fact: 'United Parcel Service delivers parcels for online shops.', symbol: 'UPS', company: 'United Parcel Service', item: 1, date: null }],
    candidates: [{ name: 'United Parcel Service', symbol: 'UPS', role: 'Supplier', sells: 'United Parcel Service sells parcel delivery that online shops pay for.', ifRight: 'gains', link: 't1' }],
    context: [],
    plain: 'United Parcel Service is paid for the deliveries.',
  });
  it('the player picks UPS, whose stored name differs from the one the form shows: the sentence names it as the form does, and Amazon by its stored name', async () => {
    env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/UPS': { name: 'United Parcel Service (stored)' }, 'peerRankings/AMZN': { name: 'Amazon (stored)' } });
    state.db = env.db;
    const o = await openForm('Online shopping keeps growing.');
    await readAsIdea(o.body.session.sessionId);
    searched();
    state.turnQueue.push(FIND_UPS());
    const p1 = await stepForm(o.body.session.sessionId, 1);
    expect(p1.statusCode, JSON.stringify(p1.body)).toBe(200);
    searched();
    state.turnQueue.push(UPS_FILL());
    const r = await post({ action: 'form', op: 'step', sessionId: o.body.session.sessionId, stepId: uuid(2), choice: { symbol: 'UPS' } });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    const form = r.body.form;
    expect(form.choice.symbol).toBe('UPS');
    expect(form.next).toBe('done');
    const amzn = form.fields.peers.items.find((p) => p.symbol === 'AMZN');
    expect(amzn).toMatchObject({ name: 'Amazon (stored)', from: 'map', source: 'kb-major-customers' });
    expect(amzn.link).toBe(`${form.choice.name} got about 10.6% of its total revenue from Amazon (stored) in 2025.`);
    expect(state.mapReads.at(-1).args[1].names).toMatchObject({ UPS: form.choice.name, AMZN: 'Amazon (stored)' });
  });
});

describe('the map\'s symbols are read apart from the step\'s own (task 1.7 review, KB-3)', () => {
  /** One Constellation Energy form to its last step; its next check and the earnings reads made. */
  async function lastStep({ mapEmpty, earningsAnswer }) {
    env = makeSrFirestore({ 'agents/agent-1': AGENT });
    Object.assign(state, { db: env.db, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], mapReads: [], mapCalls: [], mapEmpty, earningsAnswer });
    const o = await openForm('CEG');
    searched();
    state.turnQueue.push(CEG_FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form.next).toBe('done');
    return { nextCheck: r.body.form.fields.nextCheck, reads: state.earnings.map((e) => e.symbols) };
  }
  it('a read that fails only when a map symbol is in it never takes the agent\'s date away: the next check is the one with no map', async () => {
    const todayEt = etDateOf(new Date().toISOString());
    // the market refuses any request naming Microsoft, the map's peer; Eaton, the agent's, reports within five sessions
    const earningsAnswer = (args) => (args.symbols.includes('MSFT') ? { ok: false, reason: 'http_500' } : { ok: true, dates: { ETN: [sessionAfter(todayEt, 2)] } });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    let withMap;
    let without;
    try {
      withMap = await lastStep({ mapEmpty: false, earningsAnswer });
      // the map's read failing is logged, never stored (review RB-1)
      expect(logged.mock.calls.filter((c) => String(c[0]).includes('peer map earnings read failed'))).toEqual([['[shared-research] the peer map earnings read failed:', 'http_500']]);
      logged.mockClear();
      without = await lastStep({ mapEmpty: true, earningsAnswer });
      expect(logged.mock.calls.filter((c) => String(c[0]).includes('peer map'))).toEqual([]);
    } finally {
      logged.mockRestore();
    }
    // each ends with the read of the chosen company alone, 98 days ahead (how long to follow a plan); it changes nothing of the next check
    expect(withMap.reads).toEqual([['CEG', 'ETN', 'GEV'], ['MSFT'], ['CEG']]);
    expect(without.reads).toEqual([['CEG', 'ETN', 'GEV'], ['CEG']]);
    expect(without.nextCheck).toMatchObject({ date: sessionAfter(todayEt, 2), rule: 'earnings', earningsSymbol: 'ETN' });
    expect(withMap.nextCheck).toEqual(without.nextCheck);
  });
  it('the map\'s read succeeds: its peer\'s date counts, the earlier one', async () => {
    const todayEt = etDateOf(new Date().toISOString());
    const earningsAnswer = (args) => ({ ok: true, dates: Object.fromEntries([['ETN', [sessionAfter(todayEt, 3)]], ['MSFT', [sessionAfter(todayEt, 1)]]].filter(([s]) => args.symbols.includes(s))) });
    const withMap = await lastStep({ mapEmpty: false, earningsAnswer });
    const without = await lastStep({ mapEmpty: true, earningsAnswer });
    expect(without.nextCheck).toMatchObject({ date: sessionAfter(todayEt, 3), earningsSymbol: 'ETN' });
    expect(withMap.nextCheck).toMatchObject({ date: sessionAfter(todayEt, 1), earningsSymbol: 'MSFT' });
  });
  it('the step\'s own read fails: the next check is as with no map, whatever the map\'s read says', async () => {
    const todayEt = etDateOf(new Date().toISOString());
    const earningsAnswer = (args) => (args.symbols.includes('CEG') ? { ok: false, reason: 'timeout' } : { ok: true, dates: { MSFT: [sessionAfter(todayEt, 1)] } });
    const withMap = await lastStep({ mapEmpty: false, earningsAnswer });
    const without = await lastStep({ mapEmpty: true, earningsAnswer });
    expect(withMap.nextCheck).toEqual(without.nextCheck);
  });
});

describe('a reader that throws leaves the step and the form as they would be with no map', () => {
  it.each([['peerMapSymbolsOf'], ['peerMapPeersOf']])('%s throws: the step succeeds, nothing is joined, nothing is marked, and the throw is logged', async (fn) => {
    state.mapThrow = fn;
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const o = await openForm('CEG');
      searched();
      state.turnQueue.push(CEG_FILL());
      const r = await stepForm(o.body.session.sessionId, 1);
      expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
      expect(r.body.form).toMatchObject({ state: 'complete', next: 'done', failedSteps: [] });
      const peers = r.body.form.fields.peers;
      expect(peers.items.map((p) => [p.symbol, p.from])).toEqual([['ETN', undefined], ['GEV', undefined]]);
      expect(peers.confirmed).toBeUndefined();
      expect(state.earnings[0].symbols).toEqual(['CEG', 'ETN', 'GEV']);
      expect(logged.mock.calls.some((c) => String(c[0]).includes('the peer map read threw'))).toBe(true);
    } finally {
      logged.mockRestore();
    }
  });
});
