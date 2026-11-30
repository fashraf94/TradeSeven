// src/components/SharedResearch/__fixtures__/questionsAnswers.test.js
//
// THE FIVE QUESTIONS' CLIENT FIXTURES, made by the SERVER, switch on (B7b build prompt, "Fixtures made by the server";
// B4's thesisAnswers.test.js is the precedent). Every answer in questionsAnswers.json is composed here by the server's
// own pure functions, in the order the route runs them with SHARED_RESEARCH_QUESTIONS_MODE on (`frame: true` on every
// card context, as api/forge/shared-research.js hands it): openingCardOf, validateBuildTurn (with `frame`),
// applyProposals, stepReportOf (the step's report, stored on its partner exchange as store.js recordStep does), cardOpOf,
// thesisViewOf (questions, answered, nextQuestion), proposedQuestionOf and playerQuestionOf (the `question` action), and
// B1's sessionViewOf, projectionOf, companiesOf, exchangeOf, openingFindingsOf, copyFor. No `thesis` object is typed by
// hand: a server change that moves a shape reds the first row below.
//
// The model turns are AUTHORED outputs (each must pass validateBuildTurn) except where a recorded probe fits the card:
// the own-words question (b7a.question.recorded.json, made on the same words), the story's source check
// (build.verify_source.recorded.json) and the names step's items (B4's). Authored texts are fixture text, not market
// facts; every company, number and date in them is a placeholder.
//
// Two walks, each a tree the smoke page plays with real taps (walkRoute.js):
//   own    own words, Corning-like, on a research session: the working question proposed (and, on one branch, edited);
//          a claim check that finds nothing, then one that finds a source; the map; the names (a research company);
//          the why proposal and its confirm; find_against; the wrong-if; the time frame; the save.
//   story  a story: the source check first, the segment skipped, the agent's names pick, the why (no point against),
//          the wrong-if, the time frame, the save — so its readiness check names the missing point against.
// And the states the rows need: the claim check out of steps, a stale segment, an incomplete why, no point against
// found, a direction that landed nothing, a save refused for each blocker, the question action's three answers.
//
// Regenerate (after a deliberate server change): GENERATE_SR_QUESTIONS_FIXTURES=1 npx vitest run src/components/SharedResearch/__fixtures__/questionsAnswers.test.js

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFinding, findingAppendPatch, closePatch, manualFunnel } from '../../../../api/_utils/researchRecords/model.js';
import { exchangeOf, openSessionOf, sessionViewOf, quotaViewOf, latestLinesOf, playerDayOf } from '../../../../api/_utils/sharedResearch/session.js';
import { companiesOf, projectionOf } from '../../../../api/_utils/sharedResearch/companies.js';
import { openingFindingsOf, namesInScopeOf } from '../../../../api/_utils/sharedResearch/opening.js';
import { copyFor } from '../../../../api/_utils/sharedResearch/copy.js';
import { BASELINE } from '../../../../api/_utils/sharedResearch/method.js';
import {
  openingCardOf, builderQuestionOf, cardContextOf, offeredGoalsOf, steeringGoalsOf, blockedNow, applyProposals, cardOpOf, thesisViewOf,
} from '../../../../api/_utils/sharedResearch/thesis.js';
import { validateBuildTurn, turnShapeOf, builderFallbackReplyOf } from '../../../../api/_utils/sharedResearch/thesisSchema.js';
import { stepReportOf } from '../../../../api/_utils/sharedResearch/questions.js';
import { proposedQuestionOf, playerQuestionOf } from '../../../../api/_utils/sharedResearch/investigationQuestion.js';
import { universeOf } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { baseRecord } from '../../../../api/_utils/sharedResearch/__fixtures__/records.js';
import { builderProbes, PROBE_B_READ_AT } from '../../../../api/_utils/sharedResearch/__fixtures__/probeBuilder.js';
import { PROBE_B7A_OBSERVATION } from '../../../../api/_utils/sharedResearch/__fixtures__/probeB7a.js';
import { valueChoicesOf, textChoiceOf, horizonLabelOf } from '../thesisView.js';
import { walkRouteOf } from './walkRoute.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, 'questionsAnswers.json');
const RECORDED = (name) => JSON.parse(readFileSync(resolve(HERE, `../../../../test/fixtures/sharedResearch/${name}.recorded.json`), 'utf8')).output;
const PROBES = builderProbes();
const probeOf = (key) => PROBES.find((p) => p.key === key);

const UID = 'u-sr-1';
const AGENT = 'Atlas';
const ATTRIBUTION = { agentId: 'agent-fixture-1', archetypeCodeId: 'diversifier', baggerbombArchetypeCodeId: 'diversifier', identityVersion: 2, at: '2026-11-10T14:00:00.000Z' };
const QUOTA = (over = {}) => quotaViewOf({ ...playerDayOf(null, '2026-11-29'), investigationsOpened: 1, stepCalls: 1, ...over });
const NAMES = Object.freeze({ GLW: 'Corning Incorporated', NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices, Inc.', AVGO: 'Broadcom Inc.' });
const refusal = (status, code, extra = {}) => ({ status, body: { error: code, message: copyFor(code), ...extra } });
/** The own-words walk's read time: every authored item is dated before it. */
const READ_AT = '2026-11-29T15:00:00.000Z';

// ── a faithful replay of the route's builder writes, switch on ───────────────────

let n = 0;
const uuid = (prefix) => `${prefix}-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const mint = () => uuid('0e0e0e0e');
const at = (minute) => `2026-11-29T15:${String(minute).padStart(2, '0')}:00.000Z`;
const append = (record, findings, nowIso) => findings.reduce((r, f) => ({ ...r, ...findingAppendPatch(r, f, { nowIso }) }), record);
const built = (raws, nowIso) => raws.map((raw) => buildFinding(raw, { findingId: `f_${uuid('0f0f0f0f')}`, nowIso }));

/** The companies as the answers carry them (the route's companiesFor: the record's names, the session's universe). */
const companiesFor = (inv) => companiesOf(inv.record, { names: NAMES, universe: universeOf(inv.session) });
/** The card context the route builds for a read, a step's admission and a free tap — the switch ON (K-3). */
const ctxOf = (inv) => cardContextOf({ record: inv.record, supported: companiesFor(inv).supported, session: inv.session, frame: true });
/** The `thesis` every answer carries (shared-research.js thesisFor, frame on). */
const thesisOf = (inv) => thesisViewOf(inv.session.thesis, ctxOf(inv));

/** One investigation as the server holds it. `universe: 'research'` stamps a research session (Build 3b). */
function investigation({ sessionId, entry, exchanges, findings, question, nowIso, card, universe = null }) {
  const session = {
    ...openSessionOf({ sessionId, userId: UID, requestId: `req-${sessionId.slice(0, 8)}`, entry: { ...entry, question }, exchanges, attribution: ATTRIBUTION, researchWorkId: `sr_${sessionId}`, nowIso }),
    shape: 'builder', thesis: card, ...(universe === 'research' ? { universe: 'research' } : {}),
  };
  const record = append(baseRecord({ question, sessionId, uid: UID, createdAt: nowIso }), findings, nowIso);
  return { session, record };
}
const recordView = (inv, nowIso = inv.session.updatedAt) => projectionOf(inv.record, { lines: latestLinesOf(inv.session), nowIso });
const openAnswerOf = (inv, quota = QUOTA()) => ({ status: 200, body: { session: sessionViewOf(inv.session), record: recordView(inv), companies: companiesFor(inv), thesis: thesisOf(inv), opening: { storedRows: [] }, quota, previous: null } });
const getAnswerOf = (inv, quota = QUOTA()) => ({ status: 200, body: { session: sessionViewOf(inv.session), record: recordView(inv), companies: companiesFor(inv), thesis: thesisOf(inv), storedRows: [], previous: null, quota } });

/**
 * One builder step, as handleBuildStep runs it with the switch on: the goal on offer; the turn asked in the shape
 * steeringGoalsOf gives (own words' claim check is never a direction's shape); validateBuildTurn with `frame` and the
 * session's universe; the findings land; applyProposals on the card read against the record after them; the report
 * (stepReportOf, from the card before and after); the partner exchange with its findingIds and its report.
 */
function step(inv, { goal, part = null, direction = null, output, items, readAt = READ_AT, nowIso, stepId = uuid('5e5e5e5e') }) {
  const card = inv.session.thesis;
  const universe = universeOf(inv.session);
  const ctx = cardContextOf({ record: inv.record, supported: companiesOf(inv.record, { universe }).supported, session: inv.session, frame: true });
  if (!offeredGoalsOf(card, ctx).some((g) => g.goal === goal && (g.part ?? null) === part)) throw new Error(`fixture: ${goal}/${part} is not on offer: ${JSON.stringify(offeredGoalsOf(card, ctx))}`);
  const shape = turnShapeOf({ goal, part }, steeringGoalsOf(card, ctx), { deadEnd: blockedNow(card, ctx) });
  let k = 0;
  const partnerExchangeId = mint();
  const checked = validateBuildTurn(output, {
    record: inv.record, items, readAt, partnerExchangeId, partnerAt: nowIso, nowIso,
    mintFindingId: () => `f_${uuid(`0a0a0a${String(++k).padStart(2, '0')}`)}`, names: NAMES, partnerName: AGENT, method: BASELINE,
    card, goal, part, shape, universe, frame: true,
  });
  if (!checked.ok) throw new Error(`fixture: the ${goal} turn does not validate: ${JSON.stringify(checked)}`);
  const record = append(inv.record, checked.findings, nowIso);
  const afterCtx = cardContextOf({ record, supported: companiesOf(record, { universe }).supported, session: null, frame: true });
  const after = applyProposals(card, checked.proposals, afterCtx);
  const report = stepReportOf({ goal, part, shape, findings: checked.findings, before: card, after, ctx: afterCtx });
  const dirEx = direction ? [exchangeOf({ who: 'player', kind: 'direction', text: direction, at: nowIso, stepId, intent: 'build' }, { mintId: mint })] : [];
  const partner = {
    ...exchangeOf({
      who: 'partner', kind: 'step', text: checked.reply || builderFallbackReplyOf(checked.findings.length, { cardChanged: checked.cardChanged }),
      at: nowIso, stepId, intent: 'build', goal, part, findingIds: checked.findings.map((f) => f.findingId),
    }, { mintId: () => partnerExchangeId }),
    report,
  };
  const session = {
    ...inv.session,
    exchanges: [...inv.session.exchanges, ...dirEx, partner],
    stepsUsed: inv.session.stepsUsed + 1,
    lastStep: { stepId, intent: 'build', status: 'completed', startedAt: nowIso, endedAt: nowIso, error: null, query: 'q', summaryWithheld: false },
    updatedAt: nowIso,
    thesis: after,
  };
  const next = { session, record };
  return {
    inv: next, stepId, notes: checked.notes, report,
    answer: { status: 200, body: { session: sessionViewOf(session), record: recordView(next, nowIso), companies: companiesFor(next), thesis: thesisOf(next), changed: { findings: checked.findings.length, card: checked.cardChanged }, quota: QUOTA() } },
  };
}

/** One free tap, as handleCard / applyCard run it with the switch on: cardOpOf, rev + 1, one `card` exchange. */
function tap(inv, { op, part, value, nowIso, opId = uuid('0c0c0c0c') }) {
  const out = cardOpOf(inv.session.thesis, { opId, op, part, value }, ctxOf(inv));
  if (!out.ok || !out.applied) throw new Error(`fixture: ${op} ${part} ${JSON.stringify(value)} refused: ${JSON.stringify(out)}`);
  const exchange = exchangeOf({ who: 'player', kind: 'card', text: out.label, at: nowIso, card: { op, part } }, { mintId: mint });
  const session = { ...inv.session, thesis: out.card, exchanges: [...inv.session.exchanges, exchange], updatedAt: nowIso };
  const next = { session, record: inv.record };
  return { inv: next, opId, answer: { status: 200, body: { session: sessionViewOf(session), thesis: thesisOf(next), applied: true } } };
}

/** The save, as adoptThesis + commitAdoption leave it (the B4 fixture's save, switch on). */
function save(inv, { nowIso, watchlistId = 'wl-questions-1' }) {
  const thesis = thesisOf(inv);
  if (!thesis.ready || thesis.saveIssue) throw new Error(`fixture: the card is not ready to save: ${JSON.stringify(thesis.blockers)} ${JSON.stringify(thesis.saveIssue)}`);
  const names = inv.session.thesis.names.value.map((s) => NAMES[s]).join(', ');
  const confirm = exchangeOf({ who: 'player', kind: 'confirm', text: `Saved as an idea: ${names}`, at: nowIso }, { mintId: mint });
  const record = { ...inv.record, ...closePatch(inv.record, { state: 'completed', terminalReason: 'saved_to_list', atIso: nowIso, funnel: manualFunnel(), subject: { watchlistId, hypothesisVersion: 1 } }) };
  const session = { ...inv.session, status: 'completed', adoption: { watchlistId, version: 1, at: nowIso, statement: thesis.sentence }, exchanges: [...inv.session.exchanges, confirm], updatedAt: nowIso };
  const next = { session, record };
  return { inv: next, answer: { status: 200, body: { watchlistId, version: 1, researchWorkId: record.researchWorkId, idempotent: false, thesis: thesisOf(next) } } };
}

/** The `question` action (handleQuestion): `propose` keeps the partner's checked proposal; `set` the player's edit. */
function propose(inv, { output, nowIso }) {
  const kept = proposedQuestionOf(output, { observation: inv.session.entry.observation, universe: universeOf(inv.session), partnerName: AGENT });
  if (!kept.ok) throw new Error(`fixture: the proposal is dropped: ${kept.rule}`);
  const question = { text: kept.text, by: 'partner_proposed', at: nowIso };
  const session = { ...inv.session, question, questionProposedAt: nowIso, updatedAt: nowIso };
  const next = { session, record: inv.record };
  const view = sessionViewOf(session);
  return { inv: next, answer: { status: 200, body: { session: view, question: view.question, quota: QUOTA({ framingsRun: 1 }) } } };
}
function setQuestion(inv, { text, nowIso }) {
  const clean = playerQuestionOf(text);
  if (!clean) throw new Error('fixture: the edit is not 1 to 140 characters');
  const session = { ...inv.session, question: { text: clean, by: 'player_wrote', at: nowIso }, updatedAt: nowIso };
  const next = { session, record: inv.record };
  const view = sessionViewOf(session);
  return { inv: next, answer: { status: 200, body: { session: view, question: view.question, quota: QUOTA({ framingsRun: 1 }) } } };
}
/** A correction superseding one finding (the B4 fixture's), so a part resting on it goes stale. */
function supersede(inv, findingId, minute) {
  const f = inv.record.findings.find((x) => x.findingId === findingId);
  if (!f) throw new Error(`fixture: no finding ${findingId}`);
  const record = append(inv.record, built([{
    kind: f.kind, symbol: f.symbol, fact: `Correction: ${f.fact}`, source: { recordKind: 'exchange', recordId: mint(), label: 'Not yet checked' },
    at: at(minute), asOf: null, status: 'unavailable', statusReason: 'single_source', supersedes: f.findingId,
  }], at(minute)), at(minute));
  return { ...inv, record };
}

// ── authored model outputs (each passes validateBuildTurn) ────────────────────────

const item = (index, url, host, publishedDate, title, highlights) => ({ index, url, host, publishedDate, title, highlights });
const retrieval = (tempId, kind, fact, symbolCandidate, companyName, index, day) => ({
  tempId, kind, fact, symbolCandidate, companyName, support: { kind: 'retrieval', index, from: [], reason: null }, at: day, supersedes: null,
});
const inference = (tempId, fact, from) => ({ tempId, kind: 'inference', fact, symbolCandidate: null, companyName: null, support: { kind: 'inference', index: null, from, reason: null }, at: null, supersedes: null });
const NO_PICK = Object.freeze({ value: '', reason: '' });

/** The first claim check: nothing the player wrote could be traced to an original source. */
const CHECK_NONE = {
  reply: 'I looked for an original source for what you wrote and found none I could cite. The pages I read talk about glass and data centers in general, not a company\'s own report.',
  findings: [], companies: [], themeSuggestion: '',
};
const CHECK_ITEMS = [
  item(0, 'https://investor.corning.example/results-q3', 'investor.corning.example', '2026-10-28T00:00:00.000Z', 'Corning third-quarter results', [
    'Corning said sales of its optical fiber for data centers rose, led by orders tied to AI data centers.',
  ]),
  item(1, 'https://news.example.com/fiber-ai', 'news.example.com', '2026-11-03T00:00:00.000Z', 'Data centers buy more fiber', [
    'Data-center builders are buying more optical fiber to link AI servers.',
  ]),
];
/** The second claim check: Corning's own results release backs the claim. */
const CHECK_FOUND = {
  reply: 'Corning\'s own results release ties the rise in its data-center fiber sales to AI data centers, so the claim stands on a primary source. A news report says the same from the builders\' side.',
  findings: [
    retrieval('t1', 'release', 'Corning said sales of its optical fiber for data centers rose, led by orders tied to AI data centers.', 'GLW', 'Corning', 0, '2026-10-28'),
    retrieval('t2', 'coverage', 'Data-center builders are buying more optical fiber to link AI servers.', null, null, 1, '2026-11-03'),
  ],
  companies: [],
  themeSuggestion: 'Fiber for AI data centers',
};
const MAP_ITEMS = [
  item(0, 'https://industry.example.org/ai-fiber', 'industry.example.org', '2026-11-05T00:00:00.000Z', 'What AI data centers buy', [
    'AI data centers need far more optical fiber and cable between servers than older data centers did.',
    'Glass makers also sell substrates used to package advanced chips.',
  ]),
];
const MAP = {
  reply: 'The idea splits into the fiber that links the servers, the glass used to package chips, and the builders who buy both. I\'d start with fiber and cable, where the sourced demand is.',
  findings: [
    retrieval('t1', 'coverage', 'AI data centers need far more optical fiber and cable between servers than older data centers did.', null, null, 0, '2026-11-05'),
    retrieval('t2', 'coverage', 'Glass makers also sell substrates used to package advanced chips.', null, null, 0, '2026-11-05'),
  ],
  companies: [],
  themeSuggestion: 'Fiber for AI data centers',
  segments: [
    { label: 'Optical fiber and cable', line: 'The glass fiber that links servers inside AI data centers.', refs: ['t1'] },
    { label: 'Glass for chip packaging', line: 'Glass substrates used to package advanced chips.', refs: ['t2'] },
    { label: 'Data-center builders', line: 'The companies building the data centers that buy the fiber.', refs: ['t1'] },
  ],
  pick: { value: 'Optical fiber and cable', reason: 'It is where the sourced demand from AI data centers is.' },
};
const NAMES_ITEMS = [
  item(0, 'https://investor.corning.example/optical', 'investor.corning.example', '2026-10-28T00:00:00.000Z', 'Corning optical communications', [
    'Corning makes the optical fiber and cable that link servers inside AI data centers.',
  ]),
  item(1, 'https://industry.example.org/fiber-makers', 'industry.example.org', '2026-11-06T00:00:00.000Z', 'Who makes data-center fiber', [
    'Vessa Fiberworks, a privately held company, makes specialty fiber for data centers.',
  ]),
];
const FIND_NAMES = {
  reply: 'One listed company has a sourced tie to optical fiber for AI data centers: Corning. A specialty fiber maker came up too, but it is privately held, so it stays a lead.',
  findings: [
    retrieval('t1', 'relationship', 'Corning makes the optical fiber and cable that link servers inside AI data centers.', 'GLW', 'Corning', 0, '2026-10-28'),
    retrieval('t2', 'relationship', 'Vessa Fiberworks makes specialty fiber for data centers.', null, 'Vessa Fiberworks', 1, '2026-11-06'),
  ],
  companies: [
    { companyName: 'Corning', symbolCandidate: 'GLW', role: 'Product owner', relationshipRef: 't1' },
    { companyName: 'Vessa Fiberworks', symbolCandidate: '', role: 'Supplier', relationshipRef: 't2' },
  ],
  pick: { value: 'GLW', reason: 'It is the one listed company with a sourced tie to the fiber.' },
};
const WHY_ITEMS = [
  item(0, 'https://investor.corning.example/results-q3-detail', 'investor.corning.example', '2026-10-28T00:00:00.000Z', 'Corning optical communications sales', [
    'Corning said its optical communications sales rose from a year earlier, with data-center fiber the main source.',
  ]),
  item(1, 'https://news.example.com/cloud-builds', 'news.example.com', '2026-11-10T00:00:00.000Z', 'Cloud companies keep building', [
    'Cloud companies said they plan to keep building AI data centers next year.',
  ]),
];
const WHY = {
  reply: 'Corning\'s own results say its optical communications sales rose, with data-center fiber the main source, and cloud companies plan to keep building. I found no point against on this step.',
  findings: [
    retrieval('t1', 'earnings_fact', 'Corning said its optical communications sales rose from a year earlier, with data-center fiber the main source.', 'GLW', 'Corning', 0, '2026-10-28'),
    retrieval('t2', 'coverage', 'Cloud companies said they plan to keep building AI data centers next year.', null, null, 1, '2026-11-10'),
  ],
  why: {
    shared: 'Corning sells the optical fiber that links servers inside AI data centers',
    reasons: [{ companyName: 'Corning', symbolCandidate: 'GLW', text: 'Its own results tie the rise in optical communications sales to data-center fiber.', refs: ['t1'] }],
    against: { text: '', refs: [] },
  },
  wrongIfOptions: [
    { text: 'Corning stops naming data-center fiber as the main source of its optical communications sales', refs: ['t1'] },
    { text: 'the cloud companies pause their plans to build more AI data centers', refs: ['t2'] },
  ],
  timeFramePick: { horizon: 'positional', reason: 'The why rests on next year\'s building plans and the next results, which play out over a few months.' },
  pick: NO_PICK,
};
const AGAINST_ITEMS = [
  item(0, 'https://news.example.com/fiber-rivals', 'news.example.com', '2026-11-12T00:00:00.000Z', 'Fiber makers add capacity', [
    'Rival fiber makers said they are adding plant capacity for data-center orders.',
  ]),
  item(1, 'https://industry.example.org/fiber-buyers', 'industry.example.org', '2026-11-13T00:00:00.000Z', 'Who buys the fiber', [
    'A few large cloud companies place most of the data-center fiber orders.',
  ]),
];
const AGAINST = {
  reply: 'The strongest point against: a few large buyers place most of the fiber orders, and rival makers are adding capacity for them. Two ways it could be proved wrong are below.',
  findings: [
    retrieval('t1', 'coverage', 'Rival fiber makers said they are adding plant capacity for data-center orders.', null, null, 0, '2026-11-12'),
    retrieval('t2', 'coverage', 'A few large cloud companies place most of the data-center fiber orders.', null, null, 1, '2026-11-13'),
  ],
  against: { text: 'A few large buyers place most of the fiber orders and rivals are adding capacity, so one cut order would show up fast.', refs: ['t1', 't2'] },
  wrongIfOptions: [
    { text: 'the largest cloud buyers cut their data-center fiber orders', refs: ['t2'] },
    { text: 'rival fiber makers win the data-center orders Corning bids for', refs: ['t1'] },
  ],
  pick: { value: 'the largest cloud buyers cut their data-center fiber orders', reason: 'It goes straight at the few buyers behind the why.' },
};
/** find_against whose point against cites only an inference: dropped (C7 R-3), the server's own line instead. */
const AGAINST_NONE = {
  reply: 'Buyers might slow down at some point.',
  findings: [inference('t1', 'Buyers could slow their fiber orders at some point; nothing on the record says so yet.', [])],
  against: { text: 'Buyers could slow their fiber orders at some point.', refs: ['t1'] },
  wrongIfOptions: [],
  pick: NO_PICK,
};
/** A typed direction asked as the map's shape that lands nothing: its report names no question (B7a §2.6). */
const DIRECTION_NOTHING = {
  reply: 'I looked at who buys the fiber. One page says the builders buy it, but nothing on it changes the card.',
  findings: [retrieval('t1', 'coverage', 'Data-center builders are buying more optical fiber to link AI servers.', null, null, 1, '2026-11-03')],
  companies: [], themeSuggestion: '', segments: [], pick: NO_PICK,
};

// the story walk: the B4 story, its recorded source check, B4's names step (three listed, one lead)
const STORY = { id: 'ft-story-ai-capex-1', headline: 'Cloud companies keep raising AI data-center spending', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-15T13:00:00.000Z', primaryTicker: null, tickers: [] };
const STORY_Q = 'Which companies earn from the development this story describes, and how directly?';
const STORY_NAMES_ITEMS = [
  ...probeOf('find_names').items,
  item(3, 'https://industry.example.org/ai-packaging', 'industry.example.org', '2026-11-05T00:00:00.000Z', 'Who packages AI chips', [
    'Orrin Compute, a privately held company, packages accelerator chips for several chip designers.',
  ]),
];
const STORY_FIND_NAMES = {
  reply: 'Three listed companies have a sourced connection to accelerator chips: Nvidia, AMD and Broadcom. A packaging supplier came up too, but it is privately held, so it stays a lead.',
  findings: [
    retrieval('t1', 'relationship', 'Nvidia designs the accelerator chips that most AI data centers buy.', 'NVDA', 'Nvidia', 0, '2026-11-09'),
    retrieval('t2', 'relationship', 'AMD said cloud companies ordered its accelerator chips for new AI data centers.', 'AMD', 'AMD', 1, '2026-11-08'),
    retrieval('t3', 'relationship', 'Broadcom designs custom AI chips for some of the largest cloud companies.', 'AVGO', 'Broadcom', 2, '2026-11-06'),
    retrieval('t4', 'relationship', 'Orrin Compute packages accelerator chips for several chip designers.', null, 'Orrin Compute', 3, '2026-11-05'),
  ],
  companies: [
    { companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Product owner', relationshipRef: 't1' },
    { companyName: 'AMD', symbolCandidate: 'AMD', role: 'Product owner', relationshipRef: 't2' },
    { companyName: 'Broadcom', symbolCandidate: 'AVGO', role: 'Supplier', relationshipRef: 't3' },
    { companyName: 'Orrin Compute', symbolCandidate: '', role: 'Supplier', relationshipRef: 't4' },
  ],
  pick: { value: 'NVDA, AMD', reason: 'Both are sourced as makers of the accelerator chips themselves; Broadcom\'s are custom chips.' },
};
const STORY_WHY_ITEMS = probeOf('build_why').items;
/** The story's why: a sourced reason per name, no point against (so the readiness check names it), options, a time frame. */
const storyWhy = (rel, names) => ({
  reply: names.length > 1
    ? 'Both have a sourced connection to selling accelerator chips to the cloud companies building AI data centers. I found no point against on this step.'
    : 'Nvidia has a sourced connection to selling the accelerator chips most AI data centers buy. I found no point against on this step.',
  findings: [retrieval('t1', 'coverage', 'The largest cloud companies said they plan to keep raising AI data-center spending next year.', null, null, 2, '2026-11-10')],
  why: {
    shared: names.length > 1 ? 'both sell accelerator chips to the cloud companies building AI data centers' : 'Nvidia designs the accelerator chips most AI data centers buy',
    reasons: names.map((s) => ({
      companyName: NAMES[s], symbolCandidate: s,
      text: s === 'NVDA' ? 'It designs the accelerator chips most AI data centers buy.' : 'Cloud companies ordered its accelerator chips for new AI data centers.',
      refs: [rel[s]],
    })),
    against: { text: '', refs: [] },
  },
  wrongIfOptions: [{ text: 'the largest cloud companies cut or pause their AI data-center spending plans', refs: ['t1'] }],
  timeFramePick: { horizon: 'positional', reason: 'The why rests on next year\'s spending plans, which play out over a few months.' },
  pick: NO_PICK,
});
/** The why for two names where only one has a sourced reason (an incomplete proposal: reason_for). */
const incompleteWhy = (rel) => ({
  reply: 'Nvidia has a sourced reason on the record; AMD has a connection but no reason yet that a source backs.',
  findings: [retrieval('t1', 'coverage', 'The largest cloud companies said they plan to keep raising AI data-center spending next year.', null, null, 2, '2026-11-10')],
  why: {
    shared: 'both sell accelerator chips to the cloud companies building AI data centers',
    reasons: [{ companyName: 'NVIDIA Corporation', symbolCandidate: 'NVDA', text: 'It designs the accelerator chips most AI data centers buy.', refs: [rel.NVDA] }],
    against: { text: '', refs: [] },
  },
  wrongIfOptions: [], timeFramePick: null, pick: NO_PICK,
});

// ── the samples the walks type ────────────────────────────────────────────────────
/** The own-words walk's words: the B7a probe's own (its recorded question was proposed from them). */
const OBS = PROBE_B7A_OBSERVATION;
const SAMPLE_QUESTION = 'Does AI data-center building lift Corning\'s fiber sales?';
const SAMPLE_WRONG_IF = 'Corning\'s data-center fiber sales stop rising';

// ── the composition ───────────────────────────────────────────────────────────────

let STASH = null;

function compose() {
  n = 0;
  const A = {};

  // ── own words, Corning-like, a research session ──
  const ownSid = '7e7e7e7e-0000-4000-8000-000000000001';
  const t0 = at(0);
  const player = exchangeOf({ who: 'player', kind: 'observation', text: OBS, at: t0 }, { mintId: mint });
  const ownQuestion = builderQuestionOf(OBS);
  const ownFresh = () => investigation({
    sessionId: ownSid, question: ownQuestion, nowIso: t0, exchanges: [player], card: openingCardOf({ entryKind: 'observation', observation: OBS }), universe: 'research',
    entry: { kind: 'observation', itemRef: null, direction: null, observation: OBS, topic: null, names: [] },
    findings: built(openingFindingsOf({ entryKind: 'observation', playerExchange: player, frame: null, names: [], stored: {}, nowIso: t0, universe: universeOf({ universe: 'research' }) }).filter((f) => f.kind !== 'next_action'), t0),
  });
  const open = ownFresh();
  A.ownOpen = openAnswerOf(open);
  A.ownGetOpen = getAnswerOf(open);
  const proposed = propose(open, { output: RECORDED('b7a.question'), nowIso: at(1) });
  A.ownProposed = proposed.answer;
  A.ownGetProposed = getAnswerOf(proposed.inv);
  const edited = setQuestion(proposed.inv, { text: SAMPLE_QUESTION, nowIso: at(2) });
  A.ownEdited = edited.answer;
  // the propose at the framing limit (N-12): no question, no error; and the edit refused (400)
  A.proposeLimited = { status: 200, body: { session: sessionViewOf(open.session), question: null, quota: QUOTA({ framingsRun: 10 }) } };
  A.setRefused = refusal(400, 'invalid_working_question');

  /** The rest of the own-words walk from a session holding its question (proposed, or edited). */
  const ownRest = (inv) => {
    const S = {};
    const none = step(inv, { goal: 'verify_source', output: CHECK_NONE, items: [], nowIso: at(3) });
    S.checkNone = none;
    const found = step(none.inv, { goal: 'verify_source', output: CHECK_FOUND, items: CHECK_ITEMS, nowIso: at(4) });
    S.checkFound = found;
    const map = step(found.inv, { goal: 'map_segments', output: MAP, items: MAP_ITEMS, nowIso: at(5) });
    S.map = map;
    const segPick = valueChoicesOf(thesisOf(map.inv), 'segment').find((c) => c.op === 'confirm');
    const seg = tap(map.inv, { op: 'confirm', part: 'segment', value: segPick.value, nowIso: at(6) });
    S.segment = seg;
    const names = step(seg.inv, { goal: 'find_names', output: FIND_NAMES, items: NAMES_ITEMS, nowIso: at(7) });
    S.names = names;
    const namesPick = thesisOf(names.inv).choices.free.find((c) => c.op === 'confirm' && c.part === 'names');
    const named = tap(names.inv, { op: 'confirm', part: 'names', value: namesPick.value, nowIso: at(8) });
    S.named = named;
    const why = step(named.inv, { goal: 'build_why', output: WHY, items: WHY_ITEMS, nowIso: at(9) });
    S.why = why;
    const confirmed = tap(why.inv, { op: 'confirm', part: 'why', nowIso: at(10) });
    S.whyConfirmed = confirmed;
    const against = step(confirmed.inv, { goal: 'find_against', output: AGAINST, items: AGAINST_ITEMS, nowIso: at(11) });
    S.against = against;
    return S;
  };
  const viaEdit = ownRest(edited.inv);
  const viaProposal = ownRest(proposed.inv);
  A.ownCheckNone = viaEdit.checkNone.answer;
  A.ownGetCheckNone = getAnswerOf(viaEdit.checkNone.inv);
  A.ownCheckFound = viaEdit.checkFound.answer;
  A.ownGetCheckFound = getAnswerOf(viaEdit.checkFound.inv);
  A.ownMap = viaEdit.map.answer;
  A.ownGetMap = getAnswerOf(viaEdit.map.inv);
  A.ownSegment = viaEdit.segment.answer;
  A.ownNames = viaEdit.names.answer;
  A.ownGetNames = getAnswerOf(viaEdit.names.inv);
  A.ownNamed = viaEdit.named.answer;
  A.ownGetNamed = getAnswerOf(viaEdit.named.inv);
  A.ownWhy = viaEdit.why.answer;
  A.ownGetWhy = getAnswerOf(viaEdit.why.inv);
  A.ownWhyConfirmed = viaEdit.whyConfirmed.answer;
  A.ownGetWhyConfirmed = getAnswerOf(viaEdit.whyConfirmed.inv);
  A.ownAgainst = viaEdit.against.answer;
  A.ownGetAgainst = getAnswerOf(viaEdit.against.inv);
  const afterAgainst = viaEdit.against.inv;
  const wrongPick = thesisOf(afterAgainst).choices.free.find((c) => c.op === 'confirm' && c.part === 'wrongIf');
  const wrong = tap(afterAgainst, { op: 'confirm', part: 'wrongIf', value: wrongPick.value, nowIso: at(12) });
  A.ownWrongIf = wrong.answer;
  A.ownGetWrongIf = getAnswerOf(wrong.inv);
  const tfConfirm = thesisOf(wrong.inv).choices.free.find((c) => c.op === 'confirm' && c.part === 'timeFrame');
  const time = tap(wrong.inv, { op: 'confirm', part: 'timeFrame', value: tfConfirm.value, nowIso: at(13) });
  A.ownTimeFrame = time.answer;
  A.ownGetReady = getAnswerOf(time.inv);
  const ownReady = time.inv;
  const ownSaved = save(ownReady, { nowIso: at(14) });
  A.ownSaved = ownSaved.answer;
  A.ownGetSaved = getAnswerOf(ownSaved.inv);
  // the price line on the ready card (K-1: it answers no question)
  A.ownPriceLine = tap(ownReady, { op: 'set', part: 'wrongIf', value: { priceLines: [{ symbol: 'GLW', level: 40 }] }, nowIso: at(15) }).answer;
  // C7 R-6: the why cleared by itself keeps its point against while it stands — on an unset why (B7a §2.9: not drawn)
  A.getWhyClearedKeptAgainst = getAnswerOf(tap(afterAgainst, { op: 'clear', part: 'why', nowIso: at(18) }).inv);
  // "You pick, and tell me why" on the time frame: no search, so no finding — the report names only what landed
  const tfPick = step(wrong.inv, {
    goal: 'pick', part: 'timeFrame', items: [], nowIso: at(19),
    output: {
      reply: 'I would take the longer frame: the building plans the why rests on run past next year.',
      pick: { value: 'longterm', reason: 'The building plans the why rests on run past next year.', reasons: [{ text: 'The building plans run past next year.', refs: [] }] },
    },
  });
  A.ownPickTimeFrame = tfPick.answer;
  A.ownGetPickTimeFrame = getAnswerOf(tfPick.inv);
  // concluded with something still waiting (handleClose's builder answer, read back): a why proposal; an asked pick
  const concluded = (inv, minute) => {
    const record = { ...inv.record, ...closePatch(inv.record, { state: 'completed', terminalReason: 'concluded', atIso: at(minute), funnel: manualFunnel() }) };
    const session = { ...inv.session, status: 'completed', exchanges: [...inv.session.exchanges, exchangeOf({ who: 'player', kind: 'close', text: 'This answered my question.', at: at(minute) }, { mintId: mint })], updatedAt: at(minute) };
    return { session, record };
  };
  A.getConcludedWithProposal = getAnswerOf(concluded(viaEdit.why.inv, 20));
  A.getConcludedWithPick = getAnswerOf(concluded(tfPick.inv, 21));

  // ── the states around the walk ──
  // the claim check out of steps: own words, the question proposed, no check run, every step spent
  A.getCheckOutOfSteps = getAnswerOf({ ...proposed.inv, session: { ...proposed.inv.session, stepsUsed: proposed.inv.session.stepBudget } });
  // a stale segment: a correction supersedes the finding the chosen segment rests on (the names hold: segment_stale)
  const segRef = ownReady.session.thesis.segment.findingIds[0];
  A.getStaleSegment = getAnswerOf(supersede(ownReady, segRef, 20));
  // a stale why: a correction supersedes the finding its reason rests on
  const whyRef = ownReady.session.thesis.why.reasons[0].findingIds[0];
  const staleWhyInv = supersede(ownReady, whyRef, 21);
  A.getStaleWhy = getAnswerOf(staleWhyInv);
  // no point against found: find_against whose point against cites only an inference
  const noAgainst = step(viaEdit.whyConfirmed.inv, { goal: 'find_against', output: AGAINST_NONE, items: [], nowIso: at(16) });
  A.noAgainst = noAgainst.answer;
  A.getNoAgainst = getAnswerOf(noAgainst.inv);
  // a typed direction that landed nothing: its report's question is null (it shows in the conversation)
  const dirNothing = step(viaEdit.checkFound.inv, { goal: 'direction', direction: 'look at who buys the fiber', output: DIRECTION_NOTHING, items: CHECK_ITEMS, nowIso: at(17) });
  A.directionNothing = dirNothing.answer;
  A.getDirectionNothing = getAnswerOf(dirNothing.inv);
  // a failed step (the claim check): nothing landed, the card as it was
  const failedId = uuid('5e5e5e5e');
  const failedSession = { ...edited.inv.session, lastStep: { stepId: failedId, intent: 'build', status: 'failed', startedAt: at(3), endedAt: at(3), error: 'invalid_unsupported_number' }, updatedAt: at(3) };
  A.stepFailed = { status: 200, body: { error: 'step_failed', reason: 'invalid_unsupported_number', session: sessionViewOf(failedSession), thesis: thesisOf({ session: failedSession, record: edited.inv.record }), quota: QUOTA({ stepCalls: 2 }) } };

  // ── a story ──
  const vp = probeOf('verify_source');
  const storySid = '7f7f7f7f-0000-4000-8000-000000000001';
  const storyNames = namesInScopeOf({ entryKind: 'item', story: STORY });
  const storyOpen = investigation({
    sessionId: storySid, question: STORY_Q, nowIso: at(0), exchanges: [], card: openingCardOf({ entryKind: 'item' }),
    entry: { kind: 'item', itemRef: { recordKind: 'fantasyTimesStories', recordId: STORY.id }, direction: null, observation: null, topic: null, names: storyNames },
    findings: built(openingFindingsOf({ entryKind: 'item', story: STORY, names: storyNames, stored: {}, nowIso: at(0) }).filter((f) => f.kind !== 'next_action'), at(0)),
  });
  A.storyOpen = openAnswerOf(storyOpen);
  A.storyGetOpen = getAnswerOf(storyOpen);
  const checked = step(storyOpen, { goal: 'verify_source', output: RECORDED('build.verify_source'), items: vp.items, readAt: PROBE_B_READ_AT, nowIso: at(1) });
  A.storyChecked = checked.answer;
  A.storyGetChecked = getAnswerOf(checked.inv);
  const skipped = tap(checked.inv, { op: 'set', part: 'segment', value: 'skip', nowIso: at(2) });
  A.storySkipped = skipped.answer;
  const storyFound = step(skipped.inv, { goal: 'find_names', output: STORY_FIND_NAMES, items: STORY_NAMES_ITEMS, readAt: PROBE_B_READ_AT, nowIso: at(3) });
  A.storyNames = storyFound.answer;
  A.storyGetNames = getAnswerOf(storyFound.inv);
  const rel = Object.fromEntries(['NVDA', 'AMD', 'AVGO'].map((s) => [s, storyFound.inv.record.findings.find((f) => f.kind === 'relationship' && f.symbol === s).findingId]));
  const storyPick = thesisOf(storyFound.inv).choices.free.find((c) => c.op === 'confirm' && c.part === 'names');

  /** The rest of the story walk from the names set: the why, its confirm. */
  const storyRest = (inv, names) => {
    const why = step(inv, { goal: 'build_why', output: storyWhy(rel, names), items: STORY_WHY_ITEMS, readAt: PROBE_B_READ_AT, nowIso: at(5) });
    const confirmed = tap(why.inv, { op: 'confirm', part: 'why', nowIso: at(6) });
    return { why, confirmed };
  };
  const storyNamed = tap(storyFound.inv, { op: 'confirm', part: 'names', value: storyPick.value, nowIso: at(4) });
  A.storyNamed = storyNamed.answer;
  const storyMain = storyRest(storyNamed.inv, storyPick.value);
  A.storyWhy = storyMain.why.answer;
  A.storyWhyConfirmed = storyMain.confirmed.answer;
  A.storyGetWhyConfirmed = getAnswerOf(storyMain.confirmed.inv);
  const storyWrongChoice = valueChoicesOf(thesisOf(storyMain.confirmed.inv), 'wrongIf')[0];
  const storyWrong = tap(storyMain.confirmed.inv, { op: storyWrongChoice.op, part: 'wrongIf', value: storyWrongChoice.value, nowIso: at(7) });
  A.storyWrongIf = storyWrong.answer;
  const storyTf = thesisOf(storyWrong.inv).choices.free.find((c) => c.op === 'confirm' && c.part === 'timeFrame');
  const storyTime = tap(storyWrong.inv, { op: 'confirm', part: 'timeFrame', value: storyTf.value, nowIso: at(8) });
  A.storyTimeFrame = storyTime.answer;
  A.storyGetReady = getAnswerOf(storyTime.inv);
  const storySaved = save(storyTime.inv, { nowIso: at(9) });
  A.storySaved = storySaved.answer;
  A.storyGetSaved = getAnswerOf(storySaved.inv);

  // an incomplete why: two names, a sourced reason for one (reason_for), and the drop choice
  const inc = step(storyNamed.inv, { goal: 'build_why', output: incompleteWhy(rel), items: STORY_WHY_ITEMS, readAt: PROBE_B_READ_AT, nowIso: at(5) });
  A.incompleteWhy = inc.answer;
  A.getIncompleteWhy = getAnswerOf(inc.inv);

  // ── a save refused, for each blocker (the readiness check keeps ThesisReady's refusals) ──
  const clearedOf = (part, minute) => tap(ownReady, { op: 'clear', part, nowIso: at(minute) }).inv;
  A.notReady = {
    names: refusal(409, 'not_ready', { blockers: thesisOf(clearedOf('names', 22)).blockers }),
    why: refusal(409, 'not_ready', { blockers: thesisOf(clearedOf('why', 23)).blockers }),
    wrongIf: refusal(409, 'not_ready', { blockers: thesisOf(clearedOf('wrongIf', 24)).blockers }),
    timeFrame: refusal(409, 'not_ready', { blockers: thesisOf(clearedOf('timeFrame', 25)).blockers }),
    staleWhy: refusal(409, 'not_ready', { blockers: thesisOf(staleWhyInv).blockers }),
    staleSegment: refusal(409, 'not_ready', { blockers: thesisOf(supersede(ownReady, segRef, 26)).blockers }),
  };
  A.adoptRefused = {
    unsupported_assertion: refusal(400, 'unsupported_assertion', { detail: '30' }),
    names_not_supported: refusal(400, 'names_not_supported', { detail: { deselected: 'AMD' } }),
    card_stale: refusal(409, 'card_stale', { thesis: thesisOf(tap(ownReady, { op: 'set', part: 'wrongIf', value: { priceLines: [{ symbol: 'GLW', level: 40 }] }, nowIso: at(27) }).inv) }),
    server_error: refusal(500, 'server_error'),
  };
  // the ready card after not_ready was answered: the server's read of the card it judged (the why cleared elsewhere)
  A.getNotReadyWhy = getAnswerOf(clearedOf('why', 23));

  A.ids = { own: { sessionId: ownSid, observation: OBS, sampleQuestion: SAMPLE_QUESTION, sampleWrongIf: SAMPLE_WRONG_IF }, story: { sessionId: storySid, story: STORY, question: STORY_Q } };
  STASH = { edited: edited.inv, proposed: proposed.inv, viaEdit, viaProposal, storyOpen, checked, skipped, storyFound, rel, storyPick };
  return A;
}

// ── THE WALKS AS TREES (walkRoute.js): the taps a person will try at each point ──────────────────────────────
// Each answer is composed above's way; every leaf is SAVED (save() throws unless the card is ready with no saveIssue).
// What each point answers is what the screen draws there: the client's own valueChoicesOf / textChoiceOf over the
// server's card.

/** A card request as the client sends it for a choice (value only when there is one). */
const cardMatch = (c, value = c.value) => ({ action: 'card', op: c.op, part: c.part, ...(value !== undefined && value !== null ? { value } : {}) });

function composeWalks() {
  const A = compose();
  const S = STASH;
  const trees = {};
  const tree = (name) => {
    const nodes = {};
    let k = 0;
    const node = (accepts, extra = {}) => { const id = `${name}${k++}`; nodes[id] = { accepts, ...extra }; return id; };
    return { nodes, node };
  };

  const finish = (t, inv, minute, leaves) => {
    const saved = save(inv, { nowIso: at(minute) });
    leaves.count += 1;
    const end = t.node([], { get: getAnswerOf(saved.inv) });
    return t.node([{ match: { action: 'adopt' }, say: 'Save thesis (on the readiness check)', answer: saved.answer, next: end }]);
  };
  const timeNode = (t, inv, leaves) => {
    const th = thesisOf(inv);
    return t.node(valueChoicesOf(th, 'timeFrame').map((c) => {
      const r = tap(inv, { op: c.op, part: 'timeFrame', value: c.value, nowIso: at(40) });
      return { match: cardMatch(c), say: horizonLabelOf(c.value), answer: r.answer, next: finish(t, r.inv, 41, leaves) };
    }));
  };
  const wrongIfNode = (t, inv, leaves, typed = true) => {
    const th = thesisOf(inv);
    const accepts = valueChoicesOf(th, 'wrongIf').map((c) => {
      const r = tap(inv, { op: c.op, part: 'wrongIf', value: c.value, nowIso: at(38) });
      const text = c.op === 'confirm' ? c.value : th.parts.wrongIf.options[c.value.option].text;
      return { match: cardMatch(c), say: `“${text}”`, answer: r.answer, next: timeNode(t, r.inv, leaves) };
    });
    const box = textChoiceOf(th, 'wrongIf');
    if (typed && box) {
      const r = tap(inv, { op: box.op, part: 'wrongIf', value: { text: SAMPLE_WRONG_IF }, nowIso: at(38) });
      accepts.push({ match: cardMatch(box, { text: { $text: SAMPLE_WRONG_IF } }), say: `your own words, typed as: “${SAMPLE_WRONG_IF}”`, answer: r.answer, next: timeNode(t, r.inv, leaves) });
    }
    return t.node(accepts);
  };

  // own words: open → the proposal (sent by the sheet itself) → the edit, or the claim check at once → …
  {
    const t = tree('own');
    const leaves = { count: 0 };
    const chain = (rest) => {
      const againstNode = t.node([{ match: { action: 'step', goal: 'find_against' }, say: 'Look for the evidence against (Question 4)', answer: rest.against.answer, next: wrongIfNode(t, rest.against.inv, leaves) }]);
      const confirmWhy = t.node([{ match: { action: 'card', op: 'confirm', part: 'why' }, say: 'Confirm these reasons', answer: rest.whyConfirmed.answer, next: againstNode }]);
      const whyNode = t.node([{ match: { action: 'step', goal: 'build_why' }, say: 'Find the reasons (Question 3)', answer: rest.why.answer, next: confirmWhy }]);
      const namesPick = thesisOf(rest.names.inv).choices.free.find((c) => c.op === 'confirm' && c.part === 'names');
      const namedNode = t.node([{ match: cardMatch(namesPick), say: 'your agent\'s pick, GLW (or tick GLW and build it)', answer: rest.named.answer, next: whyNode }]);
      const findNode = t.node([{ match: { action: 'step', goal: 'find_names' }, say: 'Find the listed companies (Question 2)', answer: rest.names.answer, next: namedNode }]);
      const segPick = valueChoicesOf(thesisOf(rest.map.inv), 'segment').find((c) => c.op === 'confirm');
      const segNode = t.node([{ match: cardMatch(segPick), say: `your agent's pick (${segPick.value})`, answer: rest.segment.answer, next: findNode }]);
      const mapNode = t.node([{ match: { action: 'step', goal: 'map_segments' }, say: 'Map the segments (Question 2)', answer: rest.map.answer, next: segNode }]);
      const foundNode = t.node([{ match: { action: 'step', goal: 'verify_source' }, say: 'Check the claim again (tap Question 1)', answer: rest.checkFound.answer, next: mapNode }]);
      return t.node([{ match: { action: 'step', goal: 'verify_source' }, say: 'Check the claim (Question 1)', answer: rest.checkNone.answer, next: foundNode }]);
    };
    const restEdited = chain(S.viaEdit);
    const restProposed = chain(S.viaProposal);
    const afterProposal = t.node([
      { match: { action: 'question', mode: 'set', text: { $text: SAMPLE_QUESTION } }, say: `Edit the question, typed as: “${SAMPLE_QUESTION}”`, answer: A.ownEdited, next: restEdited },
      ...t.nodes[restProposed].accepts,
    ]);
    const proposeNode = t.node([{ match: { action: 'question', mode: 'propose' }, say: 'the proposed question (the sheet asks for it by itself)', answer: A.ownProposed, next: afterProposal }]);
    const start = t.node([{ match: { action: 'open', entry: { kind: 'observation', observation: { $text: OBS } } }, say: `“${OBS}”, then Start my thesis`, answer: A.ownOpen, next: proposeNode }]);
    trees.own = { start, nodes: t.nodes, leaves: leaves.count, sampleQuestion: SAMPLE_QUESTION, sampleWrongIf: SAMPLE_WRONG_IF, observation: OBS };
  }

  // a story: open → the source check → skip the segment → the names (the pick, or NVDA alone) → the why → …
  {
    const t = tree('story');
    const leaves = { count: 0 };
    const namesAccepts = [];
    const pickNamed = tap(S.storyFound.inv, { op: 'confirm', part: 'names', value: S.storyPick.value, nowIso: at(30) });
    const nvdaNamed = tap(S.storyFound.inv, { op: 'set', part: 'names', value: ['NVDA'], nowIso: at(30) });
    for (const [match, say, named, names] of [
      [cardMatch(S.storyPick), 'your agent\'s pick (NVDA and AMD)', pickNamed, S.storyPick.value],
      [{ action: 'card', op: 'set', part: 'names', value: ['NVDA'] }, 'Build it on NVDA', nvdaNamed, ['NVDA']],
    ]) {
      const why = step(named.inv, { goal: 'build_why', output: storyWhy(S.rel, names), items: STORY_WHY_ITEMS, readAt: PROBE_B_READ_AT, nowIso: at(31) });
      const confirmed = tap(why.inv, { op: 'confirm', part: 'why', nowIso: at(32) });
      const confirmNode = t.node([{ match: { action: 'card', op: 'confirm', part: 'why' }, say: 'Confirm these reasons', answer: confirmed.answer, next: wrongIfNode(t, confirmed.inv, leaves, false) }]);
      const whyNode = t.node([{ match: { action: 'step', goal: 'build_why' }, say: 'Find the reasons (Question 3)', answer: why.answer, next: confirmNode }]);
      namesAccepts.push({ match, say, answer: named.answer, next: whyNode });
    }
    const namesNode = t.node(namesAccepts);
    const findNode = t.node([{ match: { action: 'step', goal: 'find_names' }, say: 'Find the listed companies (Question 2)', answer: A.storyNames, next: namesNode }]);
    const skipNode = t.node([{ match: { action: 'card', op: 'set', part: 'segment', value: 'skip' }, say: 'Skip the segment (Question 2)', answer: A.storySkipped, next: findNode }]);
    const checkNode = t.node([{ match: { action: 'step', goal: 'verify_source' }, say: 'Check the story against its source (Question 1)', answer: A.storyChecked, next: skipNode }]);
    const start = t.node([{ match: { action: 'open', entry: { kind: 'item' } }, say: 'Investigate this', answer: A.storyOpen, next: checkNode }]);
    trees.story = { start, nodes: t.nodes, leaves: leaves.count };
  }
  A.walks = trees;
  return A;
}

// ── the rows ──────────────────────────────────────────────────────────────────────

describe('the five questions\' client fixtures are the server\'s answers, switch on (B7b Fixtures)', () => {
  it('questionsAnswers.json equals what the server\'s own functions compose today', () => {
    const fresh = JSON.parse(JSON.stringify(composeWalks()));
    if (process.env.GENERATE_SR_QUESTIONS_FIXTURES === '1') writeFileSync(OUT, `${JSON.stringify(fresh)}\n`);
    expect(JSON.parse(readFileSync(OUT, 'utf8'))).toEqual(fresh);
  });

  it('the own-words walk holds what the rows rely on, state by state', () => {
    const A = composeWalks();
    const t = (k) => A[k].body.thesis;
    const qs = (k) => Object.fromEntries(t(k).questions.map((q) => [q.id, q]));
    // a fresh own-words investigation: every question open, the claim check suggested
    expect(t('ownOpen').questions.map((q) => `${q.id}:${q.state}:${q.missing.map((m) => m.code).join('+')}`)).toEqual([
      'real:open:not_checked', 'who:open:segment_or_names', 'why:open:reasons', 'breaks:open:point_against+wrong_if', 'know:open:time_frame',
    ]);
    expect(t('ownOpen').nextQuestion).toBe('real');
    expect(t('ownOpen').choices.research.map((g) => `${g.goal}:${g.question}`)).toEqual(['verify_source:real', 'map_segments:who', 'direction:null']);
    expect(A.ownOpen.body.session).not.toHaveProperty('question');
    expect(A.ownOpen.body.session.universe).toBe('research');
    // the question action's three answers
    expect(A.ownProposed.body.question).toMatchObject({ by: 'partner_proposed', text: RECORDED('b7a.question').question });
    expect(A.ownEdited.body.question).toMatchObject({ by: 'player_wrote', text: SAMPLE_QUESTION });
    expect(A.proposeLimited.body.question).toBeNull();
    expect(A.setRefused).toMatchObject({ status: 400, body: { error: 'invalid_working_question', message: 'A question is 1 to 140 characters.' } });
    // the claim check that finds nothing: real partly, the next question who, the report empty
    expect(qs('ownCheckNone').real).toMatchObject({ state: 'partly', missing: [{ code: 'no_source_found' }], check: null });
    expect(t('ownCheckNone').nextQuestion).toBe('who');
    expect(t('ownCheckNone').choices.research.map((g) => g.goal)).toContain('verify_source'); // C7 R-5: still on offer
    const noneReport = A.ownCheckNone.body.session.exchanges.at(-1).report;
    expect(noneReport).toEqual({ question: 'real', added: { findings: 0, sourceBacked: 0, leadFindingId: null }, landed: [] });
    // the one that finds a source: real answered with its lead; the report's lead is that finding
    expect(qs('ownCheckFound').real.state).toBe('answered');
    const foundReport = A.ownCheckFound.body.session.exchanges.at(-1).report;
    expect(foundReport).toMatchObject({ question: 'real', added: { findings: 2, sourceBacked: 2 }, landed: [{ code: 'theme_suggestion' }] });
    expect(qs('ownCheckFound').real.check.lead).toBe(foundReport.added.leadFindingId);
    expect(A.ownCheckFound.body.record.findings.find((f) => f.findingId === foundReport.added.leadFindingId).status).toBe('verified');
    // the map, the segment, the names (a research company), the why, its confirm, the point against
    expect(A.ownMap.body.session.exchanges.at(-1).report.landed.map((l) => l.code)).toEqual(['segment_map', 'pick']);
    expect(qs('ownMap').who).toMatchObject({ state: 'partly', missing: [{ code: 'segment_or_names' }] });
    expect(qs('ownNames').who).toMatchObject({ state: 'partly', missing: [{ code: 'names' }] });
    expect(A.ownNames.body.companies.supported).toEqual([expect.objectContaining({ symbol: 'GLW', eligibility: 'research' })]);
    expect(A.ownNames.body.companies.leads.map((l) => l.name)).toContain('Vessa Fiberworks');
    expect(qs('ownNamed').who.state).toBe('answered');
    expect(qs('ownWhy').why).toMatchObject({ state: 'partly', missing: [{ code: 'confirm_why' }] });
    expect(t('ownWhy').nextQuestion).toBe('why');
    expect(qs('ownWhyConfirmed').why.state).toBe('answered');
    expect(qs('ownWhyConfirmed').breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }, { code: 'wrong_if' }] });
    expect(t('ownWhyConfirmed').choices.research.map((g) => `${g.goal}:${g.question}`)).toContain('find_against:breaks');
    expect(t('ownWhyConfirmed').nextQuestion).toBe('breaks');
    expect(A.ownAgainst.body.session.exchanges.at(-1).report.landed.map((l) => l.code)).toEqual(['point_against', 'wrong_if_options', 'pick']);
    expect(t('ownAgainst').parts.why.against).toMatchObject({ text: AGAINST.against.text });
    expect(qs('ownAgainst').breaks).toMatchObject({ state: 'partly', missing: [{ code: 'wrong_if' }] });
    expect(qs('ownWrongIf').breaks.state).toBe('answered');
    expect(qs('ownWrongIf').know).toMatchObject({ state: 'partly', checkpoint: { kind: 'next_results', symbols: ['GLW'] } });
    expect(t('ownTimeFrame')).toMatchObject({ ready: true, saveIssue: null, answered: 5, nextQuestion: null });
    expect(A.ownGetSaved.body.session.adoption).toBeTruthy();
    expect(A.ownGetSaved.body.thesis.questions).toHaveLength(5);
    // K-1 on the ready card: the price line answers no question
    expect(t('ownPriceLine')).toMatchObject({ answered: 5, nextQuestion: null });
    // C7 R-6: the why cleared by itself keeps the point against on an unset why; breaks names it missing
    expect(t('getWhyClearedKeptAgainst').parts.why).toMatchObject({ state: 'unset', against: { text: AGAINST.against.text } });
    expect(Object.fromEntries(t('getWhyClearedKeptAgainst').questions.map((q) => [q.id, q])).breaks.missing.map((m) => m.code)).toContain('point_against');
    // concluded with a proposal and an asked pick still on the card: nothing on offer
    expect(t('getConcludedWithProposal')).toMatchObject({ parts: { why: { state: 'suggested' } }, choices: { research: [], free: [] } });
    expect(t('getConcludedWithPick').pick).toMatchObject({ part: 'timeFrame', asked: true });
    expect(A.getConcludedWithPick.body.record.state).toBe('completed');
    // a pick: no finding, so the report has no lead — only what landed
    expect(A.ownPickTimeFrame.body.session.exchanges.at(-1).report).toEqual({ question: 'know', added: { findings: 0, sourceBacked: 0, leadFindingId: null }, landed: [{ code: 'pick', part: 'timeFrame' }] });
  });

  it('the story walk and every other state hold what their rows rely on', () => {
    const A = composeWalks();
    const t = (k) => A[k].body.thesis;
    const qs = (k) => Object.fromEntries(t(k).questions.map((q) => [q.id, q]));
    expect(t('storyOpen').choices.research.map((g) => `${g.goal}:${g.question}`)).toEqual(['verify_source:real', 'direction:null']);
    expect(t('storyOpen').nextQuestion).toBe('real');
    expect(qs('storyChecked').real.state).toBe('answered');
    expect(t('storySkipped').parts.segment).toMatchObject({ state: 'set', skipped: true });
    expect(qs('storyWhyConfirmed').breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }, { code: 'wrong_if' }] });
    expect(t('storyTimeFrame')).toMatchObject({ ready: true, saveIssue: null, answered: 4 });
    expect(qs('storyTimeFrame').breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }] });
    // the states
    expect(t('getCheckOutOfSteps').choices.research).toEqual([]);
    expect(qs('getCheckOutOfSteps').real).toMatchObject({ state: 'open', missing: [{ code: 'not_checked' }] });
    expect(qs('getStaleSegment').who).toMatchObject({ state: 'partly', missing: [{ code: 'segment_stale' }] });
    expect(t('getStaleSegment').ready).toBe(false);
    expect(qs('getStaleWhy').why.state).toBe('partly');
    expect(qs('getIncompleteWhy').why).toMatchObject({ state: 'partly', missing: [{ code: 'reason_for', symbols: ['AMD'] }] });
    expect(A.noAgainst.body.session.exchanges.at(-1).text).toMatch(/^No point against could go on the card this step\./);
    expect(qs('noAgainst').breaks.missing.map((m) => m.code)).toContain('point_against');
    expect(A.directionNothing.body.session.exchanges.at(-1).report).toMatchObject({ question: null, landed: [] });
    expect(A.directionNothing.body.session.exchanges.at(-2)).toMatchObject({ who: 'player', kind: 'direction' });
    for (const [k, a] of Object.entries(A.notReady)) expect(a.body.blockers.length, k).toBeGreaterThan(0);
    expect(A.notReady.staleWhy.body.blockers).toEqual([{ part: 'why', state: 'stale' }]);
  });

  it('the walks as trees: every tap a person will try is answered, every path ends saved, and a route plays each', () => {
    const A = composeWalks();
    for (const [name, W] of Object.entries(A.walks)) {
      const leaves = (id) => (W.nodes[id].accepts.length === 0 ? (expect(W.nodes[id].get.body.session.adoption).toBeTruthy(), 1) : W.nodes[id].accepts.reduce((s, a) => s + leaves(a.next), 0));
      expect(leaves(W.start), name).toBeGreaterThanOrEqual(W.leaves);
    }
    // the own-words walk, as the client sends it: open, the proposal, the edit, two checks, …, the save
    const route = walkRouteOf(A.walks.own);
    const send = (key, body) => { const a = route({ key, body: key === 'get' ? null : { action: key, ...body } }); if (a.status !== 200) throw new Error(a.body.message); return a; };
    let th = send('open', { entry: { kind: 'observation', observation: OBS }, requestId: 'r' }).body.thesis;
    send('question', { sessionId: 's', mode: 'propose' });
    send('question', { sessionId: 's', mode: 'set', text: `  ${SAMPLE_QUESTION} ` });
    th = send('step', { goal: 'verify_source' }).body.thesis;
    th = send('step', { goal: 'verify_source' }).body.thesis;
    th = send('step', { goal: 'map_segments' }).body.thesis;
    th = send('card', cardMatch(valueChoicesOf(th, 'segment').find((c) => c.op === 'confirm'))).body.thesis;
    th = send('step', { goal: 'find_names' }).body.thesis;
    th = send('card', cardMatch(th.choices.free.find((c) => c.op === 'confirm' && c.part === 'names'))).body.thesis;
    th = send('step', { goal: 'build_why' }).body.thesis;
    th = send('card', { op: 'confirm', part: 'why' }).body.thesis;
    th = send('step', { goal: 'find_against' }).body.thesis;
    th = send('card', cardMatch(valueChoicesOf(th, 'wrongIf')[0])).body.thesis;
    th = send('card', cardMatch(valueChoicesOf(th, 'timeFrame')[0])).body.thesis;
    expect(th.ready).toBe(true);
    send('adopt', { rev: th.rev });
    expect(send('get').body.session.adoption).toBeTruthy();
    // a tap the walk does not cover answers a line naming the taps it does
    const other = walkRouteOf(A.walks.own);
    other({ key: 'open', body: { action: 'open', entry: { kind: 'observation', observation: OBS } } });
    const off = other({ key: 'step', body: { action: 'step', goal: 'map_segments' } });
    expect(off.status).toBe(400);
    expect(off.body.message).toContain('the proposed question');
  });
});
