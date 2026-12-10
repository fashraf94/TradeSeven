// api/forge/shared-research.questionsOff.golden.test.js
//
// Shared Research B7a (Amendment C, the five questions), N-2 — "With the switch off, nothing changes": with
// SHARED_RESEARCH_QUESTIONS_MODE 'off', every answer, offer, prompt and stored document of a session the switch never
// touched is byte-identical to main's.
//
// THE GOLDEN WAS WRITTEN BY THIS FILE ON MAIN (424733fb), before any B7a code existed:
//   GENERATE_QUESTIONS_OFF_GOLDEN=1 npx vitest run api/forge/shared-research.questionsOff.golden.test.js
// Eight investigations run through the real route with the ids and the clock pinned, the model and the search as fixed
// seams. The ledgers first (a story — next, examine, direction, a replay, a failed refresh, a card op refused, the
// preview and the save; a framed observation and its close; a SignalDrop), then the thesis builders: own words through
// every builder request — a goal not on offer, a map, a direction step, its replay, a pick, a segment, a free op refused,
// a failed step, names, the read, a why and its confirm, a strengthen step, a wrong-if and a time frame, a stale save,
// the save, the read after and a close after the save — with the two requests B7a adds sent too (`question`, and a
// `find_against` step), which main answers as an unknown action and an unknown goal; own words closed after one map; a
// story checked, its theme confirmed and closed; a SignalDrop checked; an Explore story opened as a builder; then the
// open list and Explore's read. Everything they answer, every model call's system and user text and schema, every
// search's arguments, every shadow-log record, every write and every stored document at the end are compared, key by
// key, with the golden.
//
// The runs that compare:
//   - the switch 'off';
//   - a flags mock without the switch at all (how every route test written before B7a mocks the module);
//   - the switch 'on' (N-3): the three ledger investigations — run first, so their ids do not move — answer, prompt and
//     store exactly as the golden's.
// This file names nothing B7a adds except the mock's getter, which main never reads.

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', universe: 'off', questions: 'off', questionsAbsent: false, user: { uid: 'u1' }, db: null, ids: 0,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [], env: null,
}));
vi.mock('node:crypto', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, randomUUID: () => `00000000-0000-4000-8000-${String(++state.ids).padStart(12, '0')}` };
});
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_BUILDER_MODE() { return state.builder; },
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  get SHARED_RESEARCH_UNIVERSE_MODE() { return state.universe; },
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_QUESTIONS_MODE() {
    if (state.questionsAbsent) throw new Error('[vitest] No "SHARED_RESEARCH_QUESTIONS_MODE" export is defined on the "../../src/config/sharedResearchFlags.js" mock');
    return state.questions;
  },
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => true }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(structuredClone(r)); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push({ kind: args.kind, system: args.system, user: args.user, schema: JSON.stringify(args.schema) });
      const next = state.turnQueue.shift();
      if (!next) return { ok: false, reason: 'model_error_network', usage: null, model: 'test', attempts: 1, elapsedMs: 1, costUsd: null, stopReason: null };
      return structuredClone(next);
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => {
      state.retrievals.push(structuredClone(args));
      const next = state.retrievalQueue.shift();
      return structuredClone(next ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() });
    },
  };
});

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');

const GOLDEN = new URL('./__fixtures__/questionsOff.main.json', import.meta.url);
const NOW = '2026-11-29T15:00:00.000Z';
const UID = 'u1';
const COMPUTED = '2026-11-28T11:00:51.000Z';

const seed = () => makeSrFirestore({
  'agents/agent-1': { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } },
  'fantasyTimesStories/story-1': { headline: 'Data centers push accelerator orders higher', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-12T13:00:00.000Z', primaryTicker: 'NVDA', tickers: ['NVDA', 'AMD', 'QZXW'], status: 'published', type: 'sector' },
  'exploreStories/ex-1': { status: 'published', title: 'Who sells the glass inside AI data centers', version: 3, reporter: { name: 'Ana', beat: 'Thematic & Industry Research' }, publishedAt: '2026-11-25T13:00:00.000Z', tickers: ['NVDA'] },
  'peerRankings/NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', sectorId: 'XLK', sectorName: 'Technology', compositeScore: 81.2, compositeRank: 2, totalPeers: 21, tier: 'Strong', metrics: { grossMargin: 0.75 }, computedAt: new Date(COMPUTED) },
  'peerRankings/AMD': { ticker: 'AMD', name: 'Advanced Micro Devices, Inc.', sectorId: 'XLK', sectorName: 'Technology', compositeRank: null, totalPeers: 21, computedAt: new Date(COMPUTED) },
  'estimatesCache/latest': { computedAt: '2026-11-28T06:00:00.000Z', stocks: { NVDA: { forwardEstimates: { currentYear: { growth: '0.52' }, nextYear: { growth: '0.31', numAnalysts: '40' } } } } },
  'ingestedClaims/c1': { ticker: 'NVDA', sourceDate: '2026-11-20' },
  [`users/${UID}/signalDrops/drop-1`]: { dropId: 'drop-1', userId: UID, input: { type: 'text', text: 'NVDA keeps selling out of accelerators', note: null }, parse: { topic: 'accelerator supply', dataPoints: ['NVDA backlog up', 'lead times past a year'] }, validation: { validated: [{ symbol: 'NVDA', sectorId: 'XLK' }], unsupported: [] }, shouldBailout: false, droppedAt: '2026-11-29T12:00:00.000Z' },
  [`users/${UID}/signalDrops/drop-2`]: { dropId: 'drop-2', userId: UID, input: { type: 'text', text: 'AMD is winning data-center orders', note: null }, parse: { topic: 'accelerator orders', dataPoints: ['AMD orders up'] }, validation: { validated: [{ symbol: 'AMD', sectorId: 'XLK' }], unsupported: [] }, shouldBailout: false, droppedAt: '2026-11-29T12:30:00.000Z' },
});

const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const call = async (req) => { resetUidRateLimits(); const r = res(); await handler({ headers: {}, query: {}, ...req }, r); return { status: r.statusCode, body: r.body }; };
const post = (body) => call({ method: 'POST', body });
const get = (query) => call({ method: 'GET', query });
/** Called just before an investigation opens (or frames): the player's day is cleared, so all eight fit the day's three. */
const opening = () => { state.env.store.delete(`sharedResearchQuota/${UID}`); };

const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 600 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.022, stopReason: 'end_turn' });
const ITEMS = [
  { index: 0, url: 'https://news.example.com/nvda-ai', title: 'Nvidia accelerators lead AI data centers', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z', highlights: ['Nvidia sells the accelerators most AI data centers buy.'] },
  { index: 1, url: 'https://news.example.com/nvda-rev', title: 'Nvidia data-center revenue', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z', highlights: ['Data-center sales were most of its revenue.'] },
  { index: 2, url: 'https://news.example.com/buyers', title: 'Large buyers design their own chips; GLW and TSM named', host: 'news.example.com', publishedDate: '2026-11-08T00:00:00.000Z', highlights: ['Several large buyers design their own chips.', 'Corning (GLW) supplies glass; TSM makes the chips.'] },
];
const search = () => ({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: null, segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
const out = (over) => turnOk({ ...EMPTY, ...over });
const MAP = () => out({
  reply: 'Here is how the theme splits. The map is reasoning, not a ranking.',
  segments: [{ label: 'GPUs and accelerators', line: 'The chips that train and run models', refs: [] }, { label: 'Data-center power', line: 'Electricity and cooling for the buildings', refs: [] }],
  pick: { value: 'GPUs and accelerators', reason: 'It is where sales tie most directly to the theme.' },
});
const DIRECTION = () => out({
  reply: 'The glass makers sit one step back from the chips.',
  findings: [{ tempId: 'd1', kind: 'coverage', fact: 'Several large buyers design their own chips.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null }],
});
const PICK_SEGMENT = () => turnOk({
  reply: 'I would stand on the chips.',
  pick: { value: 'GPUs and accelerators', reason: 'The sales tie to the theme most directly.', reasons: [{ text: 'The chips are what the buildings buy first.', refs: [] }, { text: 'Power follows the chips.', refs: [] }] },
});
const NAMES = () => out({
  reply: 'One listed company has a sourced connection to this segment.',
  findings: [
    { tempId: 'n1', kind: 'relationship', fact: 'Nvidia sells the accelerators most AI data centers buy.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null },
    { tempId: 'n2', kind: 'relationship', fact: 'Corning supplies the glass for the fiber links inside AI data centers.', symbolCandidate: null, companyName: 'Corning', support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null },
  ],
  companies: [
    { companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Supplier', relationshipRef: 'n1', openRef: null, claim: null },
    { companyName: 'Corning', symbolCandidate: null, role: 'Supplier', relationshipRef: 'n2', openRef: null, claim: null },
  ],
  pick: { value: 'NVDA', reason: 'It has the sourced connection.' },
});
const WHY = () => out({
  reply: 'One reason holds up in the sources, and one point cuts against it.',
  findings: [
    { tempId: 'w1', kind: 'earnings_fact', fact: 'Nvidia said data-center sales were most of its revenue.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: null, supersedes: null },
    { tempId: 'w2', kind: 'coverage', fact: 'Several large buyers design their own chips.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null },
  ],
  why: {
    shared: 'it sells the accelerators AI data centers are buying',
    reasons: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', text: 'Data-center sales are most of its revenue.', refs: ['w1'] }],
    against: { text: 'Several large buyers design their own chips.', refs: ['w2'] },
  },
  wrongIfOptions: [{ text: 'big buyers cut accelerator spending for two quarters', refs: [] }, { text: 'a big buyer switches to its own chips', refs: ['w2'] }],
  timeFramePick: { horizon: 'positional', reason: 'Spending plans run over several quarters.' },
  pick: { value: 'big buyers cut accelerator spending for two quarters', reason: 'It turns the point against into something to check.' },
});
const STRENGTHEN = () => out({
  reply: 'The revenue line still holds.',
  findings: [{ tempId: 's1', kind: 'earnings_fact', fact: 'Nvidia reported data-center revenue as its largest segment.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: null, supersedes: null }],
});
const VERIFY = () => out({
  reply: 'The story rests on Nvidia\'s own results.',
  findings: [{ tempId: 'v1', kind: 'release', fact: 'Nvidia reported record data-center revenue.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: '2026-11-07', supersedes: null }],
  themeSuggestion: 'AI accelerators',
});
const LEDGER_STEP = () => turnOk({
  reply: 'Nvidia and AMD both sell accelerators to data-center builders; Corning supplies glass.',
  findings: [
    { tempId: 'e', kind: 'relationship', fact: 'Nvidia sells accelerators to data-center builders.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null },
    { tempId: 'g', kind: 'relationship', fact: 'Corning supplies glass for data-center fiber.', symbolCandidate: null, companyName: 'Corning', support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null },
  ],
  summary: { text: 'Nvidia sells accelerators to data-center builders; Corning supplies glass for data-center fiber.', basedOn: ['e', 'g'] },
  lines: { support: 'e', complication: null, missing: null },
  nextAction: { label: "Size Nvidia's data-center sales", purpose: 'Significance is the weakest link.' },
  companies: [
    { companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Supplier', relationshipRef: 'e', openRef: null, claim: null },
    { companyName: 'Corning', symbolCandidate: null, role: 'Supplier', relationshipRef: 'g', openRef: null, claim: null },
  ],
});
const QUIET = () => turnOk({ reply: 'Nothing new this step.', findings: [], summary: null, lines: { support: null, complication: null, missing: null }, nextAction: { label: 'Look for a filing', purpose: 'Primary source.' }, companies: [] });
const FRAME = () => turnOk({ question: 'Which listed companies sell the glass inside AI data centers?', check: 'Find who supplies fiber glass to data-center builders.', notEstablished: 'Whether glass is a large part of any supplier\'s sales.' });

/** A builder investigation's step and card helpers: `step` queues the search (not for a pick) and the answer; `bare` sends a request with nothing queued. */
function builderOf(prefix, sessionIdOf) {
  let rev = 0;
  let n = 0;
  let m = 0;
  const track = (a) => { rev = a.body?.thesis?.rev ?? rev; return a; };
  return {
    setRev: (r) => { rev = r; },
    rev: () => rev,
    step: async (goal, answer, extra = {}) => {
      if (goal !== 'pick') state.retrievalQueue.push(search());
      state.turnQueue.push(answer);
      n += 1;
      return track(await post({ action: 'step', sessionId: sessionIdOf(), stepId: `${prefix}1111111-1111-4111-8111-${String(n).padStart(12, '0')}`, intent: 'build', goal, ...extra }));
    },
    stepIdOf: (k) => `${prefix}1111111-1111-4111-8111-${String(k).padStart(12, '0')}`,
    bare: async (body) => track(await post({ sessionId: sessionIdOf(), ...body })),
    tap: async (op, part, value) => {
      m += 1;
      return track(await post({ action: 'card', sessionId: sessionIdOf(), opId: `${prefix}2222222-2222-4222-8222-${String(m).padStart(12, '0')}`, rev, op, part, ...(value === undefined ? {} : { value }) }));
    },
  };
}

// ── the ledgers (first: their ids never move with what the builders do) ─────────────

async function storyLedger() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-sl-1', entry: { kind: 'item', itemRef: { recordKind: 'fantasyTimesStories', recordId: 'story-1' }, question: 'Which companies earn from accelerator orders, and is QZXW one of them?', direction: 'suppliers first' } });
  const id = r.open.body.session.sessionId;
  state.retrievalQueue.push(search());
  state.turnQueue.push(LEDGER_STEP());
  r.step = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000001', intent: 'next' });
  const rel = r.step.body.record.findings.find((x) => x.kind === 'relationship' && x.symbol === 'NVDA');
  state.retrievalQueue.push(search());
  state.turnQueue.push(QUIET());
  r.examine = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000002', intent: 'examine', target: { symbol: 'NVDA', relationshipFindingId: rel.findingId, openFindingId: null } });
  state.retrievalQueue.push(search());
  state.turnQueue.push(QUIET());
  r.direction = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000003', intent: 'direction', direction: 'look at GLW and the glass suppliers' });
  r.replay = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000002', intent: 'examine', target: { symbol: 'NVDA', relationshipFindingId: rel.findingId, openFindingId: null } });
  state.retrievalQueue.push(search());
  // beta task 1.1 (A1): a stray word alone no longer fails a step (its finding is dropped); a forbidden word still does,
  // so each failed step is planted with one and the golden moves only in its reason string
  state.turnQueue.push(turnOk({ ...QUIET().output, findings: [{ tempId: 'q1', kind: 'coverage', fact: 'QZXW also sells them, guaranteed.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }] }));
  r.failed = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000004', intent: 'refresh' });
  r.cardRefused = await post({ action: 'card', sessionId: id, opId: '66666666-6666-4666-8666-000000000001', rev: 0, op: 'set', part: 'timeFrame', value: 'swing' });
  r.buildRefused = await post({ action: 'step', sessionId: id, stepId: '44444444-4444-4444-8444-000000000005', intent: 'build', goal: 'map_segments' });
  r.questionRefused = await post({ action: 'question', sessionId: id, mode: 'propose' });
  r.read = await get({ sessionId: id });
  const nvda = r.read.body.adoptPreview?.companies?.find((c) => c.symbol === 'NVDA');
  r.adopt = await post({ action: 'adopt', sessionId: id, statement: nvda?.fragment ?? 'x', horizonEnum: 'positional', symbols: ['NVDA'], previewRev: r.read.body.adoptPreview?.previewRev });
  r.after = await get({ sessionId: id });
  return r;
}

async function framedLedger() {
  const r = {};
  opening();
  state.turnQueue.push(FRAME());
  r.frame = await post({ action: 'frame', requestId: 'req-fr-1', observation: 'Corning glass is in every AI data center' });
  const id = r.frame.body.sessionId;
  r.open = await post({ action: 'open', sessionId: id, question: 'Which listed companies sell the glass inside AI data centers?' });
  state.retrievalQueue.push(search());
  state.turnQueue.push(LEDGER_STEP());
  r.step = await post({ action: 'step', sessionId: id, stepId: '55555555-5555-4555-8555-000000000001', intent: 'next' });
  r.close = await post({ action: 'close', sessionId: id, reason: 'concluded' });
  r.read = await get({ sessionId: id });
  return r;
}

async function dropLedger() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-dr-1', entry: { kind: 'signaldrop', itemRef: { recordKind: 'signalDrops', recordId: 'drop-1' }, question: 'Is the accelerator backlog real?' } });
  r.read = await get({ sessionId: r.open.body.session.sessionId });
  return r;
}

// ── the thesis builders ───────────────────────────────────────────────────────────────

/** Own words through every builder request, to a saved thesis, the read after it, and a close after the save. */
async function ownWords() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-own-1', entry: { kind: 'observation', observation: 'I think Corning glass matters for AI data centers' } });
  const id = r.open.body.session.sessionId;
  const b = builderOf('a', () => id);
  b.setRev(r.open.body.thesis.rev);
  // the two requests B7a adds: main answers them as an unknown action and an unknown goal
  r.questionPropose = await b.bare({ action: 'question', mode: 'propose' });
  r.questionSet = await b.bare({ action: 'question', mode: 'set', text: 'Which glass makers earn from AI data centers?' });
  r.findAgainstEarly = await b.bare({ action: 'step', stepId: b.stepIdOf(90), intent: 'build', goal: 'find_against' });
  r.verifyNotOffered = await b.bare({ action: 'step', stepId: b.stepIdOf(91), intent: 'build', goal: 'verify_source' });
  r.whyNotOffered = await b.bare({ action: 'step', stepId: b.stepIdOf(92), intent: 'build', goal: 'build_why' });
  r.map = await b.step('map_segments', MAP());
  r.direction = await b.step('direction', DIRECTION(), { direction: 'look at the glass makers' });
  r.replay = await b.bare({ action: 'step', stepId: b.stepIdOf(2), intent: 'build', goal: 'direction', direction: 'look at the glass makers' });
  r.pick = await b.step('pick', PICK_SEGMENT(), { part: 'segment' });
  r.themeRefused = await b.tap('confirm', 'theme');
  r.segment = await b.tap('set', 'segment', 'GPUs and accelerators');
  r.namesFailed = await b.step('find_names', out({ reply: 'One company.', findings: [{ tempId: 'x1', kind: 'relationship', fact: 'QZXW sells the accelerators, guaranteed.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }] }));
  r.names = await b.step('find_names', NAMES());
  r.readAfterNames = await get({ sessionId: id });
  r.setNames = await b.tap('set', 'names', ['NVDA']);
  r.why = await b.step('build_why', WHY());
  r.readAfterWhy = await get({ sessionId: id });
  r.confirm = await b.tap('confirm', 'why');
  r.findAgainstLate = await b.bare({ action: 'step', stepId: b.stepIdOf(93), intent: 'build', goal: 'find_against' });
  r.strengthen = await b.step('strengthen', STRENGTHEN(), { part: 'why' });
  r.wrongIf = await b.tap('set', 'wrongIf', { option: 0, priceLines: [{ symbol: 'NVDA', level: 120 }] });
  r.timeFrame = await b.tap('set', 'timeFrame', 'positional');
  r.saveStale = await post({ action: 'adopt', sessionId: id, rev: b.rev() + 5 });
  r.save = await post({ action: 'adopt', sessionId: id, rev: b.rev() });
  r.after = await get({ sessionId: id });
  r.closeAfterSave = await post({ action: 'close', sessionId: id, reason: 'concluded' });
  r.questionAfterSave = await b.bare({ action: 'question', mode: 'propose' });
  return r;
}

/** Own words closed after one map: the close, the read after it. */
async function ownWordsClosed() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-own-2', entry: { kind: 'observation', observation: 'Power for data centers looks tight' } });
  const id = r.open.body.session.sessionId;
  const b = builderOf('b', () => id);
  b.setRev(r.open.body.thesis.rev);
  r.map = await b.step('map_segments', MAP());
  r.clearRefused = await b.tap('clear', 'names');
  r.close = await post({ action: 'close', sessionId: id, reason: 'concluded' });
  r.read = await get({ sessionId: id });
  return r;
}

/** A story opened as a thesis builder: the source check gates, then the theme is confirmed and it is closed. */
async function storyBuilder() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-sb-1', entry: { kind: 'item', itemRef: { recordKind: 'fantasyTimesStories', recordId: 'story-1' }, question: 'Which companies earn from accelerator orders?' } });
  const id = r.open.body.session.sessionId;
  const b = builderOf('c', () => id);
  b.setRev(r.open.body.thesis.rev);
  r.mapNotOffered = await b.bare({ action: 'step', stepId: b.stepIdOf(90), intent: 'build', goal: 'map_segments' });
  r.verify = await b.step('verify_source', VERIFY());
  r.theme = await b.tap('confirm', 'theme');
  r.map = await b.step('map_segments', MAP());
  r.read = await get({ sessionId: id });
  r.close = await post({ action: 'close', sessionId: id, reason: 'abandoned' });
  r.questionRefused = await b.bare({ action: 'question', mode: 'set', text: 'Which chip makers earn from these orders?' });
  return r;
}

/** A SignalDrop opened as a thesis builder: its source check and the read. */
async function dropBuilder() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-db-1', entry: { kind: 'signaldrop', itemRef: { recordKind: 'signalDrops', recordId: 'drop-2' }, question: 'Is AMD really winning these orders?' } });
  const id = r.open.body.session.sessionId;
  const b = builderOf('d', () => id);
  b.setRev(r.open.body.thesis.rev);
  r.verify = await b.step('verify_source', VERIFY());
  r.read = await get({ sessionId: id });
  return r;
}

/** An Explore story opened as a thesis builder, left open (Explore's read reports it). */
async function exploreBuilder() {
  const r = {};
  opening();
  r.open = await post({ action: 'open', requestId: 'req-eb-1', entry: { kind: 'item', itemRef: { recordKind: 'exploreStories', recordId: 'ex-1' }, question: 'Who sells the glass inside AI data centers?' } });
  const id = r.open.body.session.sessionId;
  const b = builderOf('e', () => id);
  b.setRev(r.open.body.thesis.rev);
  r.verify = await b.step('verify_source', VERIFY());
  r.read = await get({ sessionId: id });
  return r;
}

/** Every scenario on one fresh store, in order: the answers, the model calls, the searches, the writes and the store. */
async function runAll({ questions = 'off', questionsAbsent = false } = {}) {
  Object.assign(state, { questions, questionsAbsent, ids: 0, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [] });
  const env = seed();
  state.env = env;
  state.db = env.db;
  const answers = {};
  state.builder = 'off';
  answers.storyLedger = await storyLedger();
  answers.framedLedger = await framedLedger();
  answers.dropLedger = await dropLedger();
  const ledgerMark = { turns: state.turns.length, retrievals: state.retrievals.length, logs: state.logs.length, writes: env.writes.length };
  state.builder = 'on';
  answers.ownWords = await ownWords();
  answers.ownWordsClosed = await ownWordsClosed();
  answers.storyBuilder = await storyBuilder();
  answers.dropBuilder = await dropBuilder();
  answers.exploreBuilder = await exploreBuilder();
  answers.lists = { open: await get({ list: 'open' }), explore: await get({ list: 'explore' }) };
  const docs = Object.fromEntries([...env.store.keys()].sort().map((k) => [k, env.doc(k)]));
  return JSON.parse(JSON.stringify({ answers, turns: state.turns, retrievals: state.retrievals, logs: state.logs, writes: env.writes, docs, ledgerMark }));
}

const LEDGERS = ['storyLedger', 'framedLedger', 'dropLedger'];
/** The ledger investigations' stored documents: their sessions and their research records. */
const ledgerDocsOf = (run) => {
  const ids = LEDGERS.map((k) => run.answers[k].open.body?.session?.sessionId ?? run.answers[k].frame.body.sessionId);
  return Object.fromEntries(Object.entries(run.docs).filter(([k]) => ids.some((id) => k.endsWith(id))));
};

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); });
afterEach(() => { vi.useRealTimers(); Object.assign(state, { questions: 'off', questionsAbsent: false, builder: 'on' }); });

describe('N-2, with the switch off nothing changes: every answer, prompt and stored document exactly as on main', () => {
  it('the golden is a real run: every answer whole, a thesis and an idea saved, the refusals main gives', async () => {
    const now = await runAll();
    if (process.env.GENERATE_QUESTIONS_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(now, null, 2)}\n`);
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(g.answers.ownWords.save.status).toBe(200);
    expect(g.answers.ownWords.save.body).toMatchObject({ version: 1, idempotent: false });
    expect(g.answers.storyLedger.adopt.status).toBe(200);
    const NOT_200 = {
      'storyLedger.cardRefused': 400, 'storyLedger.buildRefused': 400, 'storyLedger.questionRefused': 400,
      'ownWords.questionPropose': 400, 'ownWords.questionSet': 400, 'ownWords.findAgainstEarly': 400, 'ownWords.verifyNotOffered': 400,
      'ownWords.whyNotOffered': 400, 'ownWords.themeRefused': 400, 'ownWords.findAgainstLate': 400, 'ownWords.saveStale': 409,
      'ownWords.questionAfterSave': 400, 'ownWordsClosed.clearRefused': 400, 'storyBuilder.mapNotOffered': 400, 'storyBuilder.questionRefused': 400,
    };
    for (const [name, run] of Object.entries(g.answers)) for (const [k, a] of Object.entries(run)) expect(a.status, `${name}.${k}`).toBe(NOT_200[`${name}.${k}`] ?? 200);
    // main answers B7a's two new requests as an unknown action and an unknown goal
    for (const k of ['questionPropose', 'questionSet', 'findAgainstEarly', 'findAgainstLate', 'questionAfterSave']) expect(g.answers.ownWords[k].body.error, k).toBe('invalid_request');
    expect(g.answers.storyLedger.questionRefused.body.error).toBe('invalid_request');
    expect(g.answers.storyBuilder.questionRefused.body.error).toBe('invalid_request');
    expect(g.answers.ownWords.whyNotOffered.body).toMatchObject({ error: 'invalid_intent', reason: 'goal_not_offered' });
    expect(g.answers.ownWords.verifyNotOffered.body).toMatchObject({ error: 'invalid_intent', reason: 'goal_not_offered' });
    expect(g.answers.ownWords.namesFailed.body).toMatchObject({ error: 'step_failed', reason: 'invalid_forbidden' });
    expect(g.answers.ownWords.replay.body.replay).toBe(true);
    expect(g.answers.ownWords.confirm.body.thesis.parts.why.state).toBe('set');
    expect(g.answers.ownWords.confirm.body.thesis.parts.why.against).not.toBeNull();
    expect(g.answers.storyBuilder.verify.body.thesis.choices.research.map((x) => x.goal)).toContain('map_segments');
    expect(g.answers.lists.explore.body.items.length).toBe(1);
    expect(g.answers.lists.explore.body.items[0].open).toMatchObject({ parts: 6 });
    // the ledger's four, the frame and its step; map, direction, pick, names failed, names, why, strengthen; map; verify, map; verify; verify
    expect(g.turns.length).toBe(18);
    expect(g.logs.length).toBe(18);
  });

  it("the switch 'off': equal to the golden, key by key", async () => {
    const now = await runAll({ questions: 'off' });
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const k of ['answers', 'turns', 'retrievals', 'logs', 'writes', 'docs']) expect(now[k], k).toEqual(g[k]);
    expect(JSON.stringify(now)).toBe(JSON.stringify(g)); // byte for byte, key order included
  });

  it('a flags mock without the switch (every route test written before B7a): equal to the golden, byte for byte', async () => {
    const now = await runAll({ questionsAbsent: true });
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(JSON.stringify(now)).toBe(JSON.stringify(g));
  });

  it("N-3, the switch 'on': a ledger session never changes — the three ledgers answer, prompt, search, log, write and store as the golden's", async () => {
    const now = await runAll({ questions: 'on' });
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    // every answer of every ledger is the golden's — except B7a's own new request, which on a ledger is now a refusal of
    // its own (the action exists while the switch is on) and writes nothing
    const differing = LEDGERS.flatMap((k) => Object.keys(g.answers[k]).filter((a) => JSON.stringify(now.answers[k][a]) !== JSON.stringify(g.answers[k][a])).map((a) => `${k}.${a}`));
    expect(differing).toEqual(['storyLedger.questionRefused']);
    expect(now.answers.storyLedger.questionRefused).toMatchObject({ status: 400, body: { error: 'invalid_intent', reason: 'shape' } });
    expect(now.ledgerMark).toEqual(g.ledgerMark);
    expect(JSON.stringify(now.turns.slice(0, g.ledgerMark.turns))).toBe(JSON.stringify(g.turns.slice(0, g.ledgerMark.turns)));
    expect(JSON.stringify(now.retrievals.slice(0, g.ledgerMark.retrievals))).toBe(JSON.stringify(g.retrievals.slice(0, g.ledgerMark.retrievals)));
    expect(JSON.stringify(now.logs.slice(0, g.ledgerMark.logs))).toBe(JSON.stringify(g.logs.slice(0, g.ledgerMark.logs)));
    expect(JSON.stringify(now.writes.slice(0, g.ledgerMark.writes))).toBe(JSON.stringify(g.writes.slice(0, g.ledgerMark.writes)));
    expect(JSON.stringify(ledgerDocsOf(now))).toBe(JSON.stringify(ledgerDocsOf(g)));
    expect(Object.keys(ledgerDocsOf(g)).length).toBe(6); // three sessions, three records
  });
});
