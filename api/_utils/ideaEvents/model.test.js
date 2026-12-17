// api/_utils/ideaEvents/model.test.js
//
// The event record's entry (beta task 2.2, session 1; Phase 0 Q1 to Q8 as accepted, rulings Q-A to Q-H, section 3): its
// id and order, its kinds and their detail, each writer's entries built from real form changes (the form's own
// functions, never a form by hand where the form can make it), the internal tags, what a player may read, and no
// `undefined` anywhere. Pure: no store, no clock, no network. Every sentence below is made up for these rows.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EVENT_SCHEMA_ID, IDEA_EVENTS_COLLECTION, EVENT_KINDS, EVENT_BY, RESERVED_EVENT_BY, STEP_KINDS, PASS_OF_KIND, EVENT_DETAIL_SHAPES,
  RESERVED_EVENT_KINDS, RESERVED_VARIANT_FIELD, detailFits, eventIdOf, seqOf, eventOrder, promptTagOf, runOf, entryOf, summaryWithLabelOf, formEndOf,
  openedEventsOf, readEventsOf, stepEventsOf, failedStepEventsOf, planFollowedEventOf, planStoppedEventOf, playerViewOf,
} from './model.js';
import * as WORDS from './words.js';
import {
  readFormInput, openingFormOf, awaitingReadOf, formReadOf, checkFormTurn, settleFormStep, failedFormStep, chooseIn, labelOf, NOT_RESEARCHED,
} from '../sharedResearch/form.js';
import { formRouteOf } from '../sharedResearch/formRoute.js';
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
const sessionOf = (form) => ({ sessionId: SID, userId: UID, researchWorkId: RWID, form });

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
  return { opened, read, find, failed, fill };
}

/** Every writer's entries on every path this file builds: the no-undefined walk and the leak rows read them all. */
function everyEntry() {
  const h = ideaHistory();
  const out = [
    ...openedEventsOf({ userId: UID, session: sessionOf(h.opened), at: T(0) }),
    ...openedEventsOf({ userId: UID, session: sessionOf(tickerForm()), at: T(0) }),
    ...readEventsOf({ userId: UID, session: sessionOf(h.opened), before: h.opened, after: h.read, stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN, elapsedMs: 700 }),
    ...readEventsOf({ userId: UID, session: sessionOf(h.opened), before: h.opened, after: readOf(h.opened, readTurn('none', { noneKind: 'market_view' })), stepId: 'read-1', attempt: T(1), at: T(1) }),
    ...stepEventsOf({ userId: UID, session: sessionOf(h.read), before: h.read, after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'data center power gear suppliers', checked: h.find.r }),
    ...failedStepEventsOf({ userId: UID, session: sessionOf(h.find.after), before: h.find.after, after: h.failed, kind: 'fill', stepId: 'step-fill-1', attempt: T(4), at: T(4), reason: 'timeout', turn: null, retrieval: TALLY, query: 'Eaton orders' }),
    ...stepEventsOf({ userId: UID, session: sessionOf(h.failed), before: h.failed, after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), turn: TURN, retrieval: TALLY, checked: h.fill.r }),
    ...stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), before: tickerForm(), after: formOf('complete').form, kind: 'fill', stepId: 'step-fill', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } }),
  ];
  const { plan } = planOf({ ...planDocs(), userId: UID, nowIso: FORM_DONE_AT });
  out.push(planFollowedEventOf({ userId: UID, plan, at: FORM_DONE_AT }), planStoppedEventOf({ userId: UID, plan: stoppedPlanOf(plan, { nowIso: T(9) }), at: T(9) }));
  return out;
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
  it('a step id run twice (a re-run after a failure) is two entries: the attempt is the step\'s start time', () => {
    const [first] = failedStepEventsOf({ userId: UID, session: sessionOf(wordsForm()), before: wordsForm(), after: failedFormStep(wordsForm(), { step: stepOf('find', T(3)), nowIso: T(3) }), kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout' });
    const [again] = failedStepEventsOf({ userId: UID, session: sessionOf(wordsForm()), before: wordsForm(), after: failedFormStep(wordsForm(), { step: stepOf('find', T(5)), nowIso: T(5) }), kind: 'find', stepId: 'step-find', attempt: T(5), at: T(5), reason: 'timeout' });
    expect(first.entryId).not.toBe(again.entryId);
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
    const none = readEventsOf({ userId: UID, session: sessionOf(wordsForm()), before: wordsForm(), after: readOf(wordsForm(), readTurn('none', { noneKind: 'too_loose' })), stepId: 'read-1', attempt: T(1), at: T(1) });
    expect(none.map((e) => [e.kind, e.seq - Date.parse(T(1)) * 10])).toEqual([['read_ran', 0], ['form_ended', 1]]);
  });
  it('the order by seq agrees with the step\'s number on the form: read 0, find 1, a failed step 1, the step after it 2', () => {
    const entries = everyEntry().filter((e) => e.sessionId === SID && e.run && e.at <= T(5) && e.stepId !== 'read-1' || (e.kind === 'read_ran' && e.detail.route === 'idea'));
    const ordered = [...entries].sort(eventOrder);
    expect(ordered.map((e) => [e.kind, e.detail.kind ?? e.detail.route, e.detail.failed ?? null, e.run.stepNumber])).toEqual([
      ['read_ran', 'idea', null, 0], ['step_ran', 'find', null, 1], ['step_ran', 'fill', 'timeout', 1], ['step_ran', 'fill', null, 2],
    ]);
    const numbers = ordered.map((e) => e.run.stepNumber);
    expect(numbers).toEqual([...numbers].sort((x, y) => x - y)); // never goes down
  });
});

// ── the kinds ───────────────────────────────────────────────────────────────

describe('the kinds this task writes, and the kinds it reserves (ruling Q-H)', () => {
  it('seven kinds, each with its detail shape; three makers, two more reserved', () => {
    expect(EVENT_KINDS).toEqual(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped']);
    expect(Object.keys(EVENT_DETAIL_SHAPES)).toEqual([...EVENT_KINDS]);
    expect(EVENT_BY).toEqual(['player', 'research', 'code']);
    expect(RESERVED_EVENT_BY).toEqual(['archetype', 'monitor']);
    expect(IDEA_EVENTS_COLLECTION).toBe('ideaEvents');
    expect(EVENT_SCHEMA_ID).toBe('fantasytrades.event/1');
    expect(STEP_KINDS.every((k) => Object.hasOwn(PASS_OF_KIND, k))).toBe(true);
  });
  it('five reserved kinds with ten variants, their detail shapes in code; none is a kind this task writes', () => {
    expect(Object.keys(RESERVED_EVENT_KINDS)).toEqual(['check_ran', 'update_shown', 'player_marked', 'known_entry_added', 'mark_earned']);
    expect(Object.keys(RESERVED_VARIANT_FIELD)).toEqual(Object.keys(RESERVED_EVENT_KINDS));
    const variants = Object.entries(RESERVED_VARIANT_FIELD).flatMap(([kind, field]) => (field ? RESERVED_EVENT_KINDS[kind][field].map((v) => `${kind}:${v}`) : [kind]));
    expect(variants).toEqual([
      'check_ran:quiet', 'check_ran:read_through', 'check_ran:strained', 'check_ran:wrong_if', 'check_ran:data_gap', 'update_shown',
      'player_marked:useful', 'player_marked:not_useful', 'known_entry_added', 'mark_earned',
    ]);
    // a check can be replayed: its detail points at its saved inputs and result
    expect(Object.keys(RESERVED_EVENT_KINDS.check_ran)).toEqual(['woke', 'outcome', 'checkId']);
    expect(Object.keys(RESERVED_EVENT_KINDS).filter((k) => EVENT_KINDS.includes(k))).toEqual([]);
  });
  it.each(Object.entries(RESERVED_EVENT_KINDS))('%s cannot be built, even with a detail of its own shape', (kind, shape) => {
    const detail = Object.fromEntries(Object.entries(shape).map(([k, rule]) => [k, Array.isArray(rule) ? rule[0] : rule === 'id' ? 'u-1' : 'text']));
    expect(detailFits(shape, detail)).toBe(true);
    expect(() => entryOf({ kind, userId: UID, sessionId: SID, at: T(1), rank: 0, by: 'code', detail, summary: 'A line.' })).toThrow(/reserved/);
  });
  it('no line is written for a reserved kind: the words module holds the 21 lines only', () => {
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
    ['a reserved maker', { by: 'monitor' }],
    ['an unknown maker', { by: 'agent' }],
    ['a detail with a field more', { detail: { planId: SID, extra: 1 } }],
    ['a detail with a field less', { detail: {} }],
    ['a detail value off its list', { kind: 'form_opened', detail: { input: 'voice' } }],
    ['an open list that names no field', { kind: 'form_ended', by: 'code', detail: { end: 'complete', reason: null, open: ['score'] } }],
    ['an empty summary', { summary: '' }],
    ['a summary past 160 characters', { summary: 'x'.repeat(161) }],
    ['run tags on a plan entry', { run: runOf({ kind: 'read', stepNumber: 0 }) }],
    ['a read with no run tags', { kind: 'read_ran', by: 'research', detail: { route: 'idea' } }],
    ['removed text on a plan entry', { removed: [] }],
    ['an attempt that is not a time', { attempt: 'twice' }],
  ])('%s is refused', (_, over) => {
    expect(() => entryOf({ ...ok, ...over })).toThrow(TypeError);
  });
  it('a builder refuses a session that is not the signed-in player\'s, and a plan that is not', () => {
    expect(() => openedEventsOf({ userId: 'player-two', session: sessionOf(wordsForm()), at: T(0) })).toThrow(/own/);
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
    return { after, entries: readEventsOf({ userId: UID, session: sessionOf(before), before, after, stepId: 'read-1', attempt: T(1), at: T(1), turn: TURN, elapsedMs: 700 }) };
  };
  it('an idea: one entry, by the research, its run tags on it', () => {
    const { entries } = read(readTurn('idea'));
    expect(entries.map((e) => e.kind)).toEqual(['read_ran']);
    expect(entries[0]).toMatchObject({ by: 'research', detail: { route: 'idea' }, summary: WORDS.READ_IDEA_LINE, stepId: 'read-1', removed: null, work: null });
    expect(entries[0].run).toMatchObject({ stepNumber: 0, pass: null, prompt: { kind: 'read', list: null, wordsVersion: FORM_READ_WORDS_VERSION } });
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
    const [e, ...rest] = stepEventsOf({ userId: UID, session: sessionOf(h.read), before: h.read, after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'data center power gear suppliers', checked: h.find.r });
    expect(rest).toEqual([]); // pass 1 waits for the choice: the form runs on
    expect(e).toMatchObject({ kind: 'step_ran', by: 'research', detail: { kind: 'find', searched: true, failed: null, blocked: null }, summary: WORDS.STEP_FIND_LINE });
    expect(e.removed).toEqual(h.find.r.removedSentences);
    expect(e.work).toEqual({ queries: ['data center power gear suppliers'], links: h.find.r.linkChecks });
    expect(e.work.links.map((l) => [l.symbol, l.passed])).toEqual([['ETN', true]]);
  });
  it('the first pass-2 step lands the player\'s pick of the first candidate: by the player, its detail keeping "agent"', () => {
    const h = ideaHistory();
    const entries = stepEventsOf({ userId: UID, session: sessionOf(h.failed), before: h.failed, after: h.fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: h.fill.r });
    expect(entries.map((e) => e.kind)).toEqual(['step_ran', 'stock_chosen']);
    const label = labelOf(h.fill.after.choice);
    expect(entries[0].summary).toBe(`The research looked for sources on ${label} to fill in its parts.`);
    expect([entries[1].by, entries[1].detail.by]).toEqual(['player', 'agent']);
    expect(entries[1].summary).toBe(`You went with the research's first candidate, ${label}.`);
    expect(entries[0].run.pass).toBe(2); // the step kind's pass, though the stored form before it was in pass 1
  });
  it('a player\'s own pick, and one from the other names the research found', () => {
    const h = ideaHistory();
    const pick = (form) => {
      const chosen = chooseIn(h.failed, form, { universe, names });
      const fill = stepped(chosen.form, 'fill', emptyFill, T(5));
      return stepEventsOf({ userId: UID, session: sessionOf(h.failed), before: h.failed, after: fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: fill.r })[1];
    };
    expect(pick({ symbol: 'ETN' })).toMatchObject({ by: 'player', detail: { by: 'player', fromContext: false }, summary: `You chose ${labelOf(h.fill.after.choice)}.` });
    const fromContext = pick({ symbol: 'NVDA' });
    expect(fromContext.detail).toEqual({ symbol: 'NVDA', by: 'player', fromContext: false });
    // a context name the form holds is chosen "from the other names"
    const withContext = { ...h.failed, context: [...h.failed.context, { symbol: 'GEV', name: 'GE Vernova', reason: 'payer' }] };
    const chosen = chooseIn(withContext, { symbol: 'GEV' }, { universe, names });
    const fill = stepped(chosen.form, 'fill', emptyFill, T(5));
    const [, e] = stepEventsOf({ userId: UID, session: sessionOf(withContext), before: withContext, after: fill.after, kind: 'fill', stepId: 'step-fill', attempt: T(5), at: T(5), checked: fill.r });
    expect(e).toMatchObject({ detail: { symbol: 'GEV', by: 'player', fromContext: true }, summary: `You chose ${labelOf(chosen.form.choice)} from the other names the research found.` });
  });
  it('a step that completes the form: step_ran, then form_ended complete (the plan fixture\'s complete form)', () => {
    const after = formOf('complete').form;
    expect(after.state).toBe('complete');
    const entries = stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), before: tickerForm(), after, kind: 'fill', stepId: 'step-fill', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } });
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([
      ['step_ran', 'The research looked for sources on Deere & Company (DE) to fill in its parts.'],
      ['form_ended', 'The research on Deere & Company (DE) is complete.'],
    ]);
    expect(entries[1].detail).toEqual({ end: 'complete', reason: null, open: FORM_FIELDS.filter((k) => after.fields[k].state !== 'filled') });
  });
  it('a step that ends the form with a part missing: form_ended incomplete, no reason, the parts not verified', () => {
    const after = formOf('incomplete').form;
    expect(after.state).toBe('incomplete');
    const [, ended] = stepEventsOf({ userId: UID, session: sessionOf(tickerForm()), before: tickerForm(), after, kind: 'retry', stepId: 'step-retry', attempt: T(6), at: T(6), checked: { removedSentences: [], linkChecks: [] } });
    expect(ended).toMatchObject({ kind: 'form_ended', by: 'code', detail: { end: 'incomplete', reason: null }, summary: 'The research on Deere & Company (DE) ended with one of its parts missing.' });
    expect(ended.detail.open).toContain('fact');
  });
});

describe('failStep: step_ran with its reason; the two early ends are "stopped" (ruling Q-A)', () => {
  it('a failed step keeps no choice and writes no stock_chosen; the form runs on', () => {
    const h = ideaHistory();
    const entries = failedStepEventsOf({ userId: UID, session: sessionOf(h.find.after), before: h.find.after, after: h.failed, kind: 'fill', stepId: 'step-fill-1', attempt: T(4), at: T(4), reason: 'timeout', retrieval: TALLY, query: 'Eaton orders' });
    expect(entries.map((e) => e.kind)).toEqual(['step_ran']);
    expect(entries[0]).toMatchObject({ detail: { kind: 'fill', searched: true, failed: 'timeout', blocked: null }, summary: WORDS.STEP_FAILED_LINE, removed: [], work: { queries: ['Eaton orders'], links: [] } });
  });
  it(`${FORM_FAILED_STEPS_MAX} failed steps: stopped, steps_failed`, () => {
    let before = readOf(wordsForm(), readTurn('idea'));
    for (let i = 1; i < FORM_FAILED_STEPS_MAX; i += 1) before = failedFormStep(before, { step: stepOf('find', T(2), { searched: false }), nowIso: T(2) });
    const after = failedFormStep(before, { step: stepOf('find', T(3), { searched: false }), nowIso: T(3) });
    const entries = failedStepEventsOf({ userId: UID, session: sessionOf(before), before, after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout' });
    expect(entries.map((e) => [e.kind, e.summary])).toEqual([['step_ran', WORDS.STEP_FAILED_LINE], ['form_ended', WORDS.ENDED_STEPS_FAILED_LINE]]);
    expect(entries[1].detail).toEqual({ end: 'stopped', reason: 'steps_failed', open: [...FORM_FIELDS] });
  });
  it('searches spent by failed steps before any pass-1 step: stopped, searches_spent (a form one search short, made so)', () => {
    const before = { ...readOf(wordsForm(), readTurn('idea')), searches: FORM_SEARCHES_MAX - 1 };
    const after = failedFormStep(before, { step: stepOf('find', T(3), { searched: true }), nowIso: T(3) });
    const [, ended] = failedStepEventsOf({ userId: UID, session: sessionOf(before), before, after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), reason: 'timeout', retrieval: TALLY });
    expect(ended).toMatchObject({ detail: { end: 'stopped', reason: 'searches_spent', open: [...FORM_FIELDS] }, summary: WORDS.ENDED_SEARCHES_SPENT_LINE });
  });
  it('a lost read fails as a step: step_ran of kind read, its prompt the read\'s', () => {
    const before = wordsForm();
    const after = failedFormStep(before, { step: { stepId: 'read-1', pass: null, kind: 'read', searched: false, calls: 1, costUsd: 0.002, elapsedMs: 700, at: T(1) }, nowIso: T(1) });
    const [e] = failedStepEventsOf({ userId: UID, session: sessionOf(before), before, after, kind: 'read', stepId: 'read-1', attempt: T(1), at: T(1), reason: 'save_lost', turn: TURN });
    expect(e).toMatchObject({ detail: { kind: 'read', searched: false, failed: 'save_lost' }, run: { stepNumber: 0, pass: null, prompt: { kind: 'read', list: null } } });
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
  const PLANTS = ['REMOVED-SENTINEL-1', 'REMOVED-SENTINEL-2', 'REMOVED-SENTINEL-3', 'REMOVED-SENTINEL-4', 'REMOVED-SENTINEL-5', 'REMOVED-SENTINEL-6', 'model-sentinel-1'];
  const planted = () => {
    const h = ideaHistory();
    const checked = {
      removedSentences: [
        { kind: 'sentence', field: 'plain', code: 'forbidden', text: 'REMOVED-SENTINEL-1 made-up sentence.' },
        { kind: 'name', field: 'candidates', code: 'forbidden', name: 'REMOVED-SENTINEL-2 Corp' },
        { kind: 'finding', field: 'findings', code: 'uncited', url: 'https://news.example.com/REMOVED-SENTINEL-3' },
        { kind: 'question', field: 'question', code: 'length', text: 'REMOVED-SENTINEL-4?' },
      ],
      linkChecks: [{ name: 'REMOVED-SENTINEL-5 Inc', symbol: 'ETN', passed: false, code: 'unsupported', findingId: null, url: 'https://news.example.com/x' }],
    };
    return stepEventsOf({ userId: UID, session: sessionOf(h.read), before: h.read, after: h.find.after, kind: 'find', stepId: 'step-find', attempt: T(3), at: T(3), turn: TURN, retrieval: TALLY, query: 'REMOVED-SENTINEL-6 query', checked })[0];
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
    }
  });
  it('a field a later stage adds is never returned by default; an unknown kind reads the same way', () => {
    const later = { ...entryOf({ kind: 'plan_stopped', userId: UID, sessionId: SID, at: T(1), rank: 0, by: 'player', detail: { planId: SID }, summary: 'A line.' }), kind: 'check_ran', secret: 'REMOVED-SENTINEL-7' };
    expect(playerViewOf(later)).toEqual({ kind: 'check_ran', by: 'player', at: T(1), summary: 'A line.', detail: { planId: SID }, removed: null });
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
