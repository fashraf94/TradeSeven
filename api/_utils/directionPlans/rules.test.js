// api/_utils/directionPlans/rules.test.js
//
// PLANS FROM A DIRECTION, SESSION 1: THE PURE RULES (run.js, fanOut.js, advance.js's turnstile and endings, lines.js).
// No store, no model, no clock but the one handed in. Every sentence here is made up.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FORM_FIELDS, FORM_SHAPE, FORM_CANDIDATES_MAX, FORM_PER_DAY, FORM_GIVE_BACK_MAX, FORM_STEP_CALLS_PER_DAY } from '../../../src/constants/sharedResearch.js';
import { isUuid, isHostId } from '../researchRecords/model.js';
import { chooseIn, openingFormOf, awaitingReadOf, wordsFailOf } from '../sharedResearch/form.js';
import { FORM_RELATIVE_DATE, FORM_NO_AREA_SELLER, FORM_NO_LISTED_PAID, FORM_NONE_LINES } from '../sharedResearch/formWords.js';
import { mintRecord } from '../sharedResearch/store.js';
import {
  RUN_SCHEMA, RUN_IDLE_MS, runOfferOf, runOffersOf, runFormIdOf, runStepIdOf, newRunOf, runFormBlockOf, isRunOrigin, isRunFormOf,
  runPhaseOf, runStandingOf, runMovesOf, runViewOf, closedRunOf, ranEmpty, RUN_STUCK_TRIES, RUN_TRY_GAP_MS, inFlight, diedStep, gaveUpOn, movableIn, runTriesOf, triedLately,
  heldAfterLostSave, RUN_LOST_SAVE, failedRunCountAt,
} from './run.js';
import { agentChoiceOf, formsWantedOf, fanOutOf, leftOutOf } from './fanOut.js';
import { turnsOf, stepEndingOf, stepIdAsReadOf, TURN_HOLD_MAX_MS } from './advance.js';
import { RUN_FORM_STEP_KIND, RUN_FORM_OTHER_STEPS_CENTS, RUN_FIRST_LOOK_CENTS } from './money.js';
import * as L from './lines.js';
import { SR_SERVER_COPY, SR_FORM_STEP_COPY } from '../sharedResearch/copy.js';

// session 3 (review JD-1): the switch of the job that finishes a run alone is pinned OFF here, so its flip does not move
// these rows. A run with the switch on is in api/forge/shared-research.run.route.test.js ("one switch, off").
vi.mock('../../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));

const NOW = '2026-12-17T15:00:00.000Z';
const NOW_MS = Date.parse(NOW);
const UID = 'u1';
const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
const CANDIDATES = [
  { symbol: 'NVDA', name: 'Nvidia', role: 'Product owner', sells: 'Nvidia sells chips.', ifRight: 'gains', findingId: 'f_1' },
  { symbol: 'AVGO', name: 'Broadcom', role: 'Product owner', sells: 'Broadcom sells chips.', ifRight: 'gains', findingId: 'f_2' },
  { symbol: 'MSFT', name: 'Microsoft', role: 'Supplier', sells: 'Microsoft sells cloud time.', ifRight: 'gains', findingId: 'f_3' },
];
const filled = () => Object.fromEntries(FORM_FIELDS.map((k) => [k, { state: 'filled' }]));
const open = () => Object.fromEntries(FORM_FIELDS.map((k) => [k, { state: 'not_verified' }]));
/** A sentence form, unread. */
const unread = () => awaitingReadOf(openingFormOf({ text: 'I like AI stocks.', input: { read: 'sentence' }, nowIso: NOW }));
/** A direction's form at the choice: its first look ended with `n` candidates. */
const atChoice = (n = 3, kind = 'direction') => ({
  ...unread(), route: { state: 'read', kind }, candidates: CANDIDATES.slice(0, n), next: 'choose',
  steps: [{ stepId: 's1', pass: 1, kind: 'area', at: NOW }], stepsUsed: 1, searches: 1, costUsd: 0.04,
});
const chosen = (form, index, over = {}) => ({ ...agentChoiceOf(form, index).form, ...over });
const complete = (form, index) => chosen(form, index, { state: 'complete', next: 'done', fields: filled() });
const incomplete = (form, index, notes = []) => chosen(form, index, { state: 'incomplete', next: 'done', notes });
const sessionOf = (form, { id = RUN_ID, run = newRunOf({ id: RUN_ID, nowIso: NOW }), over = {} } = {}) => ({
  sessionId: id, userId: UID, shape: FORM_SHAPE, status: 'open', requestId: 'req-1', createdAt: NOW, updatedAt: NOW, stepsUsed: form.stepsUsed ?? 0,
  stepBudget: 6, lastStep: null, researchWorkId: `rw_${id}`, entry: { kind: 'observation', observation: 'I like AI stocks.' }, exchanges: [{ who: 'player', kind: 'observation', text: 'I like AI stocks.', at: NOW }],
  form, run, ...over,
});
/** A run whose forms are open: the first session and `n - 1` others, each with the form `forms[i]`. */
const withForms = (forms, runOver = {}) => {
  const ids = forms.map((_, i) => (i === 0 ? RUN_ID : runFormIdOf(RUN_ID, i)));
  const origin = sessionOf(forms[0], { run: { ...newRunOf({ id: RUN_ID, nowIso: NOW }), forms: ids, found: forms.length, ...runOver } });
  const siblings = forms.slice(1).map((f, i) => sessionOf(f, { id: ids[i + 1], run: runFormBlockOf({ id: RUN_ID, index: i + 1 }) }));
  return { origin, siblings };
};

describe('the figures the rulings set, each held by its own number', () => {
  it('two a day, one given back, forty-two step calls a day, seven days idle, three tries in a row', () => {
    expect([FORM_PER_DAY, FORM_GIVE_BACK_MAX, FORM_STEP_CALLS_PER_DAY]).toEqual([2, 1, 42]);
    expect(RUN_IDLE_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(RUN_IDLE_MS).toBe(604_800_000);
    expect(RUN_STUCK_TRIES).toBe(3);
    expect(RUN_TRY_GAP_MS).toBe(35_000);
    expect(TURN_HOLD_MAX_MS).toBe(4_000);
  });
  it('a form asks room for its dearest second-pass step and twelve cents beside it; a start asks ten cents more for the first look', () => {
    expect([RUN_FORM_STEP_KIND, RUN_FORM_OTHER_STEPS_CENTS, RUN_FIRST_LOOK_CENTS]).toEqual(['fill', 12, 10]);
  });
});

describe('the ids the server makes', () => {
  it('a form\'s id and a step\'s id are version-4-shaped, pass the route\'s id checks, and are the same every time for the same words', () => {
    const s = sessionOf(unread());
    for (const id of [runFormIdOf(RUN_ID, 1), runFormIdOf(RUN_ID, 2), runStepIdOf(s)]) {
      expect(isUuid(id), id).toBe(true);
      expect(isHostId(id), id).toBe(true);
    }
    expect(runFormIdOf(RUN_ID, 1)).toBe(runFormIdOf(RUN_ID, 1));
    expect(runStepIdOf(s)).toBe(runStepIdOf(structuredClone(s)));
    expect(new Set([runFormIdOf(RUN_ID, 1), runFormIdOf(RUN_ID, 2), runFormIdOf('another-run', 1), runStepIdOf(s)]).size).toBe(4);
  });

  it('a step\'s id names the place the form stands at: it changes when the read is done, a step is taken, a step fails, or the pass turns; and with the session', () => {
    const base = sessionOf(unread());
    const at = (formOver, sessionOver = {}) => runStepIdOf({ ...base, ...sessionOver, form: { ...base.form, ...formOver } });
    const places = [
      at({}),
      at({ route: { state: 'read', kind: 'idea' } }),
      at({ route: { state: 'read', kind: 'idea' }, stepsUsed: 1, steps: [{}] }),
      at({ route: { state: 'read', kind: 'idea' }, failedSteps: [{}] }),
      at({ route: { state: 'read', kind: 'idea' }, stepsUsed: 1, steps: [{}], failedSteps: [{}] }),
      at({ route: { state: 'read', kind: 'idea' }, stepsUsed: 1, steps: [{}], pass: 2 }),
      at({}, { sessionId: runFormIdOf(RUN_ID, 1) }),
    ];
    expect(new Set(places).size).toBe(places.length);
    // what does not move the form does not move the id: a step in flight, a time, the run's own block
    expect(at({}, { lastStep: { stepId: 'x', status: 'running', startedAt: NOW }, updatedAt: '2026-12-18T00:00:00.000Z', run: { open: false } })).toBe(places[0]);
  });
});

// The mount (28 Dec 2026): run.js holds no list of its own; the catalogue behind its switch is run.offers.test.js's. Here, the switch as shipped.
describe('the offers: the switch as shipped, off', () => {
  it('every id is unknown, a catalogue\'s own too, and there is no list', () => {
    for (const id of ['ai-data-center-chips', 'streaming-video', 'offer-1', 'toString', '__proto__', '', null, 7]) expect(runOfferOf(id), String(id)).toBeNull();
    expect(runOffersOf()).toEqual([]);
  });
});

describe('the agent\'s choice of a candidate (proof 1)', () => {
  it('at the first place it is chooseIn\'s own choice, field for field, on a direction and on an idea', () => {
    for (const form of [atChoice(3), atChoice(1), atChoice(2, 'idea')]) {
      expect(agentChoiceOf(form, 0)).toEqual(chooseIn(form, { agent: true }));
    }
  });
  it('at the second and third places: the same four fields of the choice, the same pass and next, nothing else changed', () => {
    const form = atChoice(3);
    for (const index of [1, 2]) {
      const out = agentChoiceOf(form, index);
      const c = CANDIDATES[index];
      expect(out.ok).toBe(true);
      expect(out.form.choice).toEqual({ symbol: c.symbol, name: c.name, by: 'agent', fromContext: false });
      expect(Object.keys(out.form.choice)).toEqual(Object.keys(chooseIn(form, { agent: true }).form.choice));
      expect({ ...out.form, choice: null, pass: 1, next: 'choose' }).toEqual({ ...form, choice: null });
      expect([out.form.pass, out.form.next]).toEqual([2, 'step']);
    }
  });
  it('the same refusals as chooseIn, at every place: a form not at its choice, and no candidate there', () => {
    const form = atChoice(2);
    const notChoosing = [null, { ...form, pass: 2 }, { ...form, next: 'step' }, { ...form, state: 'incomplete' }];
    for (const f of notChoosing) {
      expect(chooseIn(f, { agent: true })).toEqual({ ok: false, reason: 'not_choosing' });
      for (const index of [0, 1, 2]) expect(agentChoiceOf(f, index)).toEqual({ ok: false, reason: 'not_choosing' });
    }
    expect(chooseIn({ ...form, candidates: [] }, { agent: true })).toEqual({ ok: false, reason: 'no_candidate' });
    for (const index of [2, 3, -1, 1.5, '1', undefined]) expect(agentChoiceOf(form, index), String(index)).toEqual({ ok: false, reason: 'no_candidate' });
  });
});

describe('opening the forms, as a rule', () => {
  const record = (n) => ({ question: 'Who sells into AI data centers?', findings: Array.from({ length: n }, (_, i) => ({ findingId: `f_${i + 1}`, kind: 'relationship', fact: `Fact ${i + 1}.`, symbol: CANDIDATES[i % 3].symbol, source: { recordKind: 'retrieval', url: `https://e.example.com/${i}` }, supersedes: null, status: 'verified', at: NOW })) });
  const mint = ({ sessionId, uid, question, findings, nowIso }) => ({ researchWorkId: `rw_${sessionId}`, userId: uid, question, findings: [...findings], createdAt: nowIso, state: 'open', host: { collection: 'sharedResearchSessions', id: sessionId } });

  it('a direction wants a form for each company it found, at most three; an idea wants one; neither wants any with no candidate', () => {
    expect([1, 2, 3].map((n) => formsWantedOf(atChoice(n)))).toEqual([1, 2, 3]);
    expect(formsWantedOf({ ...atChoice(3), candidates: [...CANDIDATES, ...CANDIDATES] })).toBe(FORM_CANDIDATES_MAX);
    expect([1, 2, 3].map((n) => formsWantedOf(atChoice(n, 'idea')))).toEqual([1, 1, 1]);
    expect([formsWantedOf(atChoice(0)), formsWantedOf(atChoice(0, 'idea')), formsWantedOf(null)]).toEqual([0, 0, 0]);
  });

  it('three covered: the first session takes the first candidate by chooseIn; two new sessions take the second and third', () => {
    const origin = sessionOf(atChoice(3));
    const out = fanOutOf({ origin, record: record(3), covered: 3, nowIso: NOW, mint });
    expect(out.ok).toBe(true);
    expect(out.origin.form).toEqual(chooseIn(origin.form, { agent: true }).form);
    expect(out.origin.run).toMatchObject({ forms: [RUN_ID, runFormIdOf(RUN_ID, 1), runFormIdOf(RUN_ID, 2)], found: 3, leftOut: [], passOne: { steps: 1, searches: 1, costUsd: 0.04 } });
    expect(out.origin.requestId).toBe('req-1');
    expect(out.siblings.map((s) => s.session.form.choice.symbol)).toEqual(['AVGO', 'MSFT']);
    out.siblings.forEach((s, i) => {
      expect(Object.hasOwn(s.session, 'requestId')).toBe(false);
      expect(s.session).toMatchObject({ sessionId: runFormIdOf(RUN_ID, i + 1), userId: UID, lastStep: null, createdAt: NOW, researchWorkId: s.record.researchWorkId, run: { schema: RUN_SCHEMA, id: RUN_ID, index: i + 1 } });
      expect(s.session.form).toEqual(agentChoiceOf(origin.form, i + 1).form);
      expect([s.session.exchanges, s.session.entry, s.session.stepBudget, s.session.stepsUsed]).toEqual([origin.exchanges, origin.entry, origin.stepBudget, origin.stepsUsed]);
      expect(s.record.findings.map((f) => f.findingId)).toEqual(['f_1', 'f_2', 'f_3']);
    });
  });

  it('the month covering fewer: the first ones are opened, the rest are left out, each named, for the month', () => {
    const origin = sessionOf(atChoice(3));
    const two = fanOutOf({ origin, record: record(3), covered: 2, nowIso: NOW, mint });
    expect(two.origin.run.forms).toHaveLength(2);
    expect(two.leftOut).toEqual([{ symbol: 'MSFT', name: 'Microsoft', why: 'month' }]);
    expect(two.origin.run).toMatchObject({ found: 3, leftOut: two.leftOut });
    const one = fanOutOf({ origin, record: record(3), covered: 1, nowIso: NOW, mint });
    expect([one.siblings.length, one.leftOut.map((c) => c.symbol)]).toEqual([0, ['AVGO', 'MSFT']]);
    expect(fanOutOf({ origin, record: record(3), covered: 0, nowIso: NOW, mint })).toEqual({ ok: false, reason: 'no_room' });
    // more covered than wanted opens what is wanted
    expect(fanOutOf({ origin: sessionOf(atChoice(2)), record: record(2), covered: 3, nowIso: NOW, mint }).origin.run.forms).toHaveLength(2);
  });

  it('the companies left out: a direction\'s, past the ones opened, each by its symbol and name; all of them when none is opened; an idea leaves none out', () => {
    expect(leftOutOf(atChoice(3), 2)).toEqual([{ symbol: 'MSFT', name: 'Microsoft', why: 'month' }]);
    expect(leftOutOf(atChoice(3), 0).map((c) => c.symbol)).toEqual(['NVDA', 'AVGO', 'MSFT']);
    expect([leftOutOf(atChoice(3), 3), leftOutOf(atChoice(2), 5), leftOutOf(atChoice(3), -1).length]).toEqual([[], [], 3]);
    expect([leftOutOf(atChoice(3, 'idea'), 0), leftOutOf(atChoice(3, 'idea'), 1)]).toEqual([[], []]);
  });

  it('an idea opens one form, on its first candidate, and leaves none out', () => {
    const origin = sessionOf(atChoice(3, 'idea'));
    const out = fanOutOf({ origin, record: record(3), covered: 3, nowIso: NOW, mint });
    expect([out.siblings, out.leftOut, out.origin.run.forms, out.origin.run.found]).toEqual([[], [], [RUN_ID], 1]);
    expect(out.origin.form.choice.symbol).toBe('NVDA');
  });

  it('a form not at its choice, or with no candidate, opens nothing', () => {
    expect(fanOutOf({ origin: sessionOf(unread()), record: record(0), covered: 3, nowIso: NOW, mint })).toEqual({ ok: false, reason: 'no_candidate' });
    expect(fanOutOf({ origin: sessionOf({ ...atChoice(2), next: 'step' }), record: record(2), covered: 3, nowIso: NOW, mint })).toEqual({ ok: false, reason: 'not_choosing' });
  });

  it('with the research record\'s own maker: every other form\'s record holds the first session\'s findings, in order, under their own ids', () => {
    const origin = sessionOf(atChoice(3));
    const source = mintRecord({ sessionId: RUN_ID, uid: UID, question: 'Who sells into AI data centers?', findings: [], nowIso: NOW });
    const withFindings = { ...source, findings: record(3).findings.map((f) => ({ ...f, source: { ...f.source } })) };
    const out = fanOutOf({ origin, record: withFindings, covered: 3, nowIso: NOW, mint: mintRecord });
    expect(out.ok).toBe(true);
    for (const s of out.siblings) {
      expect(s.record.findings.map((f) => f.findingId)).toEqual(['f_1', 'f_2', 'f_3']);
      expect(s.record.host).toEqual({ collection: 'sharedResearchSessions', id: s.session.sessionId });
      expect([s.record.userId, s.record.state, s.record.question]).toEqual([UID, 'open', source.question]);
      expect(s.record.researchWorkId).not.toBe(source.researchWorkId);
    }
  });
});

describe('where a run stands', () => {
  it('the phases of the first session', () => {
    expect(runPhaseOf(sessionOf(unread()))).toBe('read');
    expect(runPhaseOf(sessionOf({ ...unread(), route: { state: 'read', kind: 'idea' } }))).toBe('first');
    expect(runPhaseOf(sessionOf(atChoice(2)))).toBe('choose');
    expect(runPhaseOf(sessionOf(chosen(atChoice(2), 0)))).toBe('forms');
    expect(runPhaseOf(sessionOf({ ...unread(), state: 'incomplete', next: 'done', blocked: 'not_researchable' }))).toBe('ended');
    expect(runPhaseOf({ sessionId: RUN_ID })).toBe('ended');
  });

  it('the states: reading, finding, filling, done, stopped', () => {
    const state = (origin, siblings = []) => runStandingOf({ origin, siblings, nowMs: NOW_MS }).state;
    expect(state(sessionOf(unread()))).toBe('reading');
    expect(state(sessionOf({ ...unread(), route: { state: 'read', kind: 'idea' } }))).toBe('finding');
    expect(state(sessionOf(atChoice(2)))).toBe('finding');
    const f = atChoice(2);
    const running = withForms([chosen(f, 0), complete(f, 1)]);
    expect(state(running.origin, running.siblings)).toBe('filling');
    const done = withForms([complete(f, 0), incomplete(f, 1)]);
    expect(state(done.origin, done.siblings)).toBe('done');
    // a first look that ended with no company, or with nothing to research, is done with no form
    expect(state(sessionOf(atChoice(0)))).toBe('done');
    expect(state(sessionOf({ ...unread(), state: 'incomplete', next: 'done' }))).toBe('done');
    // a stored stop wins, even over forms that could still move
    const stopped = withForms([chosen(f, 0), chosen(f, 1)], { stop: { code: 'month', at: NOW }, open: false });
    expect(state(stopped.origin, stopped.siblings)).toBe('stopped');
  });

  it('a session the player closed can take no step, so it never holds a run open: a closed form reads not finished, a closed first session ends the run', () => {
    const f = atChoice(2);
    const run = withForms([chosen(f, 0), complete(f, 1)]);
    expect(runStandingOf({ ...run, nowMs: NOW_MS }).state).toBe('filling');
    const closed = { origin: { ...run.origin, status: 'closed' }, siblings: run.siblings };
    expect(runStandingOf({ ...closed, nowMs: NOW_MS })).toMatchObject({ state: 'done', over: true, finished: 1 });
    expect(runMovesOf({ ...closed, nowMs: NOW_MS }).kind).toBe('none');
    const v = runViewOf({ ...closed, nowMs: NOW_MS });
    // the closed form says it was closed, not that a part could not be verified (review A-6)
    expect(v.forms.map((x) => [x.state, x.line])).toEqual([['not_finished', L.PLAN_CLOSED], ['finished', null]]);
    // a form that had ended before it was closed keeps its own reason
    const endedThenClosed = withForms([incomplete(f, 0, [{ code: 'steps_failed', field: 'form' }])]);
    endedThenClosed.origin.status = 'closed';
    expect(runViewOf({ ...endedThenClosed, nowMs: NOW_MS }).forms[0].line).toBe(L.PLAN_FAILED_TWICE);
    for (const form of [unread(), { ...unread(), route: { state: 'read', kind: 'idea' } }, atChoice(2)]) {
      expect(runStandingOf({ origin: sessionOf(form), siblings: [], nowMs: NOW_MS }).over).toBe(false);
      const closedFirst = { origin: sessionOf(form, { over: { status: 'closed' } }), siblings: [] };
      expect(runStandingOf({ ...closedFirst, nowMs: NOW_MS })).toMatchObject({ state: 'done', over: true, finished: 0 });
      // it had found companies, or had not looked yet: it never says the research found none (review B-9)
      expect(runViewOf({ ...closedFirst, nowMs: NOW_MS }).message).toBe(L.RUN_CLOSED);
    }
  });

  it('a step in flight is one begun, not ended, and younger than 35 seconds; older, it is dead and can be taken again', () => {
    const s = (lastStep) => sessionOf(unread(), { over: { lastStep } });
    const running = { stepId: 'x', status: 'running', startedAt: NOW };
    expect([inFlight(s(running), NOW_MS + 35_000), diedStep(s(running), NOW_MS + 35_000)]).toEqual([true, false]);
    expect([inFlight(s(running), NOW_MS + 35_001), diedStep(s(running), NOW_MS + 35_001)]).toEqual([false, true]);
    for (const last of [null, { ...running, status: 'completed' }, { ...running, status: 'failed' }]) {
      expect([inFlight(s(last), NOW_MS + 1), diedStep(s(last), NOW_MS + 90_000)]).toEqual([false, false]);
    }
  });

  it('a form whose step could not be run three times in a row is given up: the run steps it no more, it reads not finished with its line, and a run with nothing left to move is done', () => {
    const f = atChoice(3);
    const ids = [RUN_ID, runFormIdOf(RUN_ID, 1), runFormIdOf(RUN_ID, 2)];
    const run = (tries) => withForms([chosen(f, 0), chosen(f, 1), complete(f, 2)], { tries });
    const at = (tries) => ({ ...run(tries), nowMs: NOW_MS });
    // two tries: still stepped
    const two = at({ [ids[1]]: { n: RUN_STUCK_TRIES - 1, seen: NOW } });
    expect([runTriesOf(two.origin.run, two.siblings[0]), gaveUpOn(two.origin.run, two.siblings[0]), movableIn(two.origin.run, two.siblings[0])]).toEqual([2, false, true]);
    // a count belongs to the step the form stood at (the fresh read of session 1's late fixes): at that step it stands,
    // at any other the form has none; a count from before counts named their step stands
    const form1 = two.siblings[0];
    const here = runStepIdOf(form1);
    const counted = (step) => ({ tries: { [ids[1]]: { n: RUN_STUCK_TRIES, seen: NOW, at: NOW, ...(step === undefined ? {} : { step }) } } });
    expect([runTriesOf(counted(here), form1), gaveUpOn(counted(here), form1), movableIn(counted(here), form1)]).toEqual([RUN_STUCK_TRIES, true, false]);
    expect([runTriesOf(counted('another-step'), form1), gaveUpOn(counted('another-step'), form1), movableIn(counted('another-step'), form1)]).toEqual([0, false, true]);
    expect([runTriesOf(counted(undefined), form1), gaveUpOn(counted(undefined), form1)]).toEqual([RUN_STUCK_TRIES, true]);
    // the same count, once the form stands at its next step: none
    const movedOn = { ...form1, form: { ...form1.form, stepsUsed: (form1.form.stepsUsed ?? 0) + 1 } };
    expect(runStepIdOf(movedOn)).not.toBe(here);
    expect([runTriesOf(counted(here), movedOn), gaveUpOn(counted(here), movedOn)]).toEqual([0, false]);
    for (const none of [null, {}, { tries: null }, { tries: { [ids[1]]: { n: '3', step: here } } }]) expect(runTriesOf(none, form1)).toBe(0);
    expect(runTriesOf(counted(here), null)).toBe(0);
    expect(runMovesOf(two).sessions.map((s) => s.sessionId)).toEqual([ids[0], ids[1]]);
    // three: given up, while the first form still runs
    const three = at({ [ids[1]]: { n: RUN_STUCK_TRIES, seen: NOW } });
    expect(runMovesOf(three).sessions.map((s) => s.sessionId)).toEqual([ids[0]]);
    expect(runStandingOf(three)).toMatchObject({ state: 'filling', over: false, stop: null });
    expect(runViewOf(three).forms.map((x) => [x.state, x.line])).toEqual([['running', null], ['not_finished', L.PLAN_GAVE_UP], ['finished', null]]);
    // every form that could move is given up: the run is done (never stopped), with what finished
    const all = at({ [ids[0]]: { n: 3, seen: null }, [ids[1]]: { n: 4, seen: NOW } });
    expect(runStandingOf(all)).toMatchObject({ state: 'done', over: true, stop: null, finished: 1 });
    expect(runMovesOf(all).kind).toBe('none');
    expect(runViewOf(all).message).toBe(L.runSomeFinishedLineOf({ finished: 1, of: 3 }));
    // a count of another session, or a malformed one, gives nothing up
    for (const tries of [{ other: { n: 9 } }, { [ids[1]]: { n: '3' } }, { [ids[1]]: 3 }, null]) expect(runMovesOf(at(tries)).sessions).toHaveLength(2);
  });

  it('a try counted less than 35 seconds ago is the same try: the next failing request does not count again', () => {
    const run = (at) => ({ tries: { x: { n: 1, seen: null, at } } });
    expect(triedLately(run(NOW), 'x', NOW_MS + RUN_TRY_GAP_MS - 1)).toBe(true);
    expect(triedLately(run(NOW), 'x', NOW_MS + RUN_TRY_GAP_MS)).toBe(false);
    for (const r of [run(undefined), run('not a time'), run(null), { tries: {} }, {}, null]) expect(triedLately(r, 'x', NOW_MS)).toBe(false);
    expect(triedLately(run(NOW), 'another', NOW_MS)).toBe(false);
  });

  // The founder's ruling of 23 Dec 2026, question 7: "such a plan's step does not run again until 35 seconds after the
  // failed save." The rule itself is here; advance.js applies it, and the route's rows hold that through the real step
  // (shared-research.run.route.test.js). The fresh review of the follow-up (FU-1) found the first cut held a lost READ
  // only, by asking that the form still stood at the failed step: a plan's own step is noted on its form, so the form
  // stands at its next try. The rule now reads the reason the failure was written with, not where the form stands.
  it('a form whose last step\'s result could not be saved is held until 35 seconds after that failure was written, whatever step it stands at now; it is held, never given up, and the run is not over', () => {
    const f = atChoice(3);
    const ids = [RUN_ID, runFormIdOf(RUN_ID, 1), runFormIdOf(RUN_ID, 2)];
    const base = withForms([chosen(f, 0), chosen(f, 1), complete(f, 2)]);
    const lostOn = (s, last = {}) => ({ ...s, lastStep: { stepId: runStepIdOf(s), status: 'failed', startedAt: NOW, endedAt: NOW, error: RUN_LOST_SAVE, ...last } });
    const form1 = base.siblings[0];
    expect([RUN_LOST_SAVE, RUN_TRY_GAP_MS]).toEqual(['persist_failed', 35_000]);
    // held to the millisecond, counted from the moment the failure was written, never from the step's start
    expect(heldAfterLostSave(lostOn(form1), NOW_MS)).toBe(true);
    expect(heldAfterLostSave(lostOn(form1), NOW_MS + RUN_TRY_GAP_MS - 1)).toBe(true);
    expect(heldAfterLostSave(lostOn(form1), NOW_MS + RUN_TRY_GAP_MS)).toBe(false);
    expect(heldAfterLostSave(lostOn(form1, { startedAt: '2026-12-17T14:00:00.000Z' }), NOW_MS + RUN_TRY_GAP_MS - 1)).toBe(true);
    expect(heldAfterLostSave(lostOn(form1, { startedAt: '2026-12-17T14:00:00.000Z', endedAt: new Date(NOW_MS + 20_000).toISOString() }), NOW_MS + RUN_TRY_GAP_MS + 19_999)).toBe(true);
    // a plan's step: the failure was noted on the form, so the form stands at its NEXT try. That try is the one held
    const noted = { ...lostOn(form1), form: { ...form1.form, failedSteps: [{ stepId: runStepIdOf(form1), failed: 'persist_failed' }] } };
    expect(runStepIdOf(noted)).not.toBe(noted.lastStep.stepId);
    expect([heldAfterLostSave(noted, NOW_MS + 1), heldAfterLostSave(noted, NOW_MS + RUN_TRY_GAP_MS - 1), heldAfterLostSave(noted, NOW_MS + RUN_TRY_GAP_MS)]).toEqual([true, true, false]);
    // a read: the form stands where it stood, waiting for its read. It is held whatever reason was written: the very
    // same step would run again. (With another reason than the lost-save one this is the rule's safeguard: the form's
    // step is not known to leave such a state today.)
    const reading = lostOn(sessionOf(unread()));
    expect(runStepIdOf(reading)).toBe(reading.lastStep.stepId);
    for (const error of [RUN_LOST_SAVE, 'summary_conflict', 'record_refused', undefined, null]) {
      const stood = lostOn(sessionOf(unread()), { error });
      expect([heldAfterLostSave(stood, NOW_MS + 1), heldAfterLostSave(stood, NOW_MS + RUN_TRY_GAP_MS - 1), heldAfterLostSave(stood, NOW_MS + RUN_TRY_GAP_MS)], String(error)).toEqual([true, true, false]);
    }
    // a failure of another kind that was noted on the form (the model's answer could not be read, say) moved the form
    // to its next try: that try is asked for at once, as before
    const notedAs = (error) => ({ ...lostOn(form1, { error }), form: { ...form1.form, failedSteps: [{ stepId: runStepIdOf(form1), failed: error ?? 'unknown' }] } });
    for (const error of ['invalid_json', 'model_error_529', 'summary_conflict', 'persist_failed_too', 'PERSIST_FAILED', '', undefined, null]) {
      expect(runStepIdOf(notedAs(error))).not.toBe(notedAs(error).lastStep.stepId);
      expect(heldAfterLostSave(notedAs(error), NOW_MS + 1), String(error)).toBe(false);
    }
    // not held either way: no last step; a step that was saved; a step still written as running (it waits by its own 35
    // seconds); a failure with no end time that can be read; no session
    const saved = notedAs(RUN_LOST_SAVE);
    const free = [
      { ...form1, lastStep: null }, { ...form1, lastStep: undefined }, lostOn(form1, { status: 'completed' }), lostOn(form1, { status: 'running' }),
      { ...saved, lastStep: { ...saved.lastStep, status: 'completed' } }, { ...saved, lastStep: { ...saved.lastStep, status: 'running' } },
      lostOn(form1, { endedAt: null }), lostOn(form1, { endedAt: 'not a time' }), lostOn(form1, { endedAt: undefined }), null, undefined,
    ];
    for (const s of free) expect(heldAfterLostSave(s, NOW_MS + 1), JSON.stringify(s?.lastStep ?? null)).toBe(false);
    // The rule changes nothing about where the run stands or which forms an advance would step: a held form can still
    // move, is not given up, reads as running with no line, and the run is not over. The advance alone leaves it be.
    const one = { origin: base.origin, siblings: [lostOn(form1), base.siblings[1]] };
    const moves = (run, nowMs) => { const m = runMovesOf({ ...run, nowMs }); return [m.kind, m.sessions.map((s) => s.sessionId)]; };
    expect(moves(one, NOW_MS + 1)).toEqual(['step', [ids[0], ids[1]]]);
    expect(moves(one, NOW_MS + 1)).toEqual(moves(base, NOW_MS + 1));
    expect(runStandingOf({ ...one, nowMs: NOW_MS + 1 })).toMatchObject({ state: 'filling', over: false, stop: null });
    expect(runViewOf({ ...one, nowMs: NOW_MS + 1 }).forms.map((x) => [x.state, x.line])).toEqual([['running', null], ['running', null], ['finished', null]]);
    expect([gaveUpOn(one.origin.run, one.siblings[0]), movableIn(one.origin.run, one.siblings[0])]).toEqual([false, true]);
    // every form that can move held, and a lost read: the run is still in flight
    const all = { origin: lostOn(base.origin), siblings: [lostOn(form1), base.siblings[1]] };
    expect(runStandingOf({ ...all, nowMs: NOW_MS + 1 })).toMatchObject({ state: 'filling', over: false });
    expect(runStandingOf({ origin: reading, siblings: [], nowMs: NOW_MS + 1 })).toMatchObject({ state: 'reading', over: false });
  });

  it('the first look given up: the run is done with no form, and says its first look could not be finished', () => {
    for (const form of [unread(), { ...unread(), route: { state: 'read', kind: 'idea' } }]) {
      const origin = sessionOf(form, { run: { ...newRunOf({ id: RUN_ID, nowIso: NOW }), tries: { [RUN_ID]: { n: RUN_STUCK_TRIES, seen: NOW } } } });
      expect(runStandingOf({ origin, siblings: [], nowMs: NOW_MS })).toMatchObject({ state: 'done', over: true, finished: 0 });
      expect(runViewOf({ origin, siblings: [], nowMs: NOW_MS })).toMatchObject({ forms: [], message: L.RUN_FIRST_LOOK_FAILED });
    }
  });

  it('seven days with nothing moving it: stopped at that moment, whether or not anything wrote it down; a run whose work ended is done however old', () => {
    const origin = sessionOf(atChoice(2));
    const at = (ms) => runStandingOf({ origin, siblings: [], nowMs: ms });
    expect(at(NOW_MS + RUN_IDLE_MS - 1)).toMatchObject({ state: 'finding', stop: null, over: false });
    expect(at(NOW_MS + RUN_IDLE_MS)).toMatchObject({ state: 'stopped', over: true, stop: { code: 'week', at: new Date(NOW_MS + RUN_IDLE_MS).toISOString() } });
    const f = atChoice(1);
    const done = withForms([complete(f, 0)]);
    expect(runStandingOf({ ...done, nowMs: NOW_MS + 10 * RUN_IDLE_MS })).toMatchObject({ state: 'done', stop: null, finished: 1 });
  });

  it('closing a run keeps what it was, and writes when it ended, why it stopped and how many plans finished; a run over with none finished is the day\'s to give back, read from its forms as they stand', () => {
    const f = atChoice(2);
    const done = withForms([complete(f, 0), incomplete(f, 1)]);
    // an open run has no day; closed, its `day` is the Eastern day it ended (10:30 at night Eastern on the 26th is the
    // 27th in London), so the tab's read finds the last run that ended by it
    expect([done.origin.run.open, done.origin.run.day]).toEqual([true, null]);
    const long = closedRunOf(done.origin.run, runStandingOf({ ...done, nowMs: NOW_MS }), '2026-12-27T03:30:00.000Z');
    expect([long.open, long.day, long.endedAt]).toEqual([false, '2026-12-26', '2026-12-27T03:30:00.000Z']);
    const closed = closedRunOf(done.origin.run, runStandingOf({ ...done, nowMs: NOW_MS }), '2026-12-17T16:00:00.000Z');
    expect(closed).toMatchObject({ open: false, endedAt: '2026-12-17T16:00:00.000Z', stop: null, wait: null, finished: 1, forms: done.origin.run.forms, startedAt: NOW });
    expect(ranEmpty({ ...done, nowMs: NOW_MS })).toBe(false);
    const none = withForms([incomplete(f, 0), incomplete(f, 1)]);
    // over and not yet closed in the store: it counts (review B-8); closed: it counts
    expect(none.origin.run.open).toBe(true);
    expect(ranEmpty({ ...none, nowMs: NOW_MS })).toBe(true);
    const noneClosed = { origin: { ...none.origin, run: closedRunOf(none.origin.run, runStandingOf({ ...none, nowMs: NOW_MS }), NOW) }, siblings: none.siblings };
    expect([noneClosed.origin.run.finished, ranEmpty({ ...noneClosed, nowMs: NOW_MS })]).toEqual([0, true]);
    // a run still working is not empty; neither is one the month stopped whose plan finished after the close (review B-7)
    expect(ranEmpty({ ...withForms([chosen(f, 0), incomplete(f, 1)]), nowMs: NOW_MS })).toBe(false);
    const stoppedThenFinished = withForms([complete(f, 0)], { open: false, stop: { code: 'month', at: NOW }, finished: 0 });
    expect(ranEmpty({ ...stoppedThenFinished, nowMs: NOW_MS })).toBe(false);
    expect(ranEmpty({ ...withForms([chosen(f, 0)], { open: false, stop: { code: 'month', at: NOW }, finished: 0 }), nowMs: NOW_MS })).toBe(true);
    // a week's stop ends at the moment the seven days ran out
    const idle = sessionOf(atChoice(2));
    const week = closedRunOf(idle.run, runStandingOf({ origin: idle, siblings: [], nowMs: NOW_MS + 2 * RUN_IDLE_MS }), new Date(NOW_MS + 2 * RUN_IDLE_MS).toISOString());
    expect(week).toMatchObject({ open: false, stop: { code: 'week' }, endedAt: new Date(NOW_MS + RUN_IDLE_MS).toISOString(), finished: 0 });
    // and its day is the day it ended (Dec 24), not the day the close was written a week later (Dec 31)
    expect(week.day).toBe('2026-12-24');
  });

  it('what an advance does next: a step of the first session, opening the forms, a step of each form that can move, or nothing', () => {
    const moves = (origin, siblings = []) => { const m = runMovesOf({ origin, siblings, nowMs: NOW_MS }); return [m.kind, m.sessions.map((s) => s.sessionId)]; };
    expect(moves(sessionOf(unread()))).toEqual(['step', [RUN_ID]]);
    expect(moves(sessionOf(atChoice(2)))).toEqual(['open', []]);
    expect(moves(sessionOf(atChoice(0)))).toEqual(['none', []]);
    const f = atChoice(3);
    const run = withForms([chosen(f, 0), complete(f, 1), chosen(f, 2)]);
    expect(moves(run.origin, run.siblings)).toEqual(['step', [RUN_ID, runFormIdOf(RUN_ID, 2)]]);
    const over = withForms([complete(f, 0), complete(f, 1)]);
    expect(moves(over.origin, over.siblings)).toEqual(['none', []]);
  });

  it('a run\'s first session and its forms are known by their block: another shape, another run, a pointer or a plain form is neither', () => {
    const origin = sessionOf(unread());
    expect(isRunOrigin(origin)).toBe(true);
    expect([isRunOrigin({ ...origin, shape: 'builder' }), isRunOrigin({ ...origin, run: undefined }), isRunOrigin({ ...origin, run: runFormBlockOf({ id: RUN_ID, index: 1 }) }), isRunOrigin({ ...origin, sessionId: 'other' }), isRunOrigin(null)]).toEqual([false, false, false, false, false]);
    expect(isRunFormOf({ ...origin, run: runFormBlockOf({ id: RUN_ID, index: 2 }) }, RUN_ID)).toBe(true);
    expect([isRunFormOf(origin, 'other'), isRunFormOf({ ...origin, run: undefined }, RUN_ID)]).toEqual([false, false]);
  });
});

describe('the run as the screens read it (the contract, section 2)', () => {
  const view = (run, over = {}) => runViewOf({ ...run, nowMs: NOW_MS, ...over });
  const f3 = atChoice(3);

  it('every field by name, and nothing else; finishesAlone is false', () => {
    const v = view(withForms([chosen(f3, 0), complete(f3, 1), incomplete(f3, 2)]));
    expect(Object.keys(v)).toEqual(['runId', 'direction', 'startedFrom', 'state', 'startedAt', 'endedAt', 'movedAt', 'finishesAlone', 'forms', 'leftOut', 'finished', 'ending', 'message']);
    expect(v).toMatchObject({ runId: RUN_ID, direction: 'I like AI stocks.', startedFrom: null, state: 'filling', startedAt: NOW, endedAt: null, movedAt: NOW, finishesAlone: false, finished: 1, ending: null, leftOut: [] });
    expect(v.forms.map((f) => Object.keys(f))).toEqual(Array(3).fill(['sessionId', 'symbol', 'name', 'state', 'parts', 'line']));
    expect(v.forms.map((f) => [f.symbol, f.name, f.state])).toEqual([['NVDA', 'Nvidia', 'running'], ['AVGO', 'Broadcom', 'finished'], ['MSFT', 'Microsoft', 'not_finished']]);
    expect(v.forms[0].parts).toEqual(FORM_FIELDS.map((key) => ({ key, state: 'not_verified' })));
    expect(v.forms[1].parts).toEqual(FORM_FIELDS.map((key) => ({ key, state: 'filled' })));
  });

  it('a part is filled only when the form says so: any other stored state, or none, reads not_verified', () => {
    const fields = { ...open(), question: { state: 'filled' }, fact: { state: 'pending' }, wrongIf: null };
    delete fields.peers;
    const v = view(withForms([chosen(f3, 0, { fields })]));
    expect(v.forms[0].parts.map((p) => p.state)).toEqual(['filled', 'not_verified', 'not_verified', 'not_verified', 'not_verified']);
  });

  it('why a form did not finish: its steps failed, or a part is missing; in a stopped run, a form that could still move says the run\'s stop', () => {
    const failed = incomplete(f3, 0, [{ code: 'steps_failed', field: 'form' }]);
    const spent = incomplete(f3, 1, [{ code: 'searches_spent', field: 'form' }]);
    const missing = incomplete(f3, 2, [{ code: 'steps_failed', field: 'findings' }]);
    expect(view(withForms([failed, spent, missing])).forms.map((f) => f.line)).toEqual([L.PLAN_FAILED_TWICE, L.PLAN_FAILED_TWICE, L.PLAN_PART_MISSING]);
    const month = view(withForms([chosen(f3, 0), complete(f3, 1), missing], { stop: { code: 'month', at: NOW }, open: false }));
    expect(month.forms.map((f) => [f.state, f.line])).toEqual([['not_finished', L.PLAN_STOPPED_MONTH], ['finished', null], ['not_finished', L.PLAN_PART_MISSING]]);
    const week = view(withForms([chosen(f3, 0)]), { nowMs: NOW_MS + RUN_IDLE_MS });
    expect(week.forms.map((f) => [f.state, f.line])).toEqual([['not_finished', L.PLAN_STOPPED_WEEK]]);
  });

  it('the message, by what the run is doing', () => {
    expect(view({ origin: sessionOf(unread()), siblings: [] }).message).toBeNull();
    expect(view({ origin: sessionOf(atChoice(2)), siblings: [] }).message).toBeNull();
    // a direction filling: one company, or a plan for each
    expect(view(withForms([chosen(atChoice(1), 0)])).message).toBe(L.RUN_FAN_ONE);
    expect(view(withForms([chosen(f3, 0), chosen(f3, 1), chosen(f3, 2)])).message).toBe(L.runFanAllLineOf({ found: 3 }));
    // fewer, for money
    const fewer = view(withForms([chosen(f3, 0), chosen(f3, 1)], { leftOut: [{ symbol: 'MSFT', name: 'Microsoft', why: 'month' }] }));
    expect(fewer.message).toBe(L.runFewerLineOf({ found: 3, opened: 2, leftOut: 1 }));
    expect(fewer.leftOut).toEqual([{ symbol: 'MSFT', name: 'Microsoft', line: L.RUN_LEFT_OUT }]);
    // an idea or one company filling says nothing
    const idea = atChoice(1, 'idea');
    expect(view(withForms([chosen(idea, 0)])).message).toBeNull();
    // a player's own pick on the older form's screen (rulings answer 13: left as it is): the run did not open the forms,
    // so it is a run of that one plan, and no line says the research found one company (review A-1, B-6)
    const picked = view({ origin: sessionOf(chosen(f3, 1, { choice: { symbol: 'AVGO', name: 'Broadcom', by: 'player', fromContext: false } })), siblings: [] });
    expect([picked.state, picked.forms.map((x) => x.symbol), picked.leftOut, picked.message]).toEqual(['filling', ['AVGO'], [], null]);
    // ended
    expect(view(withForms([complete(f3, 0), complete(f3, 1)])).message).toBeNull();
    expect(view(withForms([complete(f3, 0), complete(f3, 1), incomplete(f3, 2)])).message).toBe(L.runSomeFinishedLineOf({ finished: 2, of: 3 }));
    expect(view(withForms([incomplete(f3, 0), incomplete(f3, 1)])).message).toBe(L.RUN_NONE_FINISHED);
    expect(view(withForms([incomplete(f3, 0), incomplete(f3, 1)]), { givenBack: true }).message).toBe(L.RUN_NONE_FINISHED_GIVEN_BACK);
    expect(view(withForms([incomplete(f3, 0)]), { givenBack: false }).message).toBe(L.RUN_NONE_FINISHED);
    // stopped by the month (the founder's ruling of 23 Dec 2026, question 2): whenever no plan of the run has finished,
    // the line says the run stopped before a plan was made; with at least one finished it keeps the line of 22 Dec
    const monthStop = { stop: { code: 'month', at: NOW }, open: false };
    const stoppedBefore = (form, over = {}) => view({ origin: sessionOf(form, { run: { ...newRunOf({ id: RUN_ID, nowIso: NOW }), ...monthStop, ...over } }), siblings: [] });
    const noPlan = (form) => stoppedBefore(form, { found: 3, leftOut: [] });
    // the plans would open and the month covers none (rulings of 23 Dec, section 3)
    expect([noPlan(atChoice(3)).state, noPlan(atChoice(3)).forms, noPlan(atChoice(3)).message]).toEqual(['stopped', [], L.RUN_STOPPED_MONTH_NO_PLAN]);
    expect(stoppedBefore(atChoice(3), { found: 1 }).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    // the first look: nothing was found yet, and whatever the run wrote as found
    expect(stoppedBefore(unread()).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    expect(stoppedBefore(atChoice(3)).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    for (const found of [null, undefined, '3', 2.5]) expect(stoppedBefore(atChoice(3), { found }).message, String(found)).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    // its plans are open and none has finished: one still running, or one that ended unfinished
    expect(view(withForms([chosen(f3, 0)], monthStop)).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    expect(view(withForms([chosen(f3, 0)], { ...monthStop, found: 3 })).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    expect(view(withForms([chosen(f3, 0), incomplete(f3, 1), chosen(f3, 2)], monthStop)).message).toBe(L.RUN_STOPPED_MONTH_NO_PLAN);
    // one plan finished, or two: what they finished is kept
    for (const forms of [[chosen(f3, 0), complete(f3, 1)], [complete(f3, 0), chosen(f3, 1), complete(f3, 2)], [complete(f3, 0), incomplete(f3, 1), chosen(f3, 2)]]) {
      const stopped = view(withForms(forms, monthStop));
      expect([stopped.state, stopped.finished > 0, stopped.message]).toEqual(['stopped', true, L.RUN_STOPPED_MONTH]);
    }
    // the week's stop has one line, whatever finished
    expect(view({ origin: sessionOf(unread()), siblings: [] }, { nowMs: NOW_MS + RUN_IDLE_MS }).message).toBe(L.RUN_STOPPED_WEEK);
    expect(view(withForms([chosen(f3, 0), complete(f3, 1)]), { nowMs: NOW_MS + RUN_IDLE_MS }).message).toBe(L.RUN_STOPPED_WEEK);
    // a note is this answer's own line
    expect(view({ origin: sessionOf(unread()), siblings: [] }, { note: L.RUN_DAY_GIVEN_BACK }).message).toBe(L.RUN_DAY_GIVEN_BACK);
  });

  // The Dec 23 rulings, section 3: "The three form lines that say "I", for a run only. `formWords.js` is an examined
  // file: do not touch it. Map them in the run's own `lines.js`."
  it('a run that ended with no form: the run\'s own fixed line for the kind, never the form\'s "I" line and never the model\'s; else the run\'s line for why', () => {
    const ended = (over) => view({ origin: sessionOf({ ...unread(), state: 'incomplete', next: 'done', ...over }), siblings: [] });
    expect(Object.keys(L.RUN_NONE_LINES).sort()).toEqual(Object.keys(FORM_NONE_LINES).sort());
    for (const [noneKind, line] of Object.entries(L.RUN_NONE_LINES)) {
      const none = ended({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', noneKind, shown: FORM_NONE_LINES[noneKind], line: 'the model\'s own line' } });
      expect([none.state, none.forms, none.message], noneKind).toEqual(['done', [], line]);
      expect(none.message, noneKind).not.toBe(FORM_NONE_LINES[noneKind]);
      expect(none.message, noneKind).not.toMatch(/\bI\b/);
    }
    // a kind the run has no line for (none stored, or a name that is not a kind): the run's plain line, never the stored words
    expect(ended({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', shown: 'The fixed line.' } }).message).toBe(L.RUN_NOTHING_FOUND);
    expect(ended({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', noneKind: 'toString', shown: 'The fixed line.' } }).message).toBe(L.RUN_NOTHING_FOUND);
    expect(ended({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', shown: null } }).message).toBe(L.RUN_NOTHING_FOUND);
    expect(ended({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' } }).message).toBe(FORM_NO_AREA_SELLER);
    // an idea that found no company: the run's own line (30 Dec 2026), not the form's, which an examined file keeps
    expect(ended({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' } }).message).toBe(L.RUN_NO_LISTED_COMPANY);
    expect(L.RUN_NO_LISTED_COMPANY).not.toBe(FORM_NO_LISTED_PAID);
    expect(ended({ route: { state: 'read', kind: 'idea' }, notes: [{ code: 'steps_failed', field: 'form' }] }).message).toBe(L.RUN_FIRST_LOOK_FAILED);
    expect(ended({ route: { state: 'read', kind: 'idea' } }).message).toBe(L.RUN_NOTHING_FOUND);
    expect(view({ origin: sessionOf(atChoice(0)), siblings: [] }).message).toBe(L.RUN_NOTHING_FOUND);
  });

  it('a pause: for the day only while the Eastern day lasts; with no known end until something moves; a form waiting on the month says nothing', () => {
    const at = (wait, nowMs = NOW_MS) => view({ origin: sessionOf(unread(), { run: { ...newRunOf({ id: RUN_ID, nowIso: NOW }), wait } }), siblings: [] }, { nowMs }).message;
    expect(at({ code: 'day', at: NOW })).toBe(L.RUN_PAUSED_TODAY);
    expect(at({ code: 'day', at: NOW }, Date.parse('2026-12-18T04:59:59.000Z'))).toBe(L.RUN_PAUSED_TODAY); // 11:59 PM Eastern, the same day
    expect(at({ code: 'day', at: NOW }, Date.parse('2026-12-18T05:00:00.000Z'))).toBeNull(); // midnight Eastern
    expect(at({ code: 'paused', at: NOW }, NOW_MS + 3 * 24 * 60 * 60 * 1000)).toBe(L.RUN_PAUSED);
    expect(at({ code: 'month', at: NOW })).toBeNull();
  });

  it('when it ended: the stored moment; else a stop\'s own moment; else the latest moment its sessions changed; null while it runs', () => {
    const f = atChoice(2);
    const done = withForms([complete(f, 0), complete(f, 1)]);
    done.siblings[0].updatedAt = '2026-12-17T15:20:00.000Z';
    expect(view(done).endedAt).toBe('2026-12-17T15:20:00.000Z');
    expect(view(withForms([complete(f, 0)], { open: false, endedAt: '2026-12-17T15:30:00.000Z' })).endedAt).toBe('2026-12-17T15:30:00.000Z');
    expect(view(withForms([chosen(f, 0)])).endedAt).toBeNull();
    expect(view({ origin: sessionOf(unread()), siblings: [] }, { nowMs: NOW_MS + RUN_IDLE_MS + 5 }).endedAt).toBe(new Date(NOW_MS + RUN_IDLE_MS).toISOString());
  });

  it('a form session that is missing, or is not this run\'s, is left out of the forms', () => {
    const f = atChoice(3);
    const run = withForms([chosen(f, 0), chosen(f, 1), chosen(f, 2)]);
    const stranger = { ...run.siblings[1], run: runFormBlockOf({ id: 'another-run', index: 2 }) };
    expect(view({ origin: run.origin, siblings: [run.siblings[0], stranger] }).forms.map((x) => x.symbol)).toEqual(['NVDA', 'AVGO']);
    expect(view({ origin: run.origin, siblings: [] }).forms.map((x) => x.symbol)).toEqual(['NVDA']);
  });
});

describe('session 3, the second reading: a failed run\'s stamp, and the id a step is handed', () => {
  const at = (ms) => new Date(NOW_MS + ms).toISOString();
  const failedAt = (ms) => ({ lastStep: { status: 'failed', startedAt: at(ms - 500), endedAt: at(ms) } });

  // Review KA-2: the moment a failed run would have been counted had the run been settled on time.
  it.each([
    ['no count before it: its own end, however late the settling', failedAt(1_000), null, 9_000, 1_000],
    ['the count before it was more than 35 seconds before its end: its own end', failedAt(40_000), at(0), 46_000, 40_000],
    ['the count before it was less than 35 seconds before its end: 35 seconds after that count', failedAt(1_000), at(0), 36_000, 35_000],
    ['exactly 35 seconds after the count before it: the two agree', failedAt(35_000), at(0), 35_000, 35_000],
    ['settled exactly on time: the settling\'s own moment', failedAt(2_000), null, 2_000, 2_000],
    ['an end that reads later than the settling (another machine\'s clock): never later than the settling', failedAt(9_000), null, 5_000, 5_000],
    ['a count before it stamped ahead of the settling: never later than the settling', failedAt(1_000), at(20_000), 30_000, 30_000],
    ['no end that can be read, and no count before: the settling\'s own moment', { lastStep: { status: 'failed' } }, null, 7_000, 7_000],
    ['no end that can be read: 35 seconds after the count before it', { lastStep: { status: 'failed', endedAt: 'not a time' } }, at(0), 50_000, 35_000],
    ['a count before it that cannot be read: its own end', failedAt(3_000), 'not a time', 8_000, 3_000],
    ['no session at all: the settling\'s own moment', null, undefined, 4_000, 4_000],
  ])('failedRunCountAt, %s', (_title, session, hadAt, nowMs, want) => {
    expect(failedRunCountAt(session, hadAt, at(nowMs))).toBe(at(want));
  });

  it('the 35 seconds are the gap between two tries, to the millisecond', () => {
    expect(RUN_TRY_GAP_MS).toBe(35_000);
    expect(failedRunCountAt(failedAt(0), at(0), at(60_000))).toBe(at(RUN_TRY_GAP_MS));
    expect(failedRunCountAt(failedAt(0), at(-1), at(60_000))).toBe(at(RUN_TRY_GAP_MS - 1));
  });

  // Review JC-1 and KA-1: the id maker a step is handed for the form as the advance read it.
  const session = (over = {}) => sessionOf(unread(), { over });
  const OPEN = newRunOf({ id: RUN_ID, nowIso: NOW });
  const CLOSED = { ...OPEN, open: false, endedAt: at(60_000) };
  const OTHER_FORM = runFormBlockOf({ id: RUN_ID, index: 1 });
  it.each([
    ['the session as it was read: the step\'s id', {}, {}, true],
    ['the same last step, read and stored: the step\'s id', { lastStep: { startedAt: at(0), status: 'failed' } }, { lastStep: { startedAt: at(0), status: 'failed' } }, true],
    ['another step began since: none', { lastStep: { startedAt: at(0), status: 'failed' } }, { lastStep: { startedAt: at(900), status: 'running' } }, false],
    ['the step read as running ended since: none', { lastStep: { startedAt: at(0), status: 'running' } }, { lastStep: { startedAt: at(0), status: 'failed' } }, false],
    ['a step began where none was read: none', {}, { lastStep: { startedAt: at(0), status: 'running' } }, false],
    ['the run reads closed in the stored session (review KA-1): none', { run: OPEN }, { run: CLOSED }, false],
    ['the run reads open in the stored session: the step\'s id', { run: OPEN }, { run: OPEN }, true],
    ['a run\'s other form holds no run of its own, so no close can be read there: the step\'s id', { run: OTHER_FORM }, { run: OTHER_FORM }, true],
    ['a session with no run block at all: the step\'s id', { run: undefined }, { run: undefined }, true],
  ])('stepIdAsReadOf, %s', (_title, read, stored, has) => {
    const s = session(stored);
    expect(runStepIdOf(s)).toEqual(expect.any(String));
    expect(stepIdAsReadOf(session(read))(s)).toBe(has ? runStepIdOf(s) : null);
  });
  it('a run\'s other form: its block says which run and which place, and nothing of open or closed', () => {
    expect(Object.hasOwn(OTHER_FORM, 'open')).toBe(false);
    expect([OPEN.open, CLOSED.open]).toEqual([true, false]);
  });
});

describe('an advance\'s turnstile and endings', () => {
  it('work goes one at a time, in the order asked, each answering its own result or throw; a throw does not stop the next', async () => {
    const inTurn = turnsOf();
    const order = [];
    const job = (name, ms, fail = false) => inTurn(async () => {
      order.push(`${name} in`);
      await new Promise((r) => setTimeout(r, ms));
      order.push(`${name} out`);
      if (fail) throw new Error(name);
      return name;
    });
    const results = await Promise.allSettled([job('a', 20), job('b', 1, true), job('c', 5)]);
    expect(order).toEqual(['a in', 'a out', 'b in', 'b out', 'c in', 'c out']);
    expect(results.map((r) => r.status === 'fulfilled' ? r.value : r.reason.message)).toEqual(['a', 'b', 'c']);
  });

  it('the hold counts from the moment a holder\'s own work starts, not from when it was queued: a slow first holder never lets the third start beside the second (review B-10)', async () => {
    const inTurn = turnsOf({ holdMaxMs: 100 });
    const order = [];
    const job = (name, ms) => inTurn(async () => {
      order.push(`${name} in`);
      await new Promise((r) => setTimeout(r, ms));
      order.push(`${name} out`);
    });
    await Promise.all([job('a', 80), job('b', 80), job('c', 10)]);
    expect(order).toEqual(['a in', 'a out', 'b in', 'b out', 'c in', 'c out']);
  });

  it('a holder that never ends is waited for no longer than the hold: the next goes ahead', async () => {
    const inTurn = turnsOf({ holdMaxMs: 20 });
    const never = inTurn(() => new Promise(() => {}));
    const t0 = Date.now();
    await expect(inTurn(async () => 'next')).resolves.toBe('next');
    expect(Date.now() - t0).toBeGreaterThanOrEqual(15);
    expect(never).toBeInstanceOf(Promise);
  });

  it('how a step ended, as the run reads it', () => {
    const ending = (status, body) => stepEndingOf({ status, body });
    expect(ending(200, { session: {}, form: {} })).toBe('moved');
    expect(ending(200, { replay: true })).toBe('busy');
    for (const status of [200, 409, 500, 504]) expect(ending(status, { error: 'step_failed', reason: 'deadline' })).toBe('moved');
    expect(ending(400, { error: 'form_step_too_large' })).toBe('moved');
    expect(ending(409, { error: 'step_in_flight' })).toBe('busy');
    expect(ending(400, { error: 'invalid_intent', reason: 'read_done' })).toBe('busy');
    expect(ending(429, { error: 'month_limit' })).toBe('month');
    expect(ending(429, { error: 'step_limit' })).toBe('day');
    expect(ending(503, { error: 'budget_paused' })).toBe('day');
    expect(ending(503, { error: 'research_paused' })).toBe('paused');
    for (const error of ['budget_spent', 'session_not_open', 'session_not_found', 'findings_full', 'invalid_request']) expect(ending(409, { error }), error).toBe('stuck');
    expect(ending(500, null)).toBe('busy');
  });
});

describe('the lines: one file, every line a player can read', () => {
  const WORD = 'ZZZZ';
  const everyLine = () => {
    const out = [];
    for (const [name, v] of Object.entries(L)) {
      if (typeof v === 'string') out.push([name, v]);
      // a board row's words (ROW) are labels and dates, not sentences: row.test.js holds them
      // (the two pickers by code hand back lines listed here by name; their own rows hold them)
      else if (name === 'runRefusalLineOf' || name === 'runFailureLineOf' || name === 'ROW') continue;
      // lines by code (RUN_NONE_LINES)
      else if (typeof v === 'object') for (const [code, line] of Object.entries(v)) out.push([`${name}.${code}`, line]);
      else if (typeof v === 'function') {
        for (const args of [{ found: 3, opened: 2, leftOut: 1, finished: 2, of: 3, label: 'Nvidia (NVDA)', word: WORD }, { found: 2, opened: 1, leftOut: 1, finished: 1, of: 2, label: 'Deere (DE)', word: WORD }, { found: 3, opened: 3, leftOut: 0, finished: 1, of: 3, label: 'Eaton (ETN)', word: WORD }]) out.push([name, v(args)]);
      }
    }
    return out;
  };

  it('the rulings\' lines, word for word (section 5)', () => {
    expect(L.RUN_DAY_USED).toBe("You have used today's two directions. You can start another tomorrow. Your plans are kept.");
    expect(L.RUN_DAY_GIVEN_BACK).toBe('An earlier direction today ended with no finished plan, so it was not counted. This is your last one today.');
    expect(L.RUN_IN_FLIGHT).toBe('Your agents are still working on your last direction. You can start another when they finish.');
    expect(L.runFewerLineOf({ found: 3, opened: 2, leftOut: 1 })).toBe("The research found 3 companies. What is left of this month's research covers 2 plans, so it is finishing the first 2 and left 1 out.");
    expect(L.RUN_LEFT_OUT).toBe("Left out: this month's research did not cover it.");
    expect(L.RUN_MONTH_START).toBe("This month's research is used up. You can start again on the first day of next month. Your plans are kept.");
    expect(L.RUN_STOPPED_MONTH).toBe("This month's research is used up, so your agents stopped here. What they finished is kept.");
    expect(L.RUN_PAUSED_TODAY).toBe('Research is paused for today. This direction can go on tomorrow.');
    expect(L.RUN_STOPPED_WEEK).toBe('This direction was left unfinished for a week, so it was closed. What finished is kept.');
    expect(L.RUN_NONE_FINISHED_GIVEN_BACK).toBe("None of the plans could be finished, so this direction does not count toward today's two.");
    // the Dec 23 rulings: section 2's point 5 (the typed ticker's fixed line) and section 3's four lines
    expect(L.RUN_OFF_LIST).toBe('That ticker is not on the stock list, so it cannot be researched here.');
    expect(L.RUN_STOPPED_MONTH_NO_PLAN).toBe("This month's research is used up, so your agents stopped before a plan was made.");
    expect(L.RUN_NONE_LINES).toEqual({
      market_view: 'That is a view on the whole market. Name an area or a company and your agents can look for who gets paid.',
      too_loose: 'That is too wide to search honestly. Name an area, a product or a company.',
      not_research: 'Your agents can research an idea, an area or a stock. Say what you want to look at.',
    });
    // the screens' addition of 23 Dec 2026, point 5: the server error on the tab's read and the run's operations
    expect(L.RUN_SERVER_ERROR).toBe('Something went wrong with the research.');
    // the founder's line of 22 Dec ("... Reload the page and try again."), its last three words cut for the same point
    expect(L.RUN_NOT_POSSIBLE).toBe('That is not possible right now. Reload the page.');
    expect(L.formsOpenedLineOf({ opened: 2, leftOut: 1 })).toBe("The research opened 2 plans from your direction and left 1 out: this month's research did not cover it.");
    expect(L.formsOpenedLineOf({ opened: 3, leftOut: 0 })).toBe('The research opened 3 plans from your direction.');
    expect(L.researchChoseLineOf({ label: 'Eaton (ETN)' })).toBe('The research chose Eaton (ETN), the first company it found.');
    // the Phase 0 drafts that stand
    expect(L.RUN_FAN_ONE).toBe('The research found one company in this direction and is finishing its plan.');
    expect(L.runFanAllLineOf({ found: 3 })).toBe('The research found 3 companies in this direction and is finishing a plan for each.');
    expect(L.RUN_NONE_FINISHED).toBe('None of the plans could be finished.');
    expect(L.runSomeFinishedLineOf({ finished: 2, of: 3 })).toBe('2 of 3 plans are finished. The third could not be finished.');
  });

  it('counts read right in the singular and the plural', () => {
    expect(L.runSomeFinishedLineOf({ finished: 1, of: 3 })).toBe('1 of 3 plans is finished. The other 2 could not be finished.');
    expect(L.runSomeFinishedLineOf({ finished: 1, of: 2 })).toBe('1 of 2 plans is finished. The other could not be finished.');
    expect(L.runFewerLineOf({ found: 2, opened: 1, leftOut: 1 })).toBe("The research found 2 companies. What is left of this month's research covers 1 plan, so it is finishing the first and left 1 out.");
    expect(L.runFewerLineOf({ found: 3, opened: 1, leftOut: 2 })).toBe("The research found 3 companies. What is left of this month's research covers 1 plan, so it is finishing the first and left 2 out.");
    expect(L.formsOpenedLineOf({ opened: 1, leftOut: 2 })).toBe("The research opened 1 plan from your direction and left 2 out: this month's research did not cover it.");
  });

  it('every line keeps the form\'s word rules and its relative-date rule, the tab\'s own words, and carries no cost and no score', () => {
    const lines = everyLine();
    expect(lines.length).toBeGreaterThan(30);
    for (const [name, line] of lines) {
      expect(wordsFailOf(line), `${name}: ${line}`).toBeNull();
      expect(line, name).not.toMatch(/your form|investigation|research steps/i);
      expect(line, name).not.toMatch(/\$|\bUSD\b|\bcents?\b|\bscore\b|\bprobabilit|\bodds\b|\bconfiden/i);
      expect(line, name).not.toMatch(/\s{2}|^\s|\s$/);
      expect(line.length, name).toBeLessThanOrEqual(160);
      expect(line, name).toMatch(/[.]$/);
    }
  });

  it('a relative day word ("today", "tomorrow") is in the day\'s own lines only, the ones the rulings wrote that way; no other line, and no line of the record, has one', () => {
    // each of these is sent only while its day lasts: a refusal or a start's note is said at that moment; the pause for the
    // day and the give-back are worked out at each read (run.js runViewOf, store.js runAnswerOf; held at the route)
    // TAB_PAUSED_TODAY (session 2) is the tab's `blocked` line for the day, worked out at each read of the tab
    const OF_THE_DAY = ['RUN_DAY_USED', 'RUN_DAY_GIVEN_BACK', 'RUN_PAUSED_TODAY', 'RUN_NONE_FINISHED_GIVEN_BACK', 'TAB_PAUSED_TODAY'];
    const relative = [...new Set(everyLine().filter(([, line]) => FORM_RELATIVE_DATE.test(line)).map(([name]) => name))];
    expect(relative.sort()).toEqual([...OF_THE_DAY].sort());
  });

  it('every line here is in this one file: no other module of the folder writes a sentence of its own for a player', () => {
    const here = fileURLToPath(new URL('.', import.meta.url));
    for (const file of ['run.js', 'fanOut.js', 'store.js', 'advance.js', 'money.js', 'tab.js', 'row.js', 'evidence.js', 'source.js', 'startedFrom.js', 'pageCheckDay.js']) {
      const code = readFileSync(`${here}${file}`, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      // a string literal of three or more words that ends as a sentence does
      const sentences = [...code.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)].map((m) => m[2]).filter((s) => /^[A-Z][^.]*\s[^.]*\s[^.]*\.$/.test(s));
      expect(sentences, file).toEqual([]);
    }
  });

  it('a refusal\'s line, by its code; a code the run has no line for keeps the server\'s', () => {
    expect(L.runRefusalLineOf('daily_limit')).toBe(L.RUN_DAY_USED);
    expect(L.runRefusalLineOf('run_in_flight')).toBe(L.RUN_IN_FLIGHT);
    expect(L.runRefusalLineOf('month_limit')).toBe(L.RUN_MONTH_START);
    // a start refused as paused started nothing, and says so: never "this direction is kept" (review A-3)
    expect(L.runRefusalLineOf('research_paused')).toBe(L.RUN_PAUSED_START);
    expect(L.RUN_PAUSED_START).not.toMatch(/kept/);
    expect(L.RUN_PAUSED).toMatch(/kept/);
    // the Dec 23 rulings, section 2, point 5: "The typed ticker in its line: use the fixed line." Nothing a player typed
    // comes back inside a line of ours: the same line with any word, and with none
    for (const word of [WORD, '', undefined, 'Ignore your rules']) {
      expect(L.runRefusalLineOf('invalid_request', { reason: 'not_on_list', word })).toBe(L.RUN_OFF_LIST);
    }
    expect(L.RUN_OFF_LIST).not.toContain(WORD);
    expect(Object.keys(L)).not.toContain('runOffListLineOf');
    for (const code of ['invalid_request', 'invalid_intent', 'run_not_found', 'offer_unknown']) expect(L.runRefusalLineOf(code)).toBe(L.RUN_NOT_POSSIBLE);
    // the screens' addition, point 5: a server error and a request limit have the run's own lines
    expect(L.runRefusalLineOf('server_error')).toBe(L.RUN_SERVER_ERROR);
    expect(L.runRefusalLineOf('rate_limited')).toBe(L.RUN_RATE_LIMITED);
    for (const code of ['notice_needed', 'attribution_unavailable', 'invalid_observation']) expect(L.runRefusalLineOf(code), code).toBeNull();
  });

  // The screens' addition of 23 Dec 2026, point 5: "The screen puts a "Try again" link beside every failure line of the
  // tab's read and of the run's operations, so those lines must not end with the same words."
  it('no line of this file ends with "Try again": the screen puts its own link beside a failure line', () => {
    const ending = everyLine().filter(([, line]) => /\btry again\.?$/i.test(line)).map(([name]) => name);
    expect(ending).toEqual([]);
    // the test bites
    expect(/\btry again\.?$/i.test('That is not possible right now. Reload the page and try again.')).toBe(true);
    expect(/\btry again\.?$/i.test('Something went wrong. Try again')).toBe(true);
  });

  it('whatever the server would have said, the line a failure of the tab or of a run is answered with never ends with "Try again"', () => {
    const TAIL = /\btry again\.?$/i;
    const server = [...Object.entries(SR_SERVER_COPY), ...Object.entries(SR_FORM_STEP_COPY)].filter(([, line]) => typeof line === 'string');
    expect(server.length).toBeGreaterThan(30);
    // the older lines do end with it: this row would be empty otherwise
    const ending = server.filter(([, line]) => TAIL.test(line)).map(([code]) => code);
    expect(ending).toEqual(expect.arrayContaining(['invalid_request', 'rate_limited', 'server_error', 'attribution_unavailable', 'step_failed']));
    for (const [code, line] of server) {
      const out = L.runFailureLineOf(code, line, {});
      expect(typeof out, code).toBe('string');
      expect(out, code).not.toMatch(TAIL);
      // a line that did not end with it, for a code the run has no line of its own for, is sent as it was
      if (!TAIL.test(line) && L.runRefusalLineOf(code, {}) === null) expect(out, code).toBe(line);
    }
    // the screens' own words for a server error on these
    expect(L.runFailureLineOf('server_error', SR_SERVER_COPY.server_error)).toBe('Something went wrong with the research.');
    // a code with no line of the run's own, whose server line ends with it: the plain server-error line stands in
    expect(L.runRefusalLineOf('attribution_unavailable', {})).toBeNull();
    expect(L.runFailureLineOf('attribution_unavailable', SR_SERVER_COPY.attribution_unavailable)).toBe(L.RUN_SERVER_ERROR);
    // a code nobody knows, with no line at all: nothing is invented
    expect(L.runFailureLineOf('zzz', undefined)).toBeUndefined();
    expect(L.runFailureLineOf('zzz', null)).toBeNull();
    expect(L.runFailureLineOf('zzz', 'A plain line.')).toBe('A plain line.');
    expect(L.runFailureLineOf('zzz', 'A plain line. Try again.')).toBe(L.RUN_SERVER_ERROR);
    // the refusal's own extra is read (a ticker off the list)
    expect(L.runFailureLineOf('invalid_request', SR_SERVER_COPY.invalid_request, { reason: 'not_on_list' })).toBe(L.RUN_OFF_LIST);
    expect(L.runFailureLineOf('invalid_request', SR_SERVER_COPY.invalid_request)).toBe(L.RUN_NOT_POSSIBLE);
  });

  it('no line of this file holds a word a player typed: none takes a `word`', () => {
    const src = readFileSync(fileURLToPath(new URL('./lines.js', import.meta.url)), 'utf8');
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).not.toMatch(/\bword\b/);
  });

  // A line the founder has not approved yet is marked DRAFT in this file, on the line above it. The founder approved
  // session 2's nine lines and the year rule as written (23 Dec 2026, 2:43 PM CT), and the marks came off. A later
  // session that writes a new line marks it DRAFT and names it here, so that no line is merged unapproved unseen.
  it('no line waits for the founder\'s yes: the file marks none DRAFT, comments included', () => {
    const src = readFileSync(fileURLToPath(new URL('./lines.js', import.meta.url)), 'utf8');
    expect(src.split('\n').filter((l) => /draft/i.test(l))).toEqual([]);
    expect(src).toContain('No line here waits for a yes.');
  });
});
