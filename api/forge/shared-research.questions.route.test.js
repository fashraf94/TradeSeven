// api/forge/shared-research.questions.route.test.js
//
// Shared Research B7a (Amendment C) — THE FIVE QUESTIONS AT THE ROUTE, on the atomic in-memory Firestore double with
// the model and the search as seams (no network). The switch is read per request (K-3) and every builder answer carries
// the view while it is on (N-4); own words get a claim check beside the rest (N-6); `find_against` lands a sourced point
// against and nothing else, says so when none turned up, and the save carries it (N-7 to N-9); each completed step
// stores its report, shown on the session (N-13); the `question` action — one proposal at most, counted as a framing,
// each limit, a failed call, the player's edit, every refusal, the prompt line (N-11, N-12); Explore's read (C3).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', questions: 'on', user: { uid: 'u1' }, db: null, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [],
}));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_BUILDER_MODE() { return state.builder; },
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_QUESTIONS_MODE() { return state.questions; },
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

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { etDateOf } = await import('../_utils/sharedResearch/session.js');
const { NO_AGAINST_LINE } = await import('../_utils/sharedResearch/thesisSchema.js');
const { buildQuestionSystemPrompt, renderFrameUser } = await import('../_utils/sharedResearch/stepPrompt.js');
const { QUESTION_SCHEMA } = await import('../_utils/sharedResearch/investigationQuestion.js');
const { FRAMINGS_PER_DAY, GLOBAL_FRAMINGS_PER_DAY_DEFAULT, THESIS_QUESTIONS } = await import('../../src/constants/sharedResearch.js');

const UID = 'u1';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const ITEMS = [
  { index: 0, url: 'https://news.example.com/nvda-ai', title: 'Nvidia accelerators lead AI data centers', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z', highlights: ['Nvidia sells the accelerators most AI data centers buy.'] },
  { index: 1, url: 'https://news.example.com/nvda-rev', title: 'Nvidia data-center revenue', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z', highlights: ['Data-center sales were most of its revenue.'] },
  { index: 2, url: 'https://news.example.com/buyers', title: 'Large buyers design their own chips', host: 'news.example.com', publishedDate: '2026-11-08T00:00:00.000Z', highlights: ['Several large buyers design their own chips.'] },
];
const seed = (extra = {}) => makeSrFirestore({
  'agents/agent-1': AGENT,
  'fantasyTimesStories/story-1': { headline: 'Data centers push accelerator orders higher', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-12T13:00:00.000Z', primaryTicker: 'NVDA', tickers: ['NVDA'], status: 'published', type: 'sector' },
  'exploreStories/ex-1': { status: 'published', title: 'Who sells the glass inside AI data centers', version: 3, reporter: { name: 'Ana', beat: 'Thematic & Industry Research' }, publishedAt: '2026-11-25T13:00:00.000Z', tickers: ['NVDA'] },
  'peerRankings/NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
  ...extra,
});
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
const turnOk = (output, model = 'claude-sonnet-5-5') => ({ ok: true, output, usage: { input: 8000, output: 600 }, model, attempts: 1, elapsedMs: 900, costUsd: 0.022, stopReason: 'end_turn' });
const asked = (question) => turnOk({ question }, 'claude-haiku-5-5');
const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: null, segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
const out = (over) => turnOk({ ...EMPTY, ...over });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const opId = (n) => `1b2c3d4e-5f6a-4b7c-8d9e-${String(n).padStart(12, '0')}`;
let env;
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);
const today = () => etDateOf(new Date().toISOString());

const MAP = () => out({
  reply: 'Here is how the theme splits.',
  segments: [{ label: 'GPUs and accelerators', line: 'The chips that train and run models', refs: [] }, { label: 'Data-center power', line: 'Electricity and cooling for the buildings', refs: [] }],
  pick: { value: 'GPUs and accelerators', reason: 'It is where sales tie most directly to the theme.' },
});
const CHECK = (findings = [{ tempId: 'v1', kind: 'release', fact: 'Nvidia reported record data-center revenue.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: '2026-11-07', supersedes: null }]) => out({
  reply: 'The company\'s own release states it.', findings, themeSuggestion: '',
});
const NAMES = () => out({
  reply: 'One listed company has a sourced connection to this segment.',
  findings: [{ tempId: 'n1', kind: 'relationship', fact: 'Nvidia sells the accelerators most AI data centers buy.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
  companies: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Supplier', relationshipRef: 'n1', openRef: null, claim: null }],
  pick: { value: 'NVDA', reason: 'It has the sourced connection.' },
});
/** A why with NO point against (so find_against is offered once it is confirmed). */
const WHY = () => out({
  reply: 'One reason holds up in the sources.',
  findings: [{ tempId: 'w1', kind: 'earnings_fact', fact: 'Nvidia said data-center sales were most of its revenue.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: null, supersedes: null }],
  why: { shared: 'it sells the accelerators AI data centers are buying', reasons: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', text: 'Data-center sales are most of its revenue.', refs: ['w1'] }], against: { text: '', refs: [] } },
  wrongIfOptions: [{ text: 'big buyers cut accelerator spending for two quarters', refs: [] }],
  timeFramePick: { horizon: 'positional', reason: 'Spending plans run over several quarters.' },
  pick: { value: 'big buyers cut accelerator spending for two quarters', reason: 'It is checkable.' },
});
const AGAINST = () => turnOk({
  reply: 'Big buyers also design their own chips.',
  findings: [{ tempId: 'a1', kind: 'coverage', fact: 'Several large buyers design their own chips.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null }],
  against: { text: 'Several large buyers design their own chips.', refs: ['a1'] },
  wrongIfOptions: [{ text: 'a big buyer moves its work to its own chips', refs: ['a1'] }],
  pick: { value: 'a big buyer moves its work to its own chips', reason: 'It is the point against, made checkable.' },
});
const NO_AGAINST = () => turnOk({ reply: 'Nothing cuts against it in these sources.', findings: [], against: { text: 'Buyers might build chips.', refs: [] }, wrongIfOptions: [], pick: null });

async function openOwn(observation = 'I think Corning glass matters for AI data centers', requestId = 'req-own-1') {
  const r = await post({ action: 'open', requestId, entry: { kind: 'observation', observation } });
  expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
  return r.body;
}
async function openStory(requestId = 'req-story-1', recordKind = 'fantasyTimesStories', recordId = 'story-1') {
  const r = await post({ action: 'open', requestId, entry: { kind: 'item', itemRef: { recordKind, recordId }, question: 'Which companies earn from accelerator orders?' } });
  expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
  return r.body;
}
async function build(sessionId, n, goal, answer, extra = {}) {
  if (goal !== 'pick') state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
  if (answer) state.turnQueue.push(answer);
  return post({ action: 'step', sessionId, stepId: uuid(n), intent: 'build', goal, ...extra });
}
async function card(sessionId, n, op, part, value, rev) {
  return post({ action: 'card', sessionId, opId: opId(n), rev, op, part, ...(value === undefined ? {} : { value }) });
}
const goalsOf = (thesis) => thesis.choices.research.map((g) => g.goal);
const qOf = (thesis, id) => thesis.questions.find((x) => x.id === id);

/**
 * Own words to a confirmed why with no point against: map, segment, names, names set, why, confirm. `kept`: the why is set
 * by the player keeping its reasons (`set`, by player_chose) instead of the confirm (partner_suggested_confirmed).
 */
async function toConfirmedWhy({ kept = false } = {}) {
  const o = await openOwn();
  const id = o.session.sessionId;
  let rev = o.thesis.rev;
  const step = async (n, goal, answer) => { const r = await build(id, n, goal, answer); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); rev = r.body.thesis.rev; return r; };
  const tap = async (n, op, part, value) => { const r = await card(id, n, op, part, value, rev); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); rev = r.body.thesis.rev; return r; };
  await step(1, 'map_segments', MAP());
  await tap(1, 'set', 'segment', 'GPUs and accelerators');
  await step(2, 'find_names', NAMES());
  await tap(2, 'set', 'names', ['NVDA']);
  await step(3, 'build_why', WHY());
  const confirmed = kept ? await tap(3, 'set', 'why', { keep: [0] }) : await tap(3, 'confirm', 'why');
  return { id, rev: () => rev, setRev: (r) => { rev = r; }, confirmed };
}

beforeEach(() => {
  env = seed();
  Object.assign(state, { mode: 'on', builder: 'on', questions: 'on', user: { uid: UID }, db: env.db, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [] });
});

// ── K-3: read per request ─────────────────────────────────────────────────────────

describe('K-3: the switch is read per request, never at module scope', () => {
  it('the same session reads off, then on, then off as the switch moves between requests', async () => {
    state.questions = 'off';
    const o = await openOwn();
    expect(o.thesis.questions).toBeUndefined();
    state.questions = 'on';
    const on = await get({ sessionId: o.session.sessionId });
    expect(on.body.thesis.questions.map((x) => x.id)).toEqual([...THESIS_QUESTIONS]);
    state.questions = 'off';
    const off = await get({ sessionId: o.session.sessionId });
    expect(off.body.thesis.questions).toBeUndefined();
    expect(off.body.thesis).toEqual(o.thesis);
  });
});

// ── N-4: on every builder answer ───────────────────────────────────────────────────

describe('N-4: while on, every builder answer carries the view', () => {
  it('open, step, card, a failed step, a replay, the read, close — each with the five, answered, nextQuestion and the choices\' questions', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    const answers = [o];
    const map = await build(id, 1, 'map_segments', MAP());
    answers.push(map.body);
    answers.push((await card(id, 1, 'set', 'segment', 'GPUs and accelerators', map.body.thesis.rev)).body);
    // beta task 1.1 (A1; founder ruling on N-4): a stray word alone no longer fails a step (its finding is dropped); a
    // forbidden word still does, so the failed step is planted with one, as Q-1 ruled for the two route goldens
    const failed = await build(id, 2, 'find_names', out({ reply: 'One.', findings: [{ tempId: 'x', kind: 'relationship', fact: 'QZXW sells them, guaranteed.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }] }));
    expect(failed.body.error).toBe('step_failed');
    answers.push(failed.body);
    answers.push((await post({ action: 'step', sessionId: id, stepId: uuid(1), intent: 'build', goal: 'map_segments' })).body);
    answers.push((await get({ sessionId: id })).body);
    answers.push((await post({ action: 'close', sessionId: id, reason: 'concluded' })).body);
    for (const a of answers) {
      expect(a.thesis.questions.map((x) => x.id), JSON.stringify(a).slice(0, 80)).toEqual([...THESIS_QUESTIONS]);
      expect(typeof a.thesis.answered).toBe('number');
      expect(a.thesis).toHaveProperty('nextQuestion');
      for (const g of a.thesis.choices.research) expect(g).toHaveProperty('question');
    }
  });
});

// ── N-6: the claim check on own words ───────────────────────────────────────────────

describe('N-6: own words get a claim check — offered first until one completes, gating nothing', () => {
  it('offered beside today\'s goals; a map runs first; the check, once run, answers `real` and is offered no more', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    expect(goalsOf(o.thesis)).toEqual(['verify_source', 'map_segments', 'direction']);
    expect(o.thesis.nextQuestion).toBe('real');
    const map = await build(id, 1, 'map_segments', MAP());
    expect(map.statusCode).toBe(200);
    expect(goalsOf(map.body.thesis)[0]).toBe('verify_source');
    const check = await build(id, 2, 'verify_source', CHECK());
    expect(check.statusCode, JSON.stringify(check.body)).toBe(200);
    expect(qOf(check.body.thesis, 'real')).toMatchObject({ state: 'answered', missing: [], check: { lead: expect.stringMatching(/^f_/) } });
    expect(goalsOf(check.body.thesis)).not.toContain('verify_source');
    expect(check.body.thesis.nextQuestion).not.toBe('real');
    // the claim check's own words reached the model (K-6), the search on the player's words
    expect(state.turns.at(-1).user).toContain('This step: check what the player wrote against an original source');
    expect(state.retrievals.at(-1).focus).toBe('primary source of: I think Corning glass matters for AI data centers');
  });
  it('a check that found no Source-backed fact leaves `real` partly, missing no_source_found, and it is not the next question', async () => {
    const o = await openOwn();
    const check = await build(o.session.sessionId, 1, 'verify_source', CHECK([]));
    expect(qOf(check.body.thesis, 'real')).toMatchObject({ state: 'partly', missing: [{ code: 'no_source_found' }] });
    expect(check.body.thesis.nextQuestion).not.toBe('real');
    // C7 R-5: on own words the claim check stays on offer while `real` is not answered — and a second check can answer it
    expect(goalsOf(check.body.thesis)[0]).toBe('verify_source');
    const again = await build(o.session.sessionId, 2, 'verify_source', CHECK());
    expect(again.statusCode, JSON.stringify(again.body)).toBe(200);
    expect(qOf(again.body.thesis, 'real').state).toBe('answered');
    expect(goalsOf(again.body.thesis)).not.toContain('verify_source');
  });
  it('off: verify_source is not offered on own words, and asking for it is refused as before', async () => {
    state.questions = 'off';
    const o = await openOwn();
    expect(goalsOf(o.thesis)).toEqual(['map_segments', 'direction']);
    const r = await build(o.session.sessionId, 1, 'verify_source', null);
    expect(r.body).toMatchObject({ error: 'invalid_intent', reason: 'goal_not_offered' });
  });
  it('a story still checks first, only (its gate unchanged); find_against joins under its condition once checked', async () => {
    const o = await openStory();
    expect(goalsOf(o.thesis)).toEqual(['verify_source', 'direction']);
    expect((await build(o.session.sessionId, 1, 'map_segments', null)).body).toMatchObject({ error: 'invalid_intent', reason: 'goal_not_offered' });
  });
});

// ── N-7 to N-9: find_against ─────────────────────────────────────────────────────────

describe('N-7 to N-9: the point against has a step of its own', () => {
  it('offered once the why is confirmed with no point against; a sourced one lands and nothing else on the why moves; the save carries it', async () => {
    const run = await toConfirmedWhy({ kept: true });
    const before = run.confirmed.body.thesis;
    expect(before.parts.why).toMatchObject({ state: 'set', by: 'player_chose', against: null });
    expect(goalsOf(before)).toContain('find_against');
    expect(before.choices.research.find((g) => g.goal === 'find_against').question).toBe('breaks');
    const a = await build(run.id, 4, 'find_against', AGAINST());
    expect(a.statusCode, JSON.stringify(a.body)).toBe(200);
    const why = a.body.thesis.parts.why;
    expect(why.against).toEqual({ text: 'Several large buyers design their own chips.', findingIds: [expect.stringMatching(/^f_/)] });
    for (const k of ['state', 'by', 'shared', 'reasons']) expect(why[k], k).toEqual(before.parts.why[k]);
    expect(goalsOf(a.body.thesis)).not.toContain('find_against');
    expect(qOf(a.body.thesis, 'breaks')).toMatchObject({ state: 'partly', missing: [{ code: 'wrong_if' }] });
    expect(a.body.thesis.parts.wrongIf.options.map((x) => x.text)).toEqual(['a big buyer moves its work to its own chips']);
    expect(state.turns.at(-1).schema).toBe((await import('../_utils/sharedResearch/thesisSchema.js')).BUILD_SCHEMAS.find_against);
    expect(state.retrievals.at(-1).focus).toContain('risks, rivals and doubts about it sells the accelerators AI data centers are buying');
    // the save carries its findings (§B4.5's carried set; the saved card's why)
    run.setRev(a.body.thesis.rev);
    let r = await card(run.id, 10, 'set', 'wrongIf', { option: 0 }, run.rev());
    r = await card(run.id, 11, 'set', 'timeFrame', 'positional', r.body.thesis.rev);
    const save = await post({ action: 'adopt', sessionId: run.id, rev: r.body.thesis.rev });
    expect(save.statusCode, JSON.stringify(save.body)).toBe(200);
    const list = env.doc(`watchlists/${save.body.watchlistId}`);
    expect(list.thesisCard.why.against).toEqual(why.against);
    expect(list.thesisCard.findingIds).toEqual(expect.arrayContaining(why.against.findingIds));
    expect(list.thesisCard.schemaVersion).toBe(1);
  });
  it('C7 R-2 at the route: once its finding is corrected the point against is absent — the why holds, the save goes through and the saved card carries none', async () => {
    const run = await toConfirmedWhy({ kept: true });
    const a = await build(run.id, 4, 'find_against', AGAINST());
    const againstId = a.body.thesis.parts.why.against.findingIds[0];
    // a strengthen step corrects the finding the point against rests on (a retrieved fact supersedes it)
    const s = await build(run.id, 5, 'strengthen', out({
      reply: 'A newer source states it differently.',
      findings: [{ tempId: 'c1', kind: 'coverage', fact: 'Several large buyers now design most of their own chips.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: againstId }],
    }), { part: 'why' });
    expect(s.statusCode, JSON.stringify(s.body)).toBe(200);
    expect(s.body.thesis.parts.why).toMatchObject({ state: 'set', against: null });
    expect(qOf(s.body.thesis, 'breaks').missing).toContainEqual({ code: 'point_against' });
    expect(goalsOf(s.body.thesis)).toContain('find_against');
    // the options rest on the corrected finding, so the player writes the wrong-if
    let r = await card(run.id, 10, 'set', 'wrongIf', { text: 'big buyers cut accelerator spending for two quarters' }, s.body.thesis.rev);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    r = await card(run.id, 11, 'set', 'timeFrame', 'positional', r.body.thesis.rev);
    expect(r.body.thesis).toMatchObject({ ready: true, blockers: [] });
    const save = await post({ action: 'adopt', sessionId: run.id, rev: r.body.thesis.rev });
    expect(save.statusCode, JSON.stringify(save.body)).toBe(200);
    const list = env.doc(`watchlists/${save.body.watchlistId}`);
    expect(list.thesisCard.why.against).toBeNull();
    expect(list.thesisCard.findingIds).not.toContain(againstId);
    expect(list.thesisCard.schemaVersion).toBe(1);
    // the stored card keeps the partner's point against as it was written; only what reads it judges it absent
    expect(sessionDoc(run.id).thesis.why.against.findingIds).toEqual([againstId]);
  });
  it('C7 R-2: the model is never shown a point against that no longer stands', async () => {
    const run = await toConfirmedWhy({ kept: true });
    const a = await build(run.id, 4, 'find_against', AGAINST());
    const againstId = a.body.thesis.parts.why.against.findingIds[0];
    expect(state.turns.at(-1).user).toContain('point against: none found yet');
    await build(run.id, 5, 'strengthen', out({ reply: 'Shown.', findings: [] }), { part: 'why' });
    expect(state.turns.at(-1).user).toContain('point against: Several large buyers design their own chips.');
    await build(run.id, 6, 'strengthen', out({
      reply: 'A newer source states it differently.',
      findings: [{ tempId: 'c1', kind: 'coverage', fact: 'Several large buyers now design most of their own chips.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: againstId }],
    }), { part: 'why' });
    await build(run.id, 7, 'find_against', NO_AGAINST());
    expect(state.turns.at(-1).user).toContain('point against: none found yet');
  });
  it('C7 R-6 at the route: a changed why keeps the partner\'s point against, and the confirm of a new proposal puts it back', async () => {
    const run = await toConfirmedWhy({ kept: true });
    const a = await build(run.id, 4, 'find_against', AGAINST());
    const kept = a.body.thesis.parts.why.against;
    const cleared = await card(run.id, 20, 'clear', 'why', undefined, a.body.thesis.rev);
    expect(cleared.statusCode, JSON.stringify(cleared.body)).toBe(200);
    expect(cleared.body.thesis.parts.why).toMatchObject({ state: 'unset', against: kept });
    const why = await build(run.id, 5, 'build_why', WHY());
    expect(why.statusCode, JSON.stringify(why.body)).toBe(200);
    const confirmed = await card(run.id, 21, 'confirm', 'why', undefined, why.body.thesis.rev);
    expect(confirmed.statusCode, JSON.stringify(confirmed.body)).toBe(200);
    expect(confirmed.body.thesis.parts.why).toMatchObject({ state: 'set', against: kept });
    // a names change drops it with the why
    const renamed = await card(run.id, 22, 'clear', 'names', undefined, confirmed.body.thesis.rev);
    expect(renamed.body.thesis.parts.why.against).toBeNull();
  });
  it('an unsourced one is dropped: the reply is the plain line, the card keeps no point against, and the step stays on offer', async () => {
    const run = await toConfirmedWhy();
    const a = await build(run.id, 4, 'find_against', NO_AGAINST());
    expect(a.statusCode).toBe(200);
    expect(a.body.thesis.parts.why.against).toBeNull();
    expect(goalsOf(a.body.thesis)).toContain('find_against');
    const ex = sessionDoc(run.id).exchanges.at(-1);
    expect(ex.text).toBe(NO_AGAINST_LINE);
    expect(state.logs.at(-1).validationNotes).toEqual(expect.arrayContaining(['dropped:against:no_finding', 'reply_replaced:no_against']));
  });
  it('off: a find_against step is refused exactly as an unknown goal, and nothing is written or counted', async () => {
    const run = await toConfirmedWhy();
    state.questions = 'off';
    const writes = env.writes.length;
    const r = await build(run.id, 4, 'find_against', null);
    expect(r.statusCode).toBe(400);
    expect(r.body.error).toBe('invalid_request');
    expect(env.writes.length).toBe(writes);
    state.retrievalQueue.length = 0;
  });
  it('N-10 at the route: a revised why confirmed with no point against keeps the card\'s', async () => {
    const run = await toConfirmedWhy();
    const a = await build(run.id, 4, 'find_against', AGAINST());
    const kept = a.body.thesis.parts.why.against;
    const s = await build(run.id, 5, 'strengthen', out({
      reply: 'The revenue line still holds.',
      findings: [{ tempId: 's1', kind: 'earnings_fact', fact: 'Nvidia reported data-center revenue as its largest segment.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: null, supersedes: null }],
      why: { shared: 'it sells the chips data centers buy', reasons: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', text: 'Its largest segment is data centers.', refs: ['s1'] }], against: { text: '', refs: [] } },
    }), { part: 'why' });
    expect(s.statusCode, JSON.stringify(s.body)).toBe(200);
    expect(s.body.thesis.parts.why.proposal).toMatchObject({ against: null });
    const c = await card(run.id, 20, 'confirm', 'why', undefined, s.body.thesis.rev);
    expect(c.statusCode, JSON.stringify(c.body)).toBe(200);
    expect(c.body.thesis.parts.why).toMatchObject({ shared: 'it sells the chips data centers buy', against: kept });
  });
});

// ── N-13: the step report ─────────────────────────────────────────────────────────────

describe('N-13: every completed builder step stores its report, shown on the session', () => {
  it('a map\'s report: its question, what it added, what landed — on the stored exchange and in the session view', async () => {
    const o = await openOwn();
    const map = await build(o.session.sessionId, 1, 'map_segments', MAP());
    const stored = sessionDoc(o.session.sessionId).exchanges.at(-1);
    expect(stored.report).toEqual({ question: 'who', added: { findings: 0, sourceBacked: 0, leadFindingId: null }, landed: [{ code: 'segment_map' }, { code: 'pick', part: 'segment' }] });
    expect(map.body.session.exchanges.at(-1).report).toEqual(stored.report);
    expect(Object.keys(stored)).not.toContain('reportOf');
  });
  it('the report of each goal along a run, and find_against\'s', async () => {
    const run = await toConfirmedWhy();
    await build(run.id, 4, 'find_against', AGAINST());
    const reports = sessionDoc(run.id).exchanges.filter((e) => e.who === 'partner' && e.kind === 'step').map((e) => [e.goal, e.report]);
    expect(reports.map(([g, r]) => [g, r.question, r.landed.map((l) => l.code)])).toEqual([
      ['map_segments', 'who', ['segment_map', 'pick']],
      ['find_names', 'who', ['pick']],
      ['build_why', 'why', ['why_proposal', 'wrong_if_options', 'time_frame_suggestion', 'pick']],
      ['find_against', 'breaks', ['point_against', 'wrong_if_options', 'pick']],
    ]);
    const names = reports[1][1];
    expect(names.added).toMatchObject({ findings: 1, sourceBacked: 1, leadFindingId: expect.stringMatching(/^f_/) });
    expect(reports[2][1].landed[0]).toEqual({ code: 'why_proposal' });
  });
  it('a step that lands nothing, and a direction step (the shape\'s question only when something landed)', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    await build(id, 1, 'direction', out({ reply: 'Nothing to propose yet.' }), { direction: 'look at the glass makers' });
    expect(sessionDoc(id).exchanges.at(-1).report).toEqual({ question: null, added: { findings: 0, sourceBacked: 0, leadFindingId: null }, landed: [] });
    await build(id, 2, 'direction', MAP(), { direction: 'map the glass makers' });
    // N-6 (review F3): never asked as own words' unchecked claim check — as the map, the first other goal on offer
    expect(state.turns.at(-1).schema).toBe((await import('../_utils/sharedResearch/thesisSchema.js')).BUILD_SCHEMAS.map_segments);
    expect(sessionDoc(id).exchanges.at(-1).report).toMatchObject({ question: 'who', landed: [{ code: 'segment_map' }, { code: 'pick', part: 'segment' }] });
    // and the claim check is still on offer: a direction step is never counted as one
    expect((await get({ sessionId: id })).body.thesis.choices.research[0].goal).toBe('verify_source');
  });
  it('a failed step stores none; with the switch off a completed step stores none', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    const failed = await build(id, 1, 'map_segments', { ok: false, reason: 'model_error_500', usage: null, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 5, costUsd: null, stopReason: null });
    expect(failed.body.error).toBe('step_failed');
    expect(sessionDoc(id).exchanges.some((e) => e.report)).toBe(false);
    state.questions = 'off';
    await build(id, 2, 'map_segments', MAP());
    expect(sessionDoc(id).exchanges.at(-1).report).toBeUndefined();
    expect(sessionDoc(id).exchanges.at(-1).goal).toBe('map_segments');
  });
  it('a stored report is still shown with the switch off (N-2)', async () => {
    const o = await openOwn();
    await build(o.session.sessionId, 1, 'map_segments', MAP());
    state.questions = 'off';
    const r = await get({ sessionId: o.session.sessionId });
    expect(r.body.session.exchanges.at(-1).report.question).toBe('who');
    expect(r.body.thesis.questions).toBeUndefined();
  });
});

// ── N-11, N-12: the investigation's question ───────────────────────────────────────

describe('N-11, N-12: the investigation\'s question', () => {
  const quota = () => env.doc(`sharedResearchQuota/${UID}`);
  const globalQuota = () => env.doc('sharedResearchQuota/_global');
  it('propose: one frame-kind call on the player\'s words, kept, stored as the partner\'s; counted as one framing; logged', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    state.turnQueue.push(asked('Which companies earn from the glass inside AI data centers?'));
    const r = await post({ action: 'question', sessionId: id, mode: 'propose' });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.question).toEqual({ text: 'Which companies earn from the glass inside AI data centers?', by: 'partner_proposed', at: expect.any(String) });
    expect(r.body.session.question).toEqual(r.body.question);
    const call = state.turns.at(-1);
    expect(call.kind).toBe('frame');
    expect(call.system).toBe(buildQuestionSystemPrompt({ partnerName: 'Atlas' }));
    expect(call.user).toBe(renderFrameUser({ observation: 'I think Corning glass matters for AI data centers' }));
    expect(call.schema).toBe(QUESTION_SCHEMA);
    expect(call.deadlineAt - Date.now()).toBeLessThanOrEqual(8000);
    expect(quota().framingsRun).toBe(1);
    expect(globalQuota().framings).toBe(1);
    expect(state.logs.at(-1)).toMatchObject({ intent: 'question', outcome: 'completion', failureReason: null, sessionId: id });
    expect(r.body.quota.framingsToday).toBe(1);
    // the research record's question never changes
    expect(env.doc(`researchWork/${o.session.researchWorkId}`).question).toBe('Build a thesis on: I think Corning glass matters for AI data centers');
    // the attempt marker stays server-only
    expect(Object.keys(r.body.session)).not.toContain('questionProposedAt');
  });
  it('a second propose calls nothing and answers what is stored — whether the first was kept, dropped or failed', async () => {
    for (const first of [asked('Which companies earn from the glass inside AI data centers?'), asked('Corning glass?'), { ok: false, reason: 'model_error_500', usage: null, model: 'claude-haiku-5-5', attempts: 1, elapsedMs: 5, costUsd: null, stopReason: null }]) {
      env = seed();
      state.db = env.db;
      state.turns = [];
      const o = await openOwn();
      state.turnQueue.push(first);
      const a = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
      const calls = state.turns.length;
      const b = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
      expect(state.turns.length).toBe(calls);
      expect(b.statusCode).toBe(200);
      expect(b.body.question).toEqual(a.body.question);
      expect(quota().framingsRun).toBe(1);
    }
  });
  it('an unreadable agent document after the attempt is counted still makes the one call, unnamed (review F4)', async () => {
    const o = await openOwn();
    const real = env.db.collection.bind(env.db);
    env.db.collection = (name) => (name === 'agents' ? { doc: () => ({ get: async () => { throw new Error('test: agents unreadable'); } }) } : real(name));
    state.turnQueue.push(asked('Which companies earn from the glass inside AI data centers?'));
    const r = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
    env.db.collection = real;
    expect(r.statusCode).toBe(200);
    expect(r.body.question.by).toBe('partner_proposed');
    expect(state.turns.at(-1).system).toBe(buildQuestionSystemPrompt({ partnerName: null }));
  });
  it('a dropped proposal stores nothing — the sheet shows the player\'s words', async () => {
    const o = await openOwn();
    state.turnQueue.push(asked('Will Corning sell 40 tons of glass to AI data centers?'));
    const r = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
    expect(r.statusCode).toBe(200);
    expect(r.body.question).toBeNull();
    expect(sessionDoc(o.session.sessionId).question).toBeUndefined();
    expect(state.logs.at(-1)).toMatchObject({ intent: 'question', outcome: 'failure', failureReason: 'invalid_unsupported_number' });
  });
  it('a failed call stores nothing, answers no question and no error, and is logged', async () => {
    const o = await openOwn();
    state.turnQueue.push({ ok: false, reason: 'aborted', usage: null, model: 'claude-haiku-5-5', attempts: 1, elapsedMs: 8000, costUsd: null, stopReason: null });
    const r = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
    expect(r.statusCode).toBe(200);
    expect(r.body).toMatchObject({ question: null });
    expect(r.body.error).toBeUndefined();
    expect(state.logs.at(-1)).toMatchObject({ intent: 'question', outcome: 'failure', failureReason: 'aborted' });
  });
  it.each([
    ['the player\'s day', () => ({ [`sharedResearchQuota/${UID}`]: { etDate: today(), investigationsOpened: 0, framingsRun: FRAMINGS_PER_DAY, stepCalls: 0 } })],
    ['the app\'s ceiling', () => ({ 'sharedResearchQuota/_global': { etDate: today(), steps: 0, framings: GLOBAL_FRAMINGS_PER_DAY_DEFAULT, stepCalls: 0 } })],
  ])('at %s: no proposal, no error, nothing counted or marked, no call', async (_, extra) => {
    env = seed();
    state.db = env.db;
    const o = await openOwn();
    for (const [k, v] of Object.entries(extra())) env.store.set(k, structuredClone(v));
    const before = JSON.stringify([env.doc(`sharedResearchQuota/${UID}`), env.doc('sharedResearchQuota/_global')]);
    const r = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
    expect(r.statusCode).toBe(200);
    expect(r.body.question).toBeNull();
    expect(r.body.error).toBeUndefined();
    expect(state.turns.filter((t) => t.kind === 'frame')).toEqual([]);
    expect(JSON.stringify([env.doc(`sharedResearchQuota/${UID}`), env.doc('sharedResearchQuota/_global')])).toBe(before);
    expect(sessionDoc(o.session.sessionId).questionProposedAt).toBeUndefined();
  });
  it('set: the player\'s edit, free and repeatable, 1 to 140 characters; a proposal never replaces it', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    const a = await post({ action: 'question', sessionId: id, mode: 'set', text: '  Which glass makers earn from AI?  ' });
    expect(a.statusCode).toBe(200);
    expect(a.body.question).toEqual({ text: 'Which glass makers earn from AI?', by: 'player_wrote', at: expect.any(String) });
    const b = await post({ action: 'question', sessionId: id, mode: 'set', text: 'x'.repeat(140) });
    expect(b.body.question.text).toBe('x'.repeat(140));
    for (const bad of ['x'.repeat(141), '', '   ', 7, undefined]) {
      const r = await post({ action: 'question', sessionId: id, mode: 'set', text: bad });
      expect(r.statusCode).toBe(400);
      expect(r.body.error).toBe('invalid_working_question');
    }
    const p = await post({ action: 'question', sessionId: id, mode: 'propose' });
    expect(p.body.question.by).toBe('player_wrote');
    expect(state.turns.filter((t) => t.kind === 'frame')).toEqual([]);
    expect(env.doc(`sharedResearchQuota/${UID}`).framingsRun ?? 0).toBe(0);
    expect(state.turns.length).toBe(0);
  });
  it('a proposal never replaces the player\'s edit made while its call ran', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    state.turnQueue.push(async () => {
      const edit = await post({ action: 'question', sessionId: id, mode: 'set', text: 'Which glass makers earn from AI?' });
      expect(edit.statusCode).toBe(200);
      return asked('Which companies earn from the glass inside AI data centers?');
    });
    const r = await post({ action: 'question', sessionId: id, mode: 'propose' });
    expect(r.statusCode).toBe(200);
    expect(r.body.question).toMatchObject({ text: 'Which glass makers earn from AI?', by: 'player_wrote' });
    expect(sessionDoc(id).question).toMatchObject({ text: 'Which glass makers earn from AI?', by: 'player_wrote' });
  });
  it('the builder\'s prompt gets the working-question line only once the session has one', async () => {
    const o = await openOwn();
    const id = o.session.sessionId;
    await build(id, 1, 'map_segments', MAP());
    expect(state.turns.at(-1).user).not.toContain('Working question');
    await post({ action: 'question', sessionId: id, mode: 'set', text: 'Which glass makers earn from AI?' });
    await build(id, 2, 'map_segments', MAP());
    expect(state.turns.at(-1).user.split('\n')[1]).toBe("Working question (in the player's wording; a question to answer, not a fact): Which glass makers earn from AI?");
  });
  it.each([
    ['a story builder', async () => (await openStory()).session.sessionId, 400, { error: 'invalid_intent', reason: 'entry' }],
    ['a ledger', async () => { state.builder = 'off'; const r = await openStory('req-ledger-1'); state.builder = 'on'; return r.session.sessionId; }, 400, { error: 'invalid_intent', reason: 'shape' }],
    ['a closed investigation', async () => { const o = await openOwn(); await post({ action: 'close', sessionId: o.session.sessionId, reason: 'abandoned' }); return o.session.sessionId; }, 409, { error: 'session_not_open' }],
    ['another player\'s', async () => { const o = await openOwn(); state.user = { uid: 'u2' }; return o.session.sessionId; }, 404, { error: 'session_not_found' }],
  ])('refused on %s — both modes, nothing written', async (_, sessionOf, status, body) => {
    const id = await sessionOf();
    const writes = env.writes.length;
    for (const mode of ['propose', 'set']) {
      const r = await post({ action: 'question', sessionId: id, mode, text: 'Which glass makers earn from AI?' });
      expect(r.statusCode, mode).toBe(status);
      expect(r.body).toMatchObject(body);
    }
    expect(env.writes.length).toBe(writes);
    expect(state.turns.filter((t) => t.kind === 'frame')).toEqual([]);
  });
  it('a bad request: an unknown mode or session id', async () => {
    const o = await openOwn();
    expect((await post({ action: 'question', sessionId: o.session.sessionId, mode: 'guess' })).body.error).toBe('invalid_request');
    expect((await post({ action: 'question', sessionId: '../nope', mode: 'set', text: 'Who?' })).body.error).toBe('invalid_request');
  });
  it('off: the action answers exactly as an unknown action does, and nothing is read or written', async () => {
    const o = await openOwn();
    state.questions = 'off';
    const writes = env.writes.length;
    const q = await post({ action: 'question', sessionId: o.session.sessionId, mode: 'propose' });
    const unknown = await post({ action: 'no_such_action', sessionId: o.session.sessionId, mode: 'propose' });
    expect([q.statusCode, q.body]).toEqual([unknown.statusCode, unknown.body]);
    expect(q.body.error).toBe('invalid_request');
    expect(env.writes.length).toBe(writes);
  });
  it('a stored question is shown with the switch off (N-2)', async () => {
    const o = await openOwn();
    await post({ action: 'question', sessionId: o.session.sessionId, mode: 'set', text: 'Which glass makers earn from AI?' });
    state.questions = 'off';
    expect((await get({ sessionId: o.session.sessionId })).body.session.question).toMatchObject({ text: 'Which glass makers earn from AI?', by: 'player_wrote' });
  });
});

// ── C3: Explore's read ──────────────────────────────────────────────────────────────

describe('C3, K-11: Explore\'s read', () => {
  it('off: parts 6 and filled the part count; on: parts 5 and filled the answered count — for an open builder', async () => {
    state.questions = 'off';
    const o = await openStory('req-ex-1', 'exploreStories', 'ex-1');
    await build(o.session.sessionId, 1, 'verify_source', CHECK());
    const off = await get({ list: 'explore' });
    expect(off.body.items[0].open).toMatchObject({ parts: 6, filled: 0 });
    state.questions = 'on';
    const on = await get({ list: 'explore' });
    const view = (await get({ sessionId: o.session.sessionId })).body.thesis;
    expect(on.body.items[0].open).toMatchObject({ parts: 5, filled: view.answered });
    expect(view.answered).toBe(1); // the check answered `real`
    expect(on.body.items[0].open.filled).not.toBe(off.body.items[0].open.filled);
  });
});
