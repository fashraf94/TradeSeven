// api/_utils/ideaEvents/model.test.js
//
// The event record's entry (beta task 2.2, session 1; Phase 0 Q1 to Q8 as accepted, rulings Q-A to Q-H, section 3): its
// id and order, its kinds and their detail, each writer's entries built from real form changes (the form's own
// functions, never a form by hand where the form can make it), the internal tags, what a player may read, and no
// `undefined` anywhere. Pure: no store, no clock, no network. Every sentence below is made up for these rows.
// Session 2 (rulings of 17 Dec 2026, ruling 1): a read that failed or made no call is written by code, with its reason
// and its own line; the rows on the read say which expectations moved.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EVENT_SCHEMA_ID, IDEA_EVENTS_COLLECTION, EVENT_KINDS, EVENT_BY, RESERVED_EVENT_BY, STEP_KINDS, PASS_OF_KIND, EVENT_DETAIL_SHAPES,
  RESERVED_EVENT_KINDS, RESERVED_VARIANT_FIELD, EVENT_ID_VARIANT_FIELD, detailFits, eventIdOf, seqOf, eventOrder, promptTagOf, runOf, removedOf, workOf, entryOf, summaryWithLabelOf, formEndOf,
  openedEventsOf, readEventsOf, stepEventsOf, failedStepEventsOf, planFollowedEventOf, planStoppedEventOf, playerViewOf,
  formsOpenedEventOf, researchChoiceEventOf, checkEventsOf, updateMarkedEventOf, updateAnsweredEventOf,
} from './model.js';
import * as WORDS from './words.js';
import { formsOpenedLineOf, researchChoseLineOf } from '../directionPlans/lines.js';
import {
  readFormInput, openingFormOf, awaitingReadOf, formReadOf, checkFormTurn, settleFormStep, failedFormStep, chooseIn, labelOf, NOT_RESEARCHED,
} from '../sharedResearch/form.js';
import { formRouteOf, threwRouteOf } from '../sharedResearch/formRoute.js';
import { buildFormSystemPrompt, buildFormReadSystemPrompt } from '../sharedResearch/formPrompt.js';
import { BASELINE, methodRefOf } from '../sharedResearch/method.js';
import { PRICES_AS_OF } from '../sharedResearch/modelTurn.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../sharedResearch/sessionUniverse.js';
import { GAME_COMPANY_NAMES } from '../sharedResearch/gameCompanyNames.js';
import { FINDING_ID_PREFIX } from '../researchRecords/model.js';
import { planOf, stoppedPlanOf } from '../ideaPlans/model.js';
import { formDocs, formOf, sessionIdOf, FORM_DONE_AT } from '../ideaPlans/__fixtures__/planForms.js';
import {
  FORM_FIELDS, FORM_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_AREA_WORDS_VERSION, FORM_SEARCHES_MAX, FORM_FAILED_STEPS_MAX,
} from '../../../src/constants/sharedResearch.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const universe = gameUniverse;
const names = { ...GAME_COMPANY_NAMES };
const UID = 'player-one';
const SID = sessionIdOf(41);
const RWID = `sr_${SID}`;
const T = (s) => `2026-12-16T15:00:${String(s).padStart(2, '0')}.000Z`;
const TODAY = '2026-12-16';
let minted = 0;
const mint = () => { minted += 1; return `${FINDING_ID_PREFIX}00000000-0000-4000-8000-${String(minted).padStart(12, '0')}`; };
const url = (n) => `https://news${n}.example.com/story-${n}`;
const item = (index) => ({ index, url: url(index), host: `news${index}.example.com`, title: `Story ${index}`, highlights: [`Highlight ${index}`], publishedDate: '2026-12-01T00:00:00.000Z' });
/** A stored form session, as the transaction reads it (session.js isOwnedSession reads its status). */
const sessionOf = (form, sessionId = SID) => ({ sessionId, userId: UID, researchWorkId: `sr_${sessionId}`, status: 'open', form });

// ── forms, by the form's own functions ──────────────────────────────────────

const OBS = 'Data centers are running short of power.';
const wordsForm = (text = OBS) => awaitingReadOf(openingFormOf({ text, input: readFormInput(text, { universe }), universe, names, nowIso: T(0) }));
const tickerForm = () => openingFormOf({ text: 'DE', input: readFormInput('DE', { universe }), universe, names, nowIso: T(0) });
const readTurn = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'How I read it.', ...extra } });
const readOf = (form, turn) => formReadOf(form, { ...formRouteOf({ sentence: form.input.text, turn, universe }), stepId: 'read-1', calls: 1, costUsd: 0.002, elapsedMs: 700, at: T(1) }, { names, nowIso: T(1) });
const ctxOf = (form, items = [item(1)]) => ({
  form, observation: form.input.text, record: { findings: [] }, items, readAt: T(2), session: { exchanges: [] }, partnerExchangeId: 'pe-1', nowIso: T(2),
  todayEt: TODAY, mintFindingId: mint, universe, names, partnerName: null,
});
const eatonLink = { tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
const eaton = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' };
const findOut = (over = {}) => ({
  flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend, not one event.' },
  findings: [eatonLink], candidates: [eaton], context: [], plain: 'Data centers are buying more power gear.', ...over,
});
const emptyFill = { findings: [], question: null, fact: null, wrongIf: null, peers: [], whatToCheck: null, plain: 'Nothing new was found.' };
const stepOf = (kind, at, over = {}) => ({ stepId: `step-${kind}`, pass: PASS_OF_KIND[kind], kind, searched: kind !== 'retry', calls: 1, costUsd: 0.03, elapsedMs: 9000, at, ...over });
/** One step to its end on the form, as recordStep stores it: checkFormTurn, then settleFormStep. */
function stepped(form, kind, output, at) {
  const r = checkFormTurn(kind, output, ctxOf(form));
  if (!r.ok) throw new Error(`the ${kind} row's answer failed: ${r.rule}`);
  const after = settleFormStep(r.form, { close: null, earnings: { ok: true, dates: {} }, todayEt: TODAY, step: stepOf(kind, at), findingsById: new Map(r.findings.map((f) => [f.findingId, f])), nowIso: at });
  return { r, after };
}
const TURN = { ok: true, model: 'model-sentinel-1', costUsd: 0.01234567891, usage: { input: 1200, output: 340 }, attempts: 2, elapsedMs: 4321.4 };
const TALLY = { calls: 1, costDollars: 0.005, elapsedMs: 812.6 };

/** The forms of one idea, from its read to its choice (the order row reads them as one history). */
function ideaHistory() {
  const opened = wordsForm();
  const read = readOf(opened, readTurn('idea'));
  const find = stepped(read, 'find', findOut(), T(3));
  const failed = failedFormStep(find.after, { step: stepOf('fill', T(4), { stepId: 'step-fill-1', searched: true }), nowIso: T(4) });
  const chosen = chooseIn(failed, { agent: true }, { universe, names });
  if (!chosen.ok) throw new Error(`the history's choice failed: ${chosen.reason}`);
  const fill = stepped(chosen.form, 'fill', emptyFill, T(5));
  return { opened, read, find, failed, chosen: chosen.form, fill };
}

/** The idea history's entries, one session, each step as its writer would build it (the order row reads these). */
function historyEntries(h = ideaHistory()) {
  return [
    ...openedEventsOf({ userId: UID, session: sessionOf(h.opened), at: T(0) }),
    ...readEventsOf({ userId: UID, session: sessionOf(h.opened), after: h.read, stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN, elapsedMs: 700 }),
    ...stepEventsOf({ userId: UID, session: sessionOf(h.read), after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'data center power gear suppliers', checked: h.find.r }),
    ...failedStepEventsOf({ userId: UID, session: sessionOf(h.find.after), after: h.failed, kind: 'fill', stepId: 'step-fill-1', attempt: T(4), at: T(4), reason: 'timeout', turn: null, retrieval: TALLY, query: 'Eaton orders' }),
    ...stepEventsOf({ userId: UID, session: sessionOf(h.failed), after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), turn: TURN, retrieval: TALLY, checked: h.fill.r }),
  ];
}

/**
 * A find step that takes things out, as checkFormTurn returns it: a sentence, two names, a finding the step's checks
 * drop (one citing a search item, one citing none) and a link refused with no finding (review EVR-D1).
 */
function removingFind() {
  const read = readOf(wordsForm(), readTurn('idea'));
  const bad = { tempId: 't2', kind: 'coverage', fact: 'You should buy Eaton now.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
  const uncited = { tempId: 't3', kind: 'coverage', fact: 'Eaton is growing.', symbol: 'ETN', company: 'Eaton', item: 9, date: null };
  const vernova = { name: 'GE Vernova', symbol: 'GEV', role: 'Supplier', sells: 'GE Vernova sells turbines to data center builders.', ifRight: 'gains', link: null };
  const find = stepped(read, 'find', findOut({
    flow: { payers: [{ name: 'Buy Nvidia now', symbol: null }], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }] },
    findings: [eatonLink, bad, uncited], candidates: [{ ...eaton, sells: `${eaton.sells} You should buy Eaton now.` }, vernova],
    context: [{ name: 'Nvidia (strong buy)', symbol: null, why: 'It buys power gear.' }],
    plain: 'Data centers are buying more power gear. You should buy Eaton now.',
  }), T(3));
  return { read, find };
}

/**
 * Every writer's entries on every path this file builds, each history in a session of its own: the no-undefined walk
 * and the leak rows read them all (rulings section 3, item 2; review EVR-D1).
 */
function everyEntry() {
  const h = ideaHistory();
  const sid = (n) => sessionIdOf(n);
  const out = [...historyEntries(h)];
  // the other ways a form opens, reads and ends
  out.push(...openedEventsOf({ userId: UID, session: sessionOf(tickerForm(), sid(43)), at: T(0) }));
  out.push(...readEventsOf({ userId: UID, session: sessionOf(h.opened, sid(44)), after: readOf(h.opened, readTurn('none', { noneKind: 'market_view' })), stepId: 'read-1', attempt: T(1), at: T(1) }));
  const area = wordsForm('I like AI stocks. How can we play them?');
  out.push(...readEventsOf({ userId: UID, session: sessionOf(area, sid(45)), after: readOf(area, readTurn('direction', { area: 'AI chips and servers' })), stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN }));
  const deere = wordsForm('Deere keeps making tractors for farmers');
  out.push(...readEventsOf({ userId: UID, session: sessionOf(deere, sid(46)), after: readOf(deere, readTurn('one_company', { company: { name: 'Deere', symbol: 'DE' } })), stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN }));
  out.push(...failedStepEventsOf({ userId: UID, session: sessionOf(h.opened, sid(47)), after: null, kind: 'read', stepId: 'read-1', attempt: T(1), at: T(1), reason: 'persist_failed', turn: null }));
  // a read that made no call (session 2, ruling 1): written by code, with its reason
  const unread = wordsForm();
  out.push(...readEventsOf({ userId: UID, session: sessionOf(unread, sid(59)), after: readOf(unread, null), stepId: 'read-1', attempt: T(1), at: T(1) }));
  // a step that takes things out, and one that fails after its checks with what they took out
  const rf = removingFind();
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(rf.read, sid(48)), after: rf.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'switchgear suppliers', checked: rf.find.r }));
  out.push(...failedStepEventsOf({ userId: UID, session: sessionOf(rf.read, sid(49)), after: rf.read, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'persist_failed', turn: TURN, retrieval: TALLY, query: 'switchgear suppliers', checked: rf.find.r }));
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(rf.find.after, sid(50)), after: rf.find.after, kind: 'link', stepId: 'step-link', attempt: T(4), at: T(4), turn: TURN, retrieval: TALLY, checked: { removedSentences: [], linkChecks: [] } }));
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(rf.read, sid(51)), after: rf.find.after, kind: 'area', stepId: 'step-area', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, checked: rf.find.r }));
  // a refused question that is not text: its entry has no text (review EVR-A1)
  const q = stepped(h.chosen, 'fill', { ...emptyFill, question: 42 }, T(5));
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(h.failed, sid(52)), after: q.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), turn: TURN, retrieval: TALLY, checked: q.r }));
  // a player's own pick, and one from the context list
  for (const [n, symbol] of [[53, 'ETN'], [54, 'GEV']]) {
    const base = n === 54 ? { ...h.failed, context: [...h.failed.context, { symbol: 'GEV', name: 'GE Vernova', reason: 'payer' }] } : h.failed;
    const fill = stepped(chooseIn(base, { symbol }, { universe, names }).form, 'fill', emptyFill, T(5));
    out.push(...stepEventsOf({ userId: UID, session: sessionOf(base, sid(n)), after: fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: fill.r }));
  }
  // the ends: complete, incomplete (a retry with no search), and the two stopped ends
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(tickerForm(), sid(55)), after: formOf('complete').form, kind: 'fill', stepId: 'step-fill', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } }));
  out.push(...stepEventsOf({ userId: UID, session: sessionOf(tickerForm(), sid(56)), after: formOf('incomplete').form, kind: 'retry', stepId: 'step-retry', attempt: T(6), at: T(6), turn: TURN, checked: { removedSentences: [], linkChecks: [] } }));
  let worn = readOf(wordsForm(), readTurn('idea'));
  for (let i = 1; i < FORM_FAILED_STEPS_MAX; i += 1) worn = failedFormStep(worn, { step: stepOf('find', T(2), { searched: false }), nowIso: T(2) });
  out.push(...failedStepEventsOf({ userId: UID, session: sessionOf(worn, sid(57)), after: failedFormStep(worn, { step: stepOf('find', T(3), { searched: false }), nowIso: T(3) }), kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout' }));
  const short = { ...readOf(wordsForm(), readTurn('idea')), searches: FORM_SEARCHES_MAX - 1 };
  out.push(...failedStepEventsOf({ userId: UID, session: sessionOf(short, sid(58)), after: failedFormStep(short, { step: stepOf('find', T(3), { searched: true }), nowIso: T(3) }), kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout', retrieval: TALLY }));
  // a run's forms (plans from a direction, session 2): a direction's plans opened, by code; an idea's stock, the research's
  out.push(formsOpenedEventOf({ userId: UID, session: sessionOf(h.chosen, sid(60)), at: T(6), index: 1, found: 3, opened: 2, leftOut: 1, summary: formsOpenedLineOf({ opened: 2, leftOut: 1 }) }));
  out.push(researchChoiceEventOf({ userId: UID, session: sessionOf(agentChose(h.chosen), sid(61)), at: T(6), lineOf: researchChoseLineOf }));
  // the plan
  const { plan } = planOf({ ...planDocs(), userId: UID, nowIso: FORM_DONE_AT });
  out.push(planFollowedEventOf({ userId: UID, plan, at: FORM_DONE_AT }), planStoppedEventOf({ userId: UID, plan: stoppedPlanOf(plan, { nowIso: T(9) }), at: T(9) }));
  // the nightly check's two (beta task 3.2, session 2), with and without an entry added to what we know
  out.push(...checkEventsOf({ ...CHECK, userId: UID, plan, knownAdded: { symbol: plan.choice.symbol, kind: 'fact' } }), ...checkEventsOf({ ...CHECK, userId: UID, plan, checkId: 'b'.repeat(64) }));
  // the player's answers to an update (beta task 3.3, the update panel): the two marks, and the three answers
  const update = updateOfPlan(plan);
  for (const mark of ['useful', 'not_useful']) out.push(updateMarkedEventOf({ userId: UID, plan, at: T(9), update: { ...update, updateId: `${mark === 'useful' ? 'd' : 'e'}`.repeat(64) }, mark, summary: 'A mark was given.' }));
  for (const answer of ['keep', 'check_again', 'stop']) out.push(updateAnsweredEventOf({ userId: UID, plan, at: T(9), update, answer, rank: answer === 'stop' ? 1 : 0, summary: 'An answer was given.' }));
  return out;
}
/** An update of the plan, as the check stores it: the fields an answer's entry reads. */
const updateOfPlan = (plan, over = {}) => ({ updateId: 'c'.repeat(64), planId: plan.planId, userId: UID, at: T(8), result: 'quiet', wokenBy: ['check_date', 'unusual_move'], ...over });
/** One night's check, as planChecks/store.js hands it: its id, the night's close, what woke it and its result. */
const CHECK = {
  at: T(9), checkId: 'a'.repeat(64), nightCloseIso: '2026-12-16T21:00:00.000Z', woke: 'check_date+unusual_move', outcome: 'quiet',
  lines: { checkRan: 'A check ran.', knownEntryAdded: 'A new item was added to what we know.' },
};
/** A form whose stock the agent chose with no tap, as a run's fan-out writes it. */
function agentChose(form) {
  return { ...form, choice: { ...form.choice, by: 'agent', fromContext: false } };
}
function planDocs(kind = 'complete') {
  const docs = formDocs({ sessionId: SID, userId: UID, kind });
  return { session: docs[`sharedResearchSessions/${SID}`], record: docs[`researchWork/${RWID}`] };
}
const undefinedPathsOf = (value) => {
  const at = [];
  const walk = (v, where) => {
    if (v === undefined) { at.push(where); return; }
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i += 1) walk(v[i], `${where}[${i}]`); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`);
  };
  walk(value, '$');
  return at;
};

// ── the id and the order ────────────────────────────────────────────────────

describe('the entry id: derived from what makes the entry one, never minted (Phase 0 Q5)', () => {
  const id = { sessionId: SID, kind: 'step_ran', stepId: 'step-1', attempt: T(3) };
  it('a SHA-256 in hex, the same on every rebuild (a retried transaction rebuilds the same id)', () => {
    expect(eventIdOf(id)).toMatch(/^[0-9a-f]{64}$/);
    expect(eventIdOf({ ...id })).toBe(eventIdOf(id));
    expect(eventIdOf(id)).toBe(createHash('sha256').update(JSON.stringify([EVENT_SCHEMA_ID, SID, 'step_ran', 'step-1', T(3)])).digest('hex'));
  });
  it.each([['sessionId', sessionIdOf(42)], ['kind', 'read_ran'], ['stepId', 'step-2'], ['attempt', T(4)], ['attempt', null]])('a different %s is a different entry', (k, v) => {
    expect(eventIdOf({ ...id, [k]: v })).not.toBe(eventIdOf(id));
  });
  // beta task 3.3 (the update panel): a kind one step can hold several entries of takes one more part in its id
  it('a variant is part of the id only when there is one: every id made before it existed is made the same today', () => {
    const four = createHash('sha256').update(JSON.stringify([EVENT_SCHEMA_ID, SID, 'step_ran', 'step-1', T(3)])).digest('hex');
    expect(eventIdOf(id)).toBe(four);
    expect(eventIdOf({ ...id, variant: null })).toBe(four);
    expect(eventIdOf({ ...id, variant: undefined })).toBe(four);
    // with one: the same four parts and the variant after them
    expect(eventIdOf({ ...id, variant: 'keep' })).toBe(createHash('sha256').update(JSON.stringify([EVENT_SCHEMA_ID, SID, 'step_ran', 'step-1', T(3), 'keep'])).digest('hex'));
    expect(eventIdOf({ ...id, variant: 'keep' })).not.toBe(four);
    expect(eventIdOf({ ...id, variant: 'keep' })).not.toBe(eventIdOf({ ...id, variant: 'stop' }));
  });
  it('only an answer to an update takes one: every other kind\'s entry has the id of its four parts', () => {
    expect(EVENT_ID_VARIANT_FIELD).toEqual({ update_answered: 'answer' });
    expect(Object.isFrozen(EVENT_ID_VARIANT_FIELD)).toBe(true);
    const entries = everyEntry();
    // a kind with no step, a kind with a step, and the mark (which is once for an update): the four parts alone
    const stopped = entries.find((e) => e.kind === 'plan_stopped');
    expect(stopped.entryId).toBe(eventIdOf({ sessionId: stopped.sessionId, kind: 'plan_stopped' }));
    const ran = entries.find((e) => e.kind === 'check_ran');
    expect(ran.entryId).toBe(eventIdOf({ sessionId: ran.sessionId, kind: 'check_ran', stepId: ran.stepId, attempt: CHECK.nightCloseIso }));
    for (const e of entries.filter((x) => x.kind === 'player_marked')) expect(e.entryId).toBe(eventIdOf({ sessionId: e.sessionId, kind: 'player_marked', stepId: e.stepId, attempt: T(8) }));
    // an answer: the four parts and the answer
    const answers = entries.filter((x) => x.kind === 'update_answered');
    expect(answers.map((e) => e.detail.answer)).toEqual(['keep', 'check_again', 'stop']);
    for (const e of answers) {
      expect(e.entryId).toBe(eventIdOf({ sessionId: e.sessionId, kind: e.kind, stepId: e.stepId, attempt: T(8), variant: e.detail.answer }));
      expect(e.entryId).not.toBe(eventIdOf({ sessionId: e.sessionId, kind: e.kind, stepId: e.stepId, attempt: T(8) }));
    }
    expect(new Set(answers.map((e) => e.entryId)).size).toBe(3);
  });
  it('a step id run twice (a re-run after a failure) is two entries: the attempt is the step\'s start time', () => {
    const [first] = failedStepEventsOf({ userId: UID, session: sessionOf(wordsForm()), after: failedFormStep(wordsForm(), { step: stepOf('find', T(3)), nowIso: T(3) }), kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout' });
    const [again] = failedStepEventsOf({ userId: UID, session: sessionOf(wordsForm()), after: failedFormStep(wordsForm(), { step: stepOf('find', T(5)), nowIso: T(5) }), kind: 'find', stepId: 'step-find', attempt: T(5), at: T(5), reason: 'timeout' });
    expect(first.entryId).not.toBe(again.entryId);
  });
  it('the same step written again later (a retried transaction) keeps its id: the attempt, never the write time, makes it (review EVR-D2)', () => {
    const h = ideaHistory();
    const build = (at) => stepEventsOf({ userId: UID, session: sessionOf(h.read), after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at, checked: h.find.r });
    const [now] = build(T(3));
    const [later] = build(T(7));
    expect(later.at).not.toBe(now.at);
    expect(later.entryId).toBe(now.entryId);
    const opened = (at) => openedEventsOf({ userId: UID, session: sessionOf(h.opened), at })[0].entryId;
    expect(opened(T(7))).toBe(opened(T(0)));
  });
});

describe('the order: time × 10 + rank, the entry id breaking a tie (ruling Q-G)', () => {
  it('seq is the time in milliseconds times ten, plus the rank', () => {
    expect(seqOf(T(3), 0)).toBe(Date.parse(T(3)) * 10);
    expect(seqOf(T(3), 9)).toBe(Date.parse(T(3)) * 10 + 9);
    expect(seqOf(T(3), 9)).toBeLessThan(seqOf('2026-12-16T15:00:03.001Z', 0)); // a rank never passes the next millisecond
    expect(Number.isSafeInteger(seqOf('2099-12-31T23:59:59.999Z', 9))).toBe(true);
  });
  it.each([[-1], [10], [1.5], [null]])('a rank of %s is refused', (rank) => {
    expect(() => seqOf(T(3), rank)).toThrow(TypeError);
  });
  it.each([['2026-12-16'], ['2026-12-16T15:00:03Z'], ['not a time'], [null]])('a time that is not the server\'s ISO form (%s) is refused', (at) => {
    expect(() => seqOf(at, 0)).toThrow(TypeError);
  });
  it('the reader\'s order: by seq, then by entry id', () => {
    const a = { seq: 20, entryId: 'b' };
    const b = { seq: 10, entryId: 'z' };
    const c = { seq: 20, entryId: 'a' };
    expect([a, b, c].sort(eventOrder)).toEqual([b, c, a]);
  });
  it('one transaction\'s entries, in rank order: the thing that happened, then the choice, then the end', () => {
    const ticker = openedEventsOf({ userId: UID, session: sessionOf(tickerForm()), at: T(0) });
    expect(ticker.map((e) => [e.kind, e.seq - Date.parse(T(0)) * 10])).toEqual([['form_opened', 0], ['stock_chosen', 1]]);
    const none = readEventsOf({ userId: UID, session: sessionOf(wordsForm()), after: readOf(wordsForm(), readTurn('none', { noneKind: 'too_loose' })), stepId: 'read-1', attempt: T(1), at: T(1) });
    expect(none.map((e) => [e.kind, e.seq - Date.parse(T(1)) * 10])).toEqual([['read_ran', 0], ['form_ended', 1]]);
    // the first pass-2 step: the player's choice came first, as the step began (review EVR-B1)
    const h = ideaHistory();
    const fill = stepEventsOf({ userId: UID, session: sessionOf(h.failed), after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: h.fill.r });
    expect(fill.map((e) => [e.kind, e.seq - Date.parse(T(5)) * 10])).toEqual([['stock_chosen', 0], ['step_ran', 1]]);
  });
  it('one idea\'s history, read back from any order, is in the order it happened, and the step numbers agree (Q-G; review EVR-D3)', () => {
    const entries = historyEntries();
    expect(new Set(entries.map((e) => e.entryId)).size).toBe(entries.length); // one history: no id twice
    expect(new Set(entries.map((e) => e.sessionId))).toEqual(new Set([SID]));
    const happened = [['form_opened', null], ['read_ran', 0], ['step_ran', 1], ['step_ran', 1], ['stock_chosen', null], ['step_ran', 2]];
    for (const shuffled of [[...entries].reverse(), [entries[3], entries[5], entries[0], entries[2], entries[4], entries[1]]]) {
      const ordered = [...shuffled].sort(eventOrder);
      expect(ordered.map((e) => [e.kind, e.run ? e.run.stepNumber : null])).toEqual(happened);
      expect(ordered.map((e) => e.detail.failed ?? null)).toEqual([null, null, null, 'timeout', null, null]);
    }
  });
});

// ── the kinds ───────────────────────────────────────────────────────────────

describe('the kinds this task writes, and the kinds it reserves (ruling Q-H)', () => {
  // plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): one new kind, `forms_opened`, by code
  // the check on a followed plan, session 2 (the plan thread's ruling 17 of 22 Dec 2026): `check_ran` and
  // `known_entry_added` are opened, with their maker `monitor`
  // the update panel (beta task 3.3; the plan thread's rulings of 24 Dec 2026, answer 4): `player_marked` is opened, and
  // one new kind, `update_answered`, is added; both by the player
  it('twelve kinds, each with its detail shape; four makers, one more reserved', () => {
    expect(EVENT_KINDS).toEqual(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped', 'forms_opened', 'check_ran', 'known_entry_added', 'player_marked', 'update_answered']);
    expect(Object.keys(EVENT_DETAIL_SHAPES)).toEqual([...EVENT_KINDS]);
    expect(EVENT_BY).toEqual(['player', 'research', 'code', 'monitor']);
    expect(RESERVED_EVENT_BY).toEqual(['archetype']);
    expect(IDEA_EVENTS_COLLECTION).toBe('ideaEvents');
    expect(EVENT_SCHEMA_ID).toBe('fantasytrades.event/1');
    expect(STEP_KINDS.every((k) => Object.hasOwn(PASS_OF_KIND, k))).toBe(true);
  });
  // (until beta task 3.3 there were three, with four variants: `player_marked` and its two marks were among them)
  it('two reserved kinds with two variants, their detail shapes in code; none is a kind that is written', () => {
    expect(Object.keys(RESERVED_EVENT_KINDS)).toEqual(['update_shown', 'mark_earned']);
    expect(Object.keys(RESERVED_VARIANT_FIELD)).toEqual(Object.keys(RESERVED_EVENT_KINDS));
    const variants = Object.entries(RESERVED_VARIANT_FIELD).flatMap(([kind, field]) => (field ? RESERVED_EVENT_KINDS[kind][field].map((v) => `${kind}:${v}`) : [kind]));
    expect(variants).toEqual(['update_shown', 'mark_earned']);
    expect(Object.keys(RESERVED_EVENT_KINDS).filter((k) => EVENT_KINDS.includes(k))).toEqual([]);
  });
  it('the check\'s two kinds, opened as they were reserved: the same detail shapes, name for name', () => {
    // a check can be replayed: its detail points at its saved inputs and result
    expect(EVENT_DETAIL_SHAPES.check_ran).toEqual({ woke: 'text', outcome: ['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap'], checkId: 'id' });
    expect(EVENT_DETAIL_SHAPES.known_entry_added).toEqual({ symbol: 'text', known: ['fact', 'peer'] });
    // a mark a player gives names the same five results
    expect(EVENT_DETAIL_SHAPES.player_marked.outcome).toEqual(EVENT_DETAIL_SHAPES.check_ran.outcome);
  });
  it('the mark, opened as it was reserved: the same detail shape, name for name; and the answer beside it, the mark\'s field swapped for the answer', () => {
    expect(EVENT_DETAIL_SHAPES.player_marked).toEqual({ updateId: 'id', mark: ['useful', 'not_useful'], outcome: ['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap'], woke: 'text' });
    expect(EVENT_DETAIL_SHAPES.update_answered).toEqual({ updateId: 'id', answer: ['keep', 'check_again', 'stop'], outcome: ['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap'], woke: 'text' });
    // the update shown is still reserved (answer 4): writing it would put a write on a read
    expect(Object.hasOwn(RESERVED_EVENT_KINDS, 'update_shown')).toBe(true);
    expect(EVENT_KINDS).not.toContain('update_shown');
  });
  it.each(Object.entries(RESERVED_EVENT_KINDS))('%s cannot be built, even with a detail of its own shape', (kind, shape) => {
    const detail = Object.fromEntries(Object.entries(shape).map(([k, rule]) => [k, Array.isArray(rule) ? rule[0] : rule === 'id' ? 'u-1' : 'text']));
    expect(detailFits(shape, detail)).toBe(true);
    expect(() => entryOf({ kind, userId: UID, sessionId: SID, at: T(1), rank: 0, by: 'code', detail, summary: 'A line.' })).toThrow(/reserved/);
  });
  it('no line is written for a reserved kind: the words module holds the 22 lines only', () => {
    expect(Object.keys(WORDS).filter((k) => /check|update|marked|known|earned/i.test(k))).toEqual([]);
  });
});

describe('an entry is checked as it is built: a builder\'s mistake is a test failure, never a stored entry', () => {
  const ok = { kind: 'plan_stopped', userId: UID, sessionId: SID, at: T(1), rank: 0, by: 'player', detail: { planId: SID }, summary: 'A line.' };
  it('the good one builds, every field present', () => {
    expect(Object.keys(entryOf(ok))).toEqual(['schema', 'entryId', 'userId', 'at', 'seq', 'sessionId', 'researchWorkId', 'stepId', 'kind', 'by', 'detail', 'summary', 'run', 'removed', 'work']);
  });
  it.each([
    ['an unknown kind', { kind: 'form_closed' }],
    ['no player id', { userId: '' }],
    ['a session id with a slash', { sessionId: 'a/b' }],
    ['a reserved maker', { by: 'archetype' }],
    ['an unknown maker', { by: 'agent' }],
    ['a detail with a field more', { detail: { planId: SID, extra: 1 } }],
    ['a detail with a field less', { detail: {} }],
    ['a detail value off its list', { kind: 'form_opened', detail: { input: 'voice' } }],
    ['an open list that names no field', { kind: 'form_ended', by: 'code', detail: { end: 'complete', reason: null, open: ['score'] } }],
    ['an empty summary', { summary: '' }],
    ['a summary past 160 characters', { summary: 'x'.repeat(161) }],
    ['run tags on a plan entry', { run: runOf({ kind: 'read', stepNumber: 0 }) }],
    // moved by session 2 (ruling 1): a read's detail holds `failed` too, so this read is refused for its tags alone
    ['a read with no run tags', { kind: 'read_ran', by: 'research', detail: { route: 'idea', failed: null } }],
    ['a read with no `failed` (session 2, ruling 1)', { kind: 'read_ran', by: 'research', detail: { route: 'idea' }, run: runOf({ kind: 'read', stepNumber: 0 }) }],
    ['removed text on a plan entry', { removed: [] }],
    ['an attempt that is not a time', { attempt: 'twice' }],
    ['a step id with no attempt (a re-run would take the failed run\'s id; review EVR-B2)', { stepId: 'step-1' }],
    ['an attempt with no step id', { attempt: T(1) }],
  ])('%s is refused', (_, over) => {
    expect(() => entryOf({ ...ok, ...over })).toThrow(TypeError);
  });
  it('a builder refuses a session that is not the signed-in player\'s, and a plan that is not', () => {
    expect(() => openedEventsOf({ userId: 'player-two', session: sessionOf(wordsForm()), at: T(0) })).toThrow(/own/);
    // the owner check is session.js isOwnedSession, called: a session it would not read is refused (review EVR-B9)
    expect(() => openedEventsOf({ userId: UID, session: { ...sessionOf(wordsForm()), status: 'not-a-status' }, at: T(0) })).toThrow(/own/);
    const { plan } = planOf({ ...planDocs(), userId: UID, nowIso: FORM_DONE_AT });
    expect(() => planFollowedEventOf({ userId: 'player-two', plan, at: FORM_DONE_AT })).toThrow(/own/);
  });
});

// ── each writer's entries ───────────────────────────────────────────────────

describe('openOwnWords: form_opened, and the choice a ticker makes', () => {
  it('own words: one entry, by the player', () => {
    const [e, ...rest] = openedEventsOf({ userId: UID, session: sessionOf(wordsForm()), at: T(0) });
    expect(rest).toEqual([]);
    expect(e).toMatchObject({ kind: 'form_opened', by: 'player', detail: { input: 'words' }, summary: WORDS.OPENED_WORDS_LINE, stepId: null, run: null, removed: null, work: null });
    expect(e).toMatchObject({ userId: UID, sessionId: SID, researchWorkId: RWID, at: T(0), schema: EVENT_SCHEMA_ID });
  });
  it('a ticker: form_opened, then stock_chosen by its ticker', () => {
    const [opened, chosen] = openedEventsOf({ userId: UID, session: sessionOf(tickerForm()), at: T(0) });
    expect(opened).toMatchObject({ kind: 'form_opened', detail: { input: 'ticker' }, summary: 'You opened research on Deere & Company (DE).' });
    expect(chosen).toMatchObject({ kind: 'stock_chosen', by: 'player', detail: { symbol: 'DE', by: 'ticker', fromContext: false }, summary: 'You chose Deere & Company (DE) by its ticker.' });
  });
});

describe('recordRead: read_ran, with what the read decided', () => {
  const read = (turn, text = OBS) => {
    const before = wordsForm(text);
    const after = readOf(before, turn);
    return { after, entries: readEventsOf({ userId: UID, session: sessionOf(before), after, stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN, elapsedMs: 700 }) };
  };
  it('an idea: one entry, by the research, its run tags on it', () => {
    const { entries } = read(readTurn('idea'));
    expect(entries.map((e) => e.kind)).toEqual(['read_ran']);
    expect(entries[0]).toMatchObject({ by: 'research', detail: { route: 'idea' }, summary: WORDS.READ_IDEA_LINE, stepId: 'read-1', removed: null, work: null });
    // moved by session 2 (ruling 1): a read that ran carries `failed: null`, and is otherwise unchanged
    expect(entries[0].detail).toEqual({ route: 'idea', failed: null });
    expect(entries[0].run).toMatchObject({ stepNumber: 0, pass: null, prompt: { kind: 'read', list: null, wordsVersion: FORM_READ_WORDS_VERSION } });
  });
  // session 2, ruling 1 of 17 Dec 2026: a read that failed or made no call is told apart by the form's own route block
  // (formRoute.js `failed`), written by code, keeps the route the form took (an idea) and takes the failed read's line
  const failedRead = (turn, threw = false) => {
    const before = wordsForm();
    const route = threw ? threwRouteOf({ sentence: before.input.text, turn, universe }) : formRouteOf({ sentence: before.input.text, turn, universe });
    const after = formReadOf(before, { ...route, stepId: 'read-1', calls: turn ? 1 : 0, costUsd: 0, elapsedMs: 700, at: T(1) }, { names, nowIso: T(1) });
    return { after, entries: readEventsOf({ userId: UID, session: sessionOf(before), after, stepId: 'read-1', attempt: T(1), at: T(1), turn, elapsedMs: 700 }) };
  };
  it.each([
    ['no call made (no time left)', null, false, 'no_call'],
    ['the call failed', { ok: false, reason: 'model_error_529' }, false, 'model_error_529'],
    ['the call timed out', { ok: false, reason: 'aborted' }, false, 'aborted'],
    ['an answer code cannot read', { ok: true, output: null }, false, 'unparseable_output'],
    ['the route threw on the answer', readTurn('idea'), true, 'route_threw'],
  ])('a failed read, %s: by code, its reason, the failed read\'s line, the route the form took (ruling 1)', (_, turn, threw, reason) => {
    const { after, entries } = failedRead(turn, threw);
    expect(after.route).toMatchObject({ kind: 'idea', failed: reason });
    expect(entries.map((e) => e.kind)).toEqual(['read_ran']);
    expect(entries[0]).toMatchObject({ by: 'code', detail: { route: 'idea', failed: reason }, summary: WORDS.READ_FAILED_LINE });
    expect(entries[0].summary).toBe('The read of your words did not finish, so the research treats them as an idea.');
    expect(entries[0].run).toMatchObject({ stepNumber: 0, pass: null, prompt: { kind: 'read' } });
    // the player reads the reason as a code, beside the line
    expect(playerViewOf(entries[0])).toMatchObject({ by: 'code', detail: { route: 'idea', failed: reason }, summary: WORDS.READ_FAILED_LINE });
  });
  it('a read that ran is unchanged by ruling 1: by the research, the route\'s own line, `failed` null, on every route', () => {
    for (const [turn, text] of [[readTurn('idea'), OBS], [readTurn('direction', { area: 'AI chips and servers' }), 'I like AI stocks. How can we play them?'], [readTurn('one_company', { company: { name: 'Deere', symbol: 'DE' } }), 'Deere keeps making tractors for farmers'], [readTurn('none', { noneKind: 'market_view' }), OBS]]) {
      const { after, entries } = read(turn, text);
      expect(after.route.failed).toBeNull();
      expect(entries[0]).toMatchObject({ kind: 'read_ran', by: 'research', detail: { route: after.route.kind, failed: null } });
      expect(entries[0].summary).not.toBe(WORDS.READ_FAILED_LINE);
    }
  });
  it('an area', () => {
    const { after, entries } = read(readTurn('direction', { area: 'AI chips and servers' }), 'I like AI stocks. How can we play them?');
    expect(after.route.kind).toBe('direction');
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([['read_ran', WORDS.READ_DIRECTION_LINE]]);
  });
  it('one company: read_ran, then stock_chosen by the research (the player\'s words named it)', () => {
    const { after, entries } = read(readTurn('one_company', { company: { name: 'Deere', symbol: 'DE' } }), 'Deere keeps making tractors for farmers');
    expect(after.route.kind).toBe('one_company');
    expect(entries.map((e) => [e.kind, e.by, e.summary])).toEqual([
      ['read_ran', 'research', 'Your words were read as one company, Deere & Company (DE), so the research is on it.'],
      ['stock_chosen', 'research', 'Your words named Deere & Company (DE), so it is the chosen stock.'],
    ]);
    expect(entries[1].detail).toEqual({ symbol: 'DE', by: 'sentence', fromContext: false });
  });
  it('nothing to research: read_ran with the form\'s own line (called), then form_ended, every part open', () => {
    const { entries } = read(readTurn('none', { noneKind: 'market_view' }));
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([['read_ran', NOT_RESEARCHED], ['form_ended', WORDS.ENDED_NOTHING_RESEARCHED_LINE]]);
    expect(entries[1]).toMatchObject({ by: 'code', detail: { end: 'incomplete', reason: 'not_researchable', open: [...FORM_FIELDS] }, run: null });
  });
});

describe('recordStep: step_ran, then the choice it lands, then the end it makes', () => {
  it('a find step: its removals, its query and the links it checked, internal', () => {
    const h = ideaHistory();
    const [e, ...rest] = stepEventsOf({ userId: UID, session: sessionOf(h.read), after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'data center power gear suppliers', checked: h.find.r });
    expect(rest).toEqual([]); // pass 1 waits for the choice: the form runs on
    expect(e).toMatchObject({ kind: 'step_ran', by: 'research', detail: { kind: 'find', searched: true, failed: null, blocked: null }, summary: WORDS.STEP_FIND_LINE });
    expect(e.removed).toEqual(h.find.r.removedSentences);
    expect(e.work).toEqual({ queries: ['data center power gear suppliers'], links: h.find.r.linkChecks });
    expect(e.work.links.map((l) => [l.symbol, l.passed])).toEqual([['ETN', true]]);
  });
  it('the first pass-2 step lands the player\'s pick of the first candidate: by the player, its detail keeping "agent"', () => {
    const h = ideaHistory();
    const entries = stepEventsOf({ userId: UID, session: sessionOf(h.failed), after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: h.fill.r });
    expect(entries.map((e) => e.kind)).toEqual(['stock_chosen', 'step_ran']); // the choice began the step (review EVR-B1)
    const label = labelOf(h.fill.after.choice);
    expect(entries[1].summary).toBe(`The research looked for sources on ${label} to fill in its parts.`);
    expect([entries[0].by, entries[0].detail.by]).toEqual(['player', 'agent']);
    expect(entries[0].summary).toBe(`You went with the research's first candidate, ${label}.`);
    expect(entries[1].run.pass).toBe(2); // the step kind's pass, though the stored form before it was in pass 1
  });
  it('the form before is the session\'s: the route\'s copy, which already holds the choice, is never read (review EVR-B4)', () => {
    const h = ideaHistory();
    // the route's own form already holds the choice as the step begins; a builder handed it as `before` still reads the
    // session's stored form, which holds none, so the choice is written
    const entries = stepEventsOf({ userId: UID, session: sessionOf(h.failed), before: h.chosen, after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: h.fill.r });
    expect(h.chosen.choice?.symbol).toBe('ETN');
    expect(entries.map((e) => e.kind)).toEqual(['stock_chosen', 'step_ran']);
    expect(() => stepEventsOf({ userId: UID, session: { ...sessionOf(h.failed), form: null }, after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: h.fill.r })).toThrow(TypeError);
  });
  it('a step with no search says so: searched is false (review EVR-D7)', () => {
    const [e] = stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), after: formOf('incomplete').form, kind: 'retry', stepId: 'step-retry', attempt: T(6), at: T(6), turn: TURN, checked: { removedSentences: [], linkChecks: [] } });
    expect(e.detail).toMatchObject({ kind: 'retry', searched: false });
    expect(e.run).toMatchObject({ searches: 0, searchCostUsd: 0 });
    const h = ideaHistory();
    const [fill] = stepEventsOf({ userId: UID, session: sessionOf(h.chosen), after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), retrieval: TALLY, checked: h.fill.r });
    expect(fill.detail.searched).toBe(true);
  });
  it('a player\'s own pick, and one from the other names the research found', () => {
    const h = ideaHistory();
    const pick = (form) => {
      const chosen = chooseIn(h.failed, form, { universe, names });
      const fill = stepped(chosen.form, 'fill', emptyFill, T(5));
      return stepEventsOf({ userId: UID, session: sessionOf(h.failed), after: fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: fill.r })[0];
    };
    expect(pick({ symbol: 'ETN' })).toMatchObject({ by: 'player', detail: { by: 'player', fromContext: false }, summary: `You chose ${labelOf(h.fill.after.choice)}.` });
    const fromContext = pick({ symbol: 'NVDA' });
    expect(fromContext.detail).toEqual({ symbol: 'NVDA', by: 'player', fromContext: false });
    // a context name the form holds is chosen "from the other names"
    const withContext = { ...h.failed, context: [...h.failed.context, { symbol: 'GEV', name: 'GE Vernova', reason: 'payer' }] };
    const chosen = chooseIn(withContext, { symbol: 'GEV' }, { universe, names });
    const fill = stepped(chosen.form, 'fill', emptyFill, T(5));
    const [e] = stepEventsOf({ userId: UID, session: sessionOf(withContext), after: fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: fill.r });
    expect(e).toMatchObject({ detail: { symbol: 'GEV', by: 'player', fromContext: true }, summary: `You chose ${labelOf(chosen.form.choice)} from the other names the research found.` });
  });
  it('a step that completes the form: step_ran, then form_ended complete (the plan fixture\'s complete form)', () => {
    const after = formOf('complete').form;
    expect(after.state).toBe('complete');
    const entries = stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), after, kind: 'fill', stepId: 'step-fill', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } });
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([
      ['step_ran', 'The research looked for sources on Deere & Company (DE) to fill in its parts.'],
      ['form_ended', 'The research on Deere & Company (DE) is complete.'],
    ]);
    expect(entries[1].detail).toEqual({ end: 'complete', reason: null, open: FORM_FIELDS.filter((k) => after.fields[k].state !== 'filled') });
  });
  it('a step that ends the form with a part missing: form_ended incomplete, no reason, the parts not verified', () => {
    const after = formOf('incomplete').form;
    expect(after.state).toBe('incomplete');
    const [, ended] = stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), after, kind: 'retry', stepId: 'step-retry', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } });
    expect(ended).toMatchObject({ kind: 'form_ended', by: 'code', detail: { end: 'incomplete', reason: null }, summary: 'The research on Deere & Company (DE) ended with one of its parts missing.' });
    expect(ended.detail.open).toContain('fact');
  });
});

describe('failStep: step_ran with its reason; the two early ends are "stopped" (ruling Q-A)', () => {
  it('a failed step keeps no choice and writes no stock_chosen; the form runs on', () => {
    const h = ideaHistory();
    const entries = failedStepEventsOf({ userId: UID, session: sessionOf(h.find.after), after: h.failed, kind: 'fill', stepId: 'step-fill-1', attempt: T(4), at: T(4), reason: 'timeout', retrieval: TALLY, query: 'Eaton orders' });
    expect(entries.map((e) => e.kind)).toEqual(['step_ran']);
    expect(entries[0]).toMatchObject({ detail: { kind: 'fill', searched: true, failed: 'timeout', blocked: null }, summary: WORDS.STEP_FAILED_LINE, removed: [], work: { queries: ['Eaton orders'], links: [] } });
  });
  it(`${FORM_FAILED_STEPS_MAX} failed steps: stopped, steps_failed`, () => {
    let before = readOf(wordsForm(), readTurn('idea'));
    for (let i = 1; i < FORM_FAILED_STEPS_MAX; i += 1) before = failedFormStep(before, { step: stepOf('find', T(2), { searched: false }), nowIso: T(2) });
    const after = failedFormStep(before, { step: stepOf('find', T(3), { searched: false }), nowIso: T(3) });
    const entries = failedStepEventsOf({ userId: UID, session: sessionOf(before), after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout' });
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([['step_ran', WORDS.STEP_FAILED_LINE], ['form_ended', WORDS.ENDED_STEPS_FAILED_LINE]]);
    expect(entries[1].detail).toEqual({ end: 'stopped', reason: 'steps_failed', open: [...FORM_FIELDS] });
  });
  it('searches spent by failed steps before any pass-1 step: stopped, searches_spent (a form one search short, made so)', () => {
    const before = { ...readOf(wordsForm(), readTurn('idea')), searches: FORM_SEARCHES_MAX - 1 };
    const after = failedFormStep(before, { step: stepOf('find', T(3), { searched: true }), nowIso: T(3) });
    const [, ended] = failedStepEventsOf({ userId: UID, session: sessionOf(before), after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout', retrieval: TALLY });
    expect(ended).toMatchObject({ detail: { end: 'stopped', reason: 'searches_spent', open: [...FORM_FIELDS] }, summary: WORDS.ENDED_SEARCHES_SPENT_LINE });
  });
  it('a lost read fails as a step: step_ran of kind read, its prompt the read\'s; failStep may write no form (review EVR-B3)', () => {
    const before = wordsForm();
    // the route's lost read (shared-research.js): the form keeps the call's cost, or, with no cost, failStep writes no form
    const keepCost = { ...before, costUsd: Math.round((before.costUsd + 0.002) * 1e6) / 1e6 };
    for (const after of [keepCost, null]) {
      const entries = failedStepEventsOf({ userId: UID, session: sessionOf(before), after, kind: 'read', stepId: 'read-1', attempt: T(1), at: T(1), reason: 'persist_failed', turn: after ? TURN : null });
      expect(entries.map((e) => e.kind)).toEqual(['step_ran']); // the form waits for its read: no end
      expect(entries[0]).toMatchObject({ detail: { kind: 'read', searched: false, failed: 'persist_failed' }, run: { stepNumber: 0, pass: null, prompt: { kind: 'read', list: null } } });
    }
  });
  it('a step that fails after its checks (its save lost) keeps what they took out and the links they tested (review EVR-B10)', () => {
    const { read, find } = removingFind();
    expect(find.r.removedSentences.length).toBeGreaterThan(0);
    const [e] = failedStepEventsOf({ userId: UID, session: sessionOf(read), after: read, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'persist_failed', query: 'switchgear suppliers', checked: find.r });
    expect(e.removed).toEqual(find.r.removedSentences);
    expect(e.work).toEqual({ queries: ['switchgear suppliers'], links: find.r.linkChecks });
    expect(e.summary).toBe(WORDS.STEP_FAILED_LINE);
  });
  it('the end is read only when this change made it: a form that had ended already makes none', () => {
    expect(formEndOf(formOf('complete').form, formOf('complete').form)).toBeNull();
    expect(formEndOf(tickerForm(), tickerForm())).toBeNull();
  });
});

describe('savePlan and stopPlan: their lines are the plan\'s own (called)', () => {
  it('plan_followed is the plan\'s first story line; plan_stopped its stop line', () => {
    const { plan } = planOf({ ...planDocs(), userId: UID, nowIso: FORM_DONE_AT });
    const followed = planFollowedEventOf({ userId: UID, plan, at: FORM_DONE_AT });
    expect(followed).toMatchObject({ kind: 'plan_followed', by: 'player', detail: { planId: SID }, sessionId: SID, researchWorkId: RWID, stepId: null, run: null, summary: plan.story[0].text });
    const stopped = stoppedPlanOf(plan, { nowIso: T(9) });
    const e = planStoppedEventOf({ userId: UID, plan: stopped, at: T(9) });
    expect(e).toMatchObject({ kind: 'plan_stopped', by: 'player', detail: { planId: SID }, summary: stopped.story.at(-1).text });
    // a plan is followed once and stopped once: one id each (ideaPlans/store.js replays without writing)
    expect(planFollowedEventOf({ userId: UID, plan, at: T(30) }).entryId).toBe(followed.entryId);
  });
});

// The plan thread's go of 24 Dec 2026, Part 4, item 5. The event record writes the story's first line a second time, by
// its own builder: a check day that had passed is left out here too, and never costs the entry (a builder that throws is
// swallowed and counted as a gap).
describe('plan_followed, when the plan\'s check day had passed', () => {
  const followedAt = (nowIso) => { const { plan } = planOf({ ...planDocs(), userId: UID, nowIso }); return { plan, e: planFollowedEventOf({ userId: UID, plan, at: nowIso }) }; };
  it('its line is still the plan\'s first story line: one sentence once the day has passed, two until then', () => {
    const { plan: soon } = followedAt(FORM_DONE_AT);
    const day = soon.nextCheck.date;
    // noon of the check day in New York, and noon two days later
    const [on, after] = [0, 2].map((days) => new Date(Date.parse(`${day}T17:00:00.000Z`) + days * 86_400_000).toISOString());
    for (const [at, sentences] of [[FORM_DONE_AT, 2], [on, 2], [after, 1]]) {
      const { plan, e } = followedAt(at);
      expect([e.summary, e.summary.split('. ').length], at).toEqual([plan.story[0].text, sentences]);
      expect(plan.nextCheck.date).toBe(day);
    }
  });
  it('a plan with no check date at all is still refused', () => {
    const { plan } = followedAt(FORM_DONE_AT);
    for (const nextCheck of [undefined, null, { date: null }, { date: 'soon' }]) expect(() => planFollowedEventOf({ userId: UID, plan: { ...plan, nextCheck }, at: FORM_DONE_AT })).toThrow(/next check date/);
  });
});

describe('a line with a label too long for SUMMARY_MAX takes the symbol', () => {
  it('the symbol in the label\'s place, only past the limit', () => {
    const long = { symbol: 'LONG', name: 'A Company Whose Name Runs On And On '.repeat(4).trim() };
    expect(summaryWithLabelOf(WORDS.stepRetryLineOf, long)).toBe('The research tried once more, with no search, to fill the parts still open on LONG.');
    expect(summaryWithLabelOf(WORDS.stepRetryLineOf, { symbol: 'DE', name: 'Deere & Company' })).toBe('The research tried once more, with no search, to fill the parts still open on Deere & Company (DE).');
    expect(() => summaryWithLabelOf(WORDS.stepRetryLineOf, { name: 'No symbol' })).toThrow(TypeError);
  });
});

// ── the internal tags ───────────────────────────────────────────────────────

/** The pin file's own SHA-256 for a system prompt, read from its source (one list of pins, never a second copy). */
function pinOf(name) {
  const src = readFileSync(path.join(HERE, '..', 'sharedResearch', 'formPrompt.pin.test.js'), 'utf8');
  const m = new RegExp(`'${name.replace(/[/:]/g, (c) => `\\${c}`)}': '([0-9a-f]{64})'`).exec(src);
  return m ? m[1] : null;
}

describe('the prompt a call ran on: kind, list, words version, and the system prompt\'s hash with no partner (ruling Q-F)', () => {
  it.each(['find', 'area', 'link', 'fill', 'retry'])('%s: the game list\'s and the research list\'s hash each equal the pin file\'s no-partner pin', (kind) => {
    const game = promptTagOf({ kind, universe });
    const research = promptTagOf({ kind, universe: RESEARCH_SESSION_UNIVERSE });
    expect([game.list, research.list]).toEqual(['game', 'research']);
    expect(game.systemSha256).toBe(pinOf(`system:${kind}/game/no-partner`));
    expect(research.systemSha256).toBe(pinOf(`system:${kind}/research/no-partner`));
    expect(game.systemSha256).not.toBe(research.systemSha256);
    expect(game.wordsVersion).toBe(kind === 'area' ? FORM_AREA_WORDS_VERSION : FORM_WORDS_VERSION);
  });
  it('the read: no list, its own words version, the pin file\'s pin', () => {
    expect(promptTagOf({ kind: 'read', universe: RESEARCH_SESSION_UNIVERSE })).toEqual({
      kind: 'read', list: null, wordsVersion: FORM_READ_WORDS_VERSION, systemSha256: pinOf('system:read'),
    });
    expect(pinOf('system:read')).toMatch(/^[0-9a-f]{64}$/);
  });
  it('the hash is of the prompt built with no partner name, whichever partner the player has', () => {
    const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
    expect(promptTagOf({ kind: 'fill', universe }).systemSha256).toBe(sha(buildFormSystemPrompt({ kind: 'fill', partnerName: null, universe })));
    expect(promptTagOf({ kind: 'fill', universe }).systemSha256).not.toBe(sha(buildFormSystemPrompt({ kind: 'fill', partnerName: 'Atlas', universe })));
    expect(promptTagOf({ kind: 'read' }).systemSha256).toBe(sha(buildFormReadSystemPrompt()));
  });
  it('a kind no prompt has is refused', () => {
    expect(() => promptTagOf({ kind: 'choose' })).toThrow(TypeError);
  });
});

describe('what a step took out and what it did, each by its named fields (internal)', () => {
  it('a field the form did not write is null, never missing: the store refuses an undefined (section 3.2)', () => {
    const got = removedOf([{ kind: 'name', field: 'candidates', code: 'forbidden', name: 'Made-up Name' }, { kind: 'finding', field: 'findings', code: 'uncited' }, { kind: 'sentence', field: 'plain', code: 'forbidden' }, null]);
    expect(got).toEqual([
      { kind: 'name', field: 'candidates', code: 'forbidden', name: 'Made-up Name', symbol: null },
      { kind: 'finding', field: 'findings', code: 'uncited', url: null },
      { kind: 'sentence', field: 'plain', code: 'forbidden', text: null },
      { kind: null, field: null, code: null, text: null },
    ]);
    expect(workOf({ links: [{ symbol: 'ETN', passed: 'yes' }] })).toEqual({ queries: [], links: [{ name: null, symbol: 'ETN', passed: false, code: null, findingId: null, url: null }] });
    expect(undefinedPathsOf([got, workOf({ links: [{}] }), removedOf(undefined)])).toEqual([]);
  });
});

describe('the run tags (internal; rule 10: one name, run)', () => {
  it('a call and a search: model, tokens, cost, attempts, searches, times, method and prompt', () => {
    expect(runOf({ kind: 'link', universe, turn: TURN, retrieval: TALLY, elapsedMs: 9876.5, stepNumber: 2 })).toEqual({
      stepNumber: 2, pass: 1, model: 'model-sentinel-1', attempts: 2, tokens: { input: 1200, output: 340 }, modelCostUsd: 0.012346, pricesAsOf: PRICES_AS_OF,
      modelElapsedMs: 4321, searches: 1, searchCostUsd: 0.005, searchElapsedMs: 813, elapsedMs: 9877, method: methodRefOf(BASELINE), prompt: promptTagOf({ kind: 'link', universe }),
    });
  });
  it('no call made, no search: nulls and zeros, never a missing field', () => {
    expect(runOf({ kind: 'retry', stepNumber: 3 })).toMatchObject({ model: null, attempts: 0, tokens: null, modelCostUsd: null, searches: 0, searchCostUsd: 0, elapsedMs: null, pass: 2 });
  });
  it('a step number is needed', () => {
    expect(() => runOf({ kind: 'fill' })).toThrow(TypeError);
  });
});

// ── what a player may read ──────────────────────────────────────────────────

describe('what a player may read: no run tags, no work, no removed text, name or link (ruling Q-B)', () => {
  const PLANTS = ['REMOVED-SENTINEL-1', 'REMOVED-SENTINEL-2', 'REMOVED-SENTINEL-3', 'REMOVED-SENTINEL-4', 'REMOVED-SENTINEL-5', 'REMOVED-SENTINEL-6', 'REMOVED-SENTINEL-10', 'model-sentinel-1'];
  const planted = () => {
    const h = ideaHistory();
    const checked = {
      removedSentences: [
        { kind: 'sentence', field: 'plain', code: 'forbidden', text: 'REMOVED-SENTINEL-1 made-up sentence.' },
        { kind: 'name', field: 'candidates', code: 'forbidden', name: 'REMOVED-SENTINEL-2 Corp', symbol: 'REMOVED-SENTINEL-10' },
        { kind: 'finding', field: 'findings', code: 'uncited', url: 'https://news.example.com/REMOVED-SENTINEL-3' },
        { kind: 'question', field: 'question', code: 'length', text: 'REMOVED-SENTINEL-4?' },
      ],
      linkChecks: [{ name: 'REMOVED-SENTINEL-5 Inc', symbol: 'ETN', passed: false, code: 'unsupported', findingId: null, url: 'https://news.example.com/x' }],
    };
    return stepEventsOf({ userId: UID, session: sessionOf(h.read), after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'REMOVED-SENTINEL-6 query', checked })[0];
  };
  it('every plant is in the entry as stored (internal)', () => {
    const stored = JSON.stringify(planted());
    expect(PLANTS.filter((p) => !stored.includes(p))).toEqual([]);
  });
  it('none is in the player\'s view; its removed list is reason codes only', () => {
    const view = playerViewOf(planted());
    const shown = JSON.stringify(view);
    expect(PLANTS.filter((p) => shown.includes(p))).toEqual([]);
    expect(Object.keys(view)).toEqual(['kind', 'by', 'at', 'summary', 'detail', 'removed']);
    expect(view.removed).toEqual([
      { kind: 'sentence', field: 'plain', code: 'forbidden' }, { kind: 'name', field: 'candidates', code: 'forbidden' },
      { kind: 'finding', field: 'findings', code: 'uncited' }, { kind: 'question', field: 'question', code: 'length' },
    ]);
  });
  it('every entry this file builds: the view holds the six named fields and nothing internal', () => {
    for (const e of everyEntry()) {
      const view = playerViewOf(e);
      expect(Object.keys(view)).toEqual(['kind', 'by', 'at', 'summary', 'detail', 'removed']);
      expect(JSON.stringify(view)).not.toMatch(/model-sentinel|"run"|"work"|"seq"|"entryId"|"userId"|"schema"/);
      expect(view.removed === null || view.removed.every((r) => Object.keys(r).join() === 'kind,field,code')).toBe(true);
      // an entry the model writes loses nothing to the view's shape and code reading: its detail is shown whole, each
      // removed code as written (reviews EVR-C1, C2)
      expect(view.detail).toEqual(e.detail);
      expect(view.removed).toEqual(e.removed === null ? null : e.removed.map(({ kind, field, code }) => ({ kind, field, code })));
    }
  });
  const stopped = () => entryOf({ kind: 'plan_stopped', userId: UID, sessionId: SID, at: T(1), rank: 0, by: 'player', detail: { planId: SID }, summary: 'A line.' });
  it('a field a later stage adds is never returned by default, at the top or inside a known kind\'s detail (review EVR-C1)', () => {
    const e = stopped();
    const later = { ...e, secret: 'REMOVED-SENTINEL-7', detail: { ...e.detail, modelCostUsd: 0.1234, note: 'REMOVED-SENTINEL-8' } };
    expect(playerViewOf(later)).toEqual({ kind: 'plan_stopped', by: 'player', at: T(1), summary: 'A line.', detail: { planId: SID }, removed: null });
    // the check's kind, and a kind still reserved: each its own shape's fields only
    const check = { ...later, kind: 'check_ran', detail: { woke: 'earnings', outcome: 'quiet', checkId: SID, internalScore: 7 } };
    expect(playerViewOf(check).detail).toEqual({ woke: 'earnings', outcome: 'quiet', checkId: SID });
    const shown = { ...later, kind: 'update_shown', detail: { updateId: SID, internalScore: 7 } };
    expect(playerViewOf(shown).detail).toEqual({ updateId: SID });
  });
  it('a code reads as a code or not at all: a sentence in a code field, or in a removed entry\'s code, is never shown (review EVR-C2)', () => {
    const [step] = failedStepEventsOf({ userId: UID, session: sessionOf(wordsForm()), after: null, kind: 'read', stepId: 'read-1', attempt: T(1), at: T(1), reason: 'model_error_429' });
    expect(playerViewOf(step).detail).toEqual({ kind: 'read', searched: false, failed: 'model_error_429', blocked: null });
    const sentence = 'This is a made-up sentence, not a code.';
    const tampered = { ...step, detail: { ...step.detail, failed: sentence, blocked: sentence }, removed: [{ kind: 'sentence', field: sentence, code: sentence, text: 'x' }] };
    const view = playerViewOf(tampered);
    expect([view.detail.failed, view.detail.blocked]).toEqual([null, null]);
    expect(view.removed).toEqual([{ kind: 'sentence', field: null, code: null }]);
    expect(playerViewOf({ ...step, removed: [{ kind: 'sentence', field: 'wrongIf', code: 'too_long', text: 'x' }] }).removed).toEqual([{ kind: 'sentence', field: 'wrongIf', code: 'too_long' }]);
  });
  it('an entry of a kind this module does not know keeps its detail as stored (build prompt section 3.4), and nothing more', () => {
    const unknown = { ...stopped(), kind: 'form_closed', detail: { closedBy: 'player' }, secret: 'REMOVED-SENTINEL-7' };
    expect(playerViewOf(unknown)).toEqual({ kind: 'form_closed', by: 'player', at: T(1), summary: 'A line.', detail: { closedBy: 'player' }, removed: null });
  });
});

// ── no undefined anywhere (section 3.2) ─────────────────────────────────────

describe('no undefined anywhere: the store would refuse it (section 3.2)', () => {
  it('every entry the model builds, on every path this file builds, at any depth', () => {
    const entries = everyEntry();
    expect(new Set(entries.map((e) => e.kind))).toEqual(new Set(EVENT_KINDS));
    expect(entries.flatMap((e, i) => undefinedPathsOf(e).map((p) => `${i}:${e.kind}${p}`))).toEqual([]);
    expect(entries.flatMap((e) => undefinedPathsOf(playerViewOf(e)))).toEqual([]);
  });
  it('the walk finds one where there is one (it is alive)', () => {
    expect(undefinedPathsOf({ a: [1, { b: undefined }] })).toEqual(['$.a[1].b']);
  });
  // ideaPlans/model.test.js walks the plans its own four forms make; this walks planOf over the plan file's store
  // fixtures (planForms.js, the forms the store rows save), the stopped plan, and the refusals
  it.each([['complete'], ['incomplete'], ['no_choice']])('planOf over the plan fixtures\' %s form, and the plan stopped', (kind) => {
    const out = planOf({ ...planDocs(kind), userId: UID, nowIso: FORM_DONE_AT });
    expect(undefinedPathsOf(out)).toEqual([]);
    if (kind === 'complete') {
      expect(out.ok).toBe(true);
      expect(undefinedPathsOf(stoppedPlanOf(out.plan, { nowIso: T(9) }))).toEqual([]);
    } else expect(out).toEqual({ ok: false, code: kind === 'no_choice' ? 'plan_no_choice' : 'plan_not_finished' });
  });
});

// Plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): "one new kind, `forms_opened`, by code,
// and no `stock_chosen` for these forms. For a typed idea moved by a run, the agent chooses with no tap ... that entry
// is made by `research` and reads "The research chose {label}, the first company it found.""
describe('a run\'s forms: forms_opened by code, and the research\'s own choice', () => {
  const h = ideaHistory();
  const counts = { index: 1, found: 3, opened: 2, leftOut: 1 };
  const opened = (over = {}) => formsOpenedEventOf({
    userId: UID, session: sessionOf(h.chosen), at: T(6), ...counts, summary: formsOpenedLineOf({ opened: 2, leftOut: 1 }), ...over,
  });
  it('forms_opened: by code, on the form\'s own session, with the counts and the form\'s stock; no step, nothing internal', () => {
    const e = opened();
    expect(e).toMatchObject({
      kind: 'forms_opened', by: 'code', sessionId: SID, userId: UID, researchWorkId: RWID, stepId: null, at: T(6), run: null, removed: null, work: null,
      detail: { ...counts, symbol: 'ETN' },
      summary: "The research opened 2 plans from your direction and left 1 out: this month's research did not cover it.",
    });
    expect(Object.keys(e.detail)).toEqual(['index', 'found', 'opened', 'leftOut', 'symbol']);
    expect(e.entryId).toBe(eventIdOf({ sessionId: SID, kind: 'forms_opened' }));
    // a player reads the same five fields and the line
    expect(playerViewOf(e)).toEqual({ kind: 'forms_opened', by: 'code', at: T(6), summary: e.summary, detail: { ...counts, symbol: 'ETN' }, removed: null });
  });
  it('the entry\'s id is the session\'s own: each form of a run gets its own entry, and a retry rebuilds the same one', () => {
    const other = formsOpenedEventOf({ userId: UID, session: sessionOf(h.chosen, sessionIdOf(62)), at: T(6), ...counts, index: 0, summary: formsOpenedLineOf({ opened: 2, leftOut: 1 }) });
    expect(other.entryId).not.toBe(opened().entryId);
    expect(opened({ at: T(7) }).entryId).toBe(opened().entryId);
  });
  it('none left out: the line says only what was opened', () => {
    expect(opened({ leftOut: 0, summary: formsOpenedLineOf({ opened: 2, leftOut: 0 }) }).summary).toBe('The research opened 2 plans from your direction.');
  });
  it.each([
    ['a count below zero', { leftOut: -1 }],
    ['a count that is not whole', { found: 2.5 }],
    ['a count as text', { opened: '2' }],
    ['a count left out', { index: undefined }],
    ['no line', { summary: '' }],
  ])('refused: %s', (_n, over) => {
    expect(() => opened(over)).toThrow(TypeError);
  });
  it('refused: a form with no chosen stock, and a session of another player', () => {
    expect(() => formsOpenedEventOf({ userId: UID, session: sessionOf(h.failed), at: T(6), ...counts, summary: 'A line of ours.' })).toThrow(/chosen stock/);
    expect(() => formsOpenedEventOf({ userId: 'someone-else', session: sessionOf(h.chosen), at: T(6), ...counts, summary: 'A line of ours.' })).toThrow(TypeError);
  });
  it('the count rule: whole numbers from zero, nothing else', () => {
    const shape = EVENT_DETAIL_SHAPES.forms_opened;
    const fits = (over) => detailFits(shape, { ...counts, symbol: 'ETN', ...over });
    expect(fits({})).toBe(true);
    expect(fits({ index: 0, leftOut: 0 })).toBe(true);
    for (const bad of [-1, 1.5, '1', null, Number.NaN, Infinity, 2 ** 60]) expect(fits({ found: bad }), String(bad)).toBe(false);
    expect(fits({ extra: 1 })).toBe(false);
  });
  it('an idea a run moves: stock_chosen by research, the research\'s own line, never "You went with"', () => {
    const e = researchChoiceEventOf({ userId: UID, session: sessionOf(agentChose(h.chosen)), at: T(6), lineOf: researchChoseLineOf });
    expect(e).toMatchObject({
      kind: 'stock_chosen', by: 'research', sessionId: SID, stepId: null, run: null, removed: null, work: null,
      detail: { symbol: 'ETN', by: 'agent', fromContext: false },
      summary: `The research chose ${labelOf(h.chosen.choice)}, the first company it found.`,
    });
    expect(e.summary).not.toMatch(/You went with/);
    expect(e.entryId).toBe(eventIdOf({ sessionId: SID, kind: 'stock_chosen' }));
  });
  it('refused: a choice the player made, a form with no choice, and no line', () => {
    const tapped = { ...h.chosen, choice: { ...h.chosen.choice, by: 'player' } };
    expect(() => researchChoiceEventOf({ userId: UID, session: sessionOf(tapped), at: T(6), lineOf: researchChoseLineOf })).toThrow(/agent's choice/);
    expect(() => researchChoiceEventOf({ userId: UID, session: sessionOf(h.failed), at: T(6), lineOf: researchChoseLineOf })).toThrow(/agent's choice/);
    expect(() => researchChoiceEventOf({ userId: UID, session: sessionOf(agentChose(h.chosen)), at: T(6) })).toThrow(/the line/);
  });
});

// ── the player's answers to an update (beta task 3.3, the update panel) ─────

describe('the player\'s answers to an update: a mark once, and each answer once (the plan thread\'s rulings of 24 Dec 2026, answers 4 and 5)', () => {
  const { plan } = planOf({ ...planDocs(), userId: UID, nowIso: FORM_DONE_AT });
  const update = updateOfPlan(plan);
  const marked = (over = {}) => updateMarkedEventOf({ userId: UID, plan, at: T(9), update, mark: 'useful', summary: 'A mark was given.', ...over });
  const answered = (over = {}) => updateAnsweredEventOf({ userId: UID, plan, at: T(9), update, answer: 'keep', summary: 'An answer was given.', ...over });

  it('the mark: by the player, on the plan\'s own session, the update as its step and the update\'s time as its attempt', () => {
    expect(marked()).toMatchObject({
      kind: 'player_marked', by: 'player', userId: UID, sessionId: plan.planId, stepId: update.updateId, at: T(9), seq: Date.parse(T(9)) * 10,
      detail: { updateId: update.updateId, mark: 'useful', outcome: 'quiet', woke: 'check_date,unusual_move' },
      summary: 'A mark was given.', run: null, removed: null, work: null,
    });
    expect(marked().entryId).toBe(eventIdOf({ sessionId: plan.planId, kind: 'player_marked', stepId: update.updateId, attempt: T(8) }));
    // what woke the check is joined as the check's own entry joins it (planChecks/store.js: a comma)
    expect(marked({ update: updateOfPlan(plan, { wokenBy: ['request'] }) }).detail.woke).toBe('request');
  });
  it('ONCE for an update: the other mark, and the same mark later, build the same id, so the first is never written over', () => {
    const first = marked();
    expect(marked({ mark: 'not_useful' }).entryId).toBe(first.entryId);
    expect(marked({ at: '2026-12-20T10:00:00.000Z' }).entryId).toBe(first.entryId);
    expect(marked({ mark: 'not_useful' }).detail.mark).toBe('not_useful');
    // another update is another entry; so is another plan's
    expect(marked({ update: updateOfPlan(plan, { updateId: 'f'.repeat(64) }) }).entryId).not.toBe(first.entryId);
  });
  it('an answer: by the player; each of the three once for an update, told apart by the answer', () => {
    expect(answered()).toMatchObject({
      kind: 'update_answered', by: 'player', sessionId: plan.planId, stepId: update.updateId,
      detail: { updateId: update.updateId, answer: 'keep', outcome: 'quiet', woke: 'check_date,unusual_move' }, summary: 'An answer was given.',
    });
    const ids = ['keep', 'check_again', 'stop'].map((answer) => answered({ answer }).entryId);
    expect(new Set(ids).size).toBe(3);
    // the same answer again, later: the same entry
    expect(answered({ at: '2026-12-20T10:00:00.000Z' }).entryId).toBe(ids[0]);
    // and never the mark's entry: a Keep does not use up the mark
    expect(ids).not.toContain(marked().entryId);
  });
  it('a Stop\'s answer takes the second place in its transaction, after plan_stopped', () => {
    const stopped = planStoppedEventOf({ userId: UID, plan: stoppedPlanOf(plan, { nowIso: T(9) }), at: T(9) });
    const stop = answered({ answer: 'stop', rank: 1, plan: stoppedPlanOf(plan, { nowIso: T(9) }) });
    expect([stopped.seq, stop.seq]).toEqual([Date.parse(T(9)) * 10, Date.parse(T(9)) * 10 + 1]);
    expect([stopped, stop].sort(eventOrder).map((e) => e.kind)).toEqual(['plan_stopped', 'update_answered']);
    expect(stop.sessionId).toBe(stopped.sessionId);
  });
  it('the update\'s result is the entry\'s outcome, for each of the five', () => {
    for (const result of ['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']) {
      expect(marked({ update: updateOfPlan(plan, { result }) }).detail.outcome).toBe(result);
      expect(answered({ update: updateOfPlan(plan, { result }) }).detail.outcome).toBe(result);
    }
  });
  it.each([
    ['a mark that is not one of the two', () => marked({ mark: 'great' })],
    ['no mark', () => marked({ mark: undefined })],
    ['an answer that is not one of the three', () => answered({ answer: 'check_deeper' })],
    ['an update of another plan', () => marked({ update: updateOfPlan(plan, { planId: sessionIdOf(42) }) })],
    ['an update of another player', () => answered({ update: updateOfPlan(plan, { userId: 'someone-else' }) })],
    ['no update', () => marked({ update: null })],
    ['an update with no id', () => marked({ update: updateOfPlan(plan, { updateId: '' }) })],
    ['an update whose time is not the server\'s ISO form', () => answered({ update: updateOfPlan(plan, { at: '2026-12-16' }) })],
    ['an update with no time', () => marked({ update: updateOfPlan(plan, { at: null }) })],
    ['an update whose result is not one of the five', () => answered({ update: updateOfPlan(plan, { result: 'fine' }) })],
    ['an update that names nothing that woke its check', () => marked({ update: updateOfPlan(plan, { wokenBy: [] }) })],
    ['an update whose wake reasons are not a list', () => answered({ update: updateOfPlan(plan, { wokenBy: 'request' }) })],
    ['a plan of another player', () => marked({ userId: 'someone-else' })],
    ['no line', () => answered({ summary: '' })],
    ['a line past the longest summary', () => marked({ summary: 'x'.repeat(WORDS.SUMMARY_MAX + 1) })],
    ['a rank that is not a place', () => answered({ rank: 10 })],
  ])('refused: %s', (_n, build) => {
    expect(build).toThrow(TypeError);
  });
  it('a player may read both: the kind, the maker, the time, the line and the four detail fields, and nothing internal', () => {
    for (const e of [marked(), answered()]) {
      const view = playerViewOf({ ...e, secret: 'REMOVED-SENTINEL-9', detail: { ...e.detail, promptVersion: 'p/1' } });
      expect(Object.keys(view)).toEqual(['kind', 'by', 'at', 'summary', 'detail', 'removed']);
      expect(view.detail).toEqual(e.detail);
      expect(JSON.stringify(view)).not.toMatch(/REMOVED-SENTINEL-9|promptVersion|entryId|userId/);
    }
  });
});
