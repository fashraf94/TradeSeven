// @vitest-environment jsdom
//
// Shared Research B7b — THE FIVE QUESTIONS' FRAME, rendered from the server's own answers (switch on:
// __fixtures__/questionsAnswers.json, composed by questionsAnswers.test.js; switch off: B4's thesisAnswers.json). No
// network: fetchWithAuth is the fake route, and every row checks the exact bodies sent. A row per K-row of the build
// prompt (K-2 to K-16), K-4's once-per-open, its edit and its refusal line, K-6's open-question rule, K-13 never
// jumping, K-14's save behaviour (every refusal, stale, uncertain), K-15's five answers and point against, and one
// request at a time. The words of every table are pinned in questionsView.test.js; today's screens, byte for byte, in
// SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchWithAuth = vi.hoisted(() => vi.fn());
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth }));
const transitionHypothesis = vi.hoisted(() => vi.fn());
vi.mock('../../services/hypothesisVersionService', () => ({ transitionHypothesis }));
const equipLoadoutBook = vi.hoisted(() => vi.fn());
vi.mock('../../services/loadoutService', () => ({ equipLoadoutBook }));

const { default: Body } = await import('./SharedResearchSheetBody');
const { SR_COPY: COPY } = await import('./sharedResearchCopy');
const kit = await import('./__fixtures__/srKit');
const { default: QA } = await import('./__fixtures__/questionsAnswers.json');
const { default: TA } = await import('./__fixtures__/thesisAnswers.json');
const { fakeServer, mount, flush, click, typeInto, press, $, $$, textOf, deferred, NETWORK } = kit;
const Q = COPY.questions;
const B = COPY.builder;

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let mounted = [];
let server;
const keep = (m) => { mounted.push(m); return m; };
beforeEach(() => {
  server = fakeServer({ list: TA.listEmpty, question: QA.proposeLimited });
  fetchWithAuth.mockImplementation(server.fetch);
  transitionHypothesis.mockResolvedValue({});
  equipLoadoutBook.mockResolvedValue({});
});
afterEach(() => { for (const m of mounted) m.unmount(); mounted = []; vi.clearAllMocks(); vi.useRealTimers(); });

async function openOn(get, routes = {}, props = {}) {
  server.set('get', get);
  for (const [k, v] of Object.entries(routes)) server.set(k, v);
  const m = keep(mount(<Body mode="session" sessionId={get.body.session.sessionId} agentName="Atlas" agentId="agent-fixture-1" phone onClose={vi.fn()} {...props} />));
  await flush();
  return m;
}
const tap = async (sel) => { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error(`no ${sel}`); click(el); await flush(); };
const last = (key) => server.sent(key).at(-1)?.body;
const rowOf = (id) => $(`[data-sr-q-rows] [data-sr-q-row="${id}"]`);
const openRow = () => $('[data-sr-q-rows] [data-sr-q-open="true"]')?.getAttribute('data-sr-q-row') ?? null;
const panel = (id) => $(`[data-sr-q-panel="${id}"]`);
const lineOf = (id) => rowOf(id)?.querySelector('[data-sr-q-line]')?.textContent.replace(/^ · /, '') ?? null;
const frame = () => $('[data-sr-q-frame]');
const sid = (k) => QA[k].body.session.sessionId;
const qOf = (k, id) => QA[k].body.thesis.questions.find((q) => q.id === id);

describe('K-2: which screen — the answer decides, never the switch', () => {
  it('an answer carrying thesis.questions draws the frame and none of today\'s builder', async () => {
    await openOn(QA.ownGetProposed);
    expect(frame()).toBeTruthy();
    expect($('[data-sr-card]')).toBeNull();
    expect($('[data-sr-builder]')).toBeNull();
    expect($$('[data-sr-q-rows] > [data-sr-q-row]').map((r) => r.getAttribute('data-sr-q-row'))).toEqual(['real', 'who', 'why', 'breaks', 'know']);
  });
  it.each([
    ['mid-way', 'walkGetConfirmWhy', '[data-sr-card]'],
    ['ready', 'walkGetReady', '[data-sr-ready]'],
    ['an own-words open', 'walkGetOpen', '[data-sr-card]'],
  ])('an answer without thesis.questions (%s) draws today\'s screen, no frame', async (_l, k, sel) => {
    await openOn(TA[k]);
    expect($(sel)).toBeTruthy();
    expect(frame()).toBeNull();
    expect(server.sent('question')).toHaveLength(0);
  });
  it('today\'s saved answer draws today\'s saved screen with no five answers', async () => {
    await openOn(TA.walkGetSaved);
    expect($('[data-sr-thesis-saved]')).toBeTruthy();
    expect($('[data-sr-saved-answers]')).toBeNull();
  });
});

describe('K-3: the top — the investigation\'s question, always there, and one steps-left count', () => {
  it('own words: the stored question with Edit; the steps count and its pips are the server\'s', async () => {
    await openOn(QA.ownGetCheckNone);
    expect($('[data-sr-q-question]').textContent).toBe(QA.ownGetCheckNone.body.session.question.text);
    expect($('[data-sr-q-question]').getAttribute('data-sr-q-question')).toBe('stored');
    expect($('[data-sr-q-edit]')).toBeTruthy();
    const s = QA.ownGetCheckNone.body.session;
    const left = s.stepBudget - s.stepsUsed;
    expect($('[data-sr-q-steps]').textContent).toContain(Q.stepsLeft(left, s.stepBudget));
    expect($$('[data-sr-q-pip="left"]')).toHaveLength(left);
    expect($$('[data-sr-q-steps] [data-sr-q-pip]')).toHaveLength(s.stepBudget);
    expect($('[data-sr-q-top]').style.position).toBe('sticky');
  });
  it('a story: the record\'s question, no Edit', async () => {
    await openOn(QA.storyGetChecked);
    expect($('[data-sr-q-question]').textContent).toBe(QA.storyGetChecked.body.record.question);
    expect($('[data-sr-q-edit]')).toBeNull();
    expect(server.sent('question')).toHaveLength(0);
  });
});

describe('K-4: the working question — proposed once per sheet open, edited with set', () => {
  it('own words with no question: one propose, through the single run; the player\'s words until the answer; then the question', async () => {
    const held = deferred();
    await openOn(QA.ownGetOpen, { question: () => held.promise });
    expect(server.sent('question').map((c) => c.body)).toEqual([{ action: 'question', sessionId: sid('ownGetOpen'), mode: 'propose' }]);
    expect($('[data-sr-q-question]').textContent).toBe(QA.ids.own.observation);
    // one request at a time: nothing else goes out while the propose is in flight
    expect($('[data-sr-research="verify_source"]').disabled).toBe(true);
    click($('[data-sr-research="verify_source"]'));
    await flush();
    expect(server.sent('step')).toHaveLength(0);
    held.resolve(QA.ownProposed);
    await flush();
    expect($('[data-sr-q-question]').textContent).toBe(QA.ownProposed.body.question.text);
    expect(server.sent('question')).toHaveLength(1);
  });
  it('never twice in one open — a null answer, re-renders and later answers send no second propose; a new open sends one again', async () => {
    const m = await openOn(QA.ownGetOpen, { question: QA.proposeLimited, step: QA.ownCheckNone });
    expect(server.sent('question')).toHaveLength(1);
    expect($('[data-sr-q-question]').textContent).toBe(QA.ids.own.observation); // null: the player's words stay, no error
    expect($$('[role="alert"]')).toHaveLength(0);
    m.rerender(<Body mode="session" sessionId={sid('ownGetOpen')} agentName="Atlas" agentId="agent-fixture-1" phone onClose={vi.fn()} />);
    await flush();
    await tap('[data-sr-research="verify_source"]');
    expect(server.sent('step')).toHaveLength(1);
    expect(server.sent('question')).toHaveLength(1);
    m.unmount();
    mounted = mounted.filter((x) => x !== m);
    await openOn(QA.ownGetOpen, { question: QA.proposeLimited });
    expect(server.sent('question')).toHaveLength(2);
  });
  it('a propose that fails (no answer) shows nothing and is not sent again in this open', async () => {
    await openOn(QA.ownGetOpen, { question: NETWORK });
    expect(server.sent('question')).toHaveLength(1);
    expect($$('[role="alert"]')).toHaveLength(0);
    expect($('[data-sr-q-question]').textContent).toBe(QA.ids.own.observation);
  });
  it.each([
    ['a session that holds its question', () => QA.ownGetProposed],
    ['a story', () => QA.storyGetOpen],
    ['a saved investigation', () => QA.ownGetSaved],
  ])('no propose for %s', async (_l, get) => {
    await openOn(get());
    expect(server.sent('question')).toHaveLength(0);
  });
  it('Edit sends set with the player\'s words; the answer\'s question is drawn', async () => {
    await openOn(QA.ownGetProposed, { question: QA.ownEdited });
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), `  ${QA.ids.own.sampleQuestion}  `);
    await tap('[data-sr-q-edit-save]');
    expect(last('question')).toEqual({ action: 'question', sessionId: sid('ownGetProposed'), mode: 'set', text: QA.ids.own.sampleQuestion });
    expect($('[data-sr-q-edit-box]')).toBeNull();
    expect($('[data-sr-q-question]').textContent).toBe(QA.ids.own.sampleQuestion);
  });
  it('a refused edit draws the server\'s line under the box and keeps the box', async () => {
    await openOn(QA.ownGetProposed, { question: QA.setRefused });
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), 'Why?');
    await tap('[data-sr-q-edit-save]');
    expect($('[data-sr-q-edit-refused]').textContent).toBe('A question is 1 to 140 characters.');
    expect($('[data-sr-q-edit-box]')).toBeTruthy();
  });
  it('Save the question is held for an empty edit and one over 140 characters', async () => {
    await openOn(QA.ownGetProposed);
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), '   ');
    expect($('[data-sr-q-edit-save]').disabled).toBe(true);
    typeInto($('[data-sr-q-edit-box]'), 'x'.repeat(141));
    expect($('[data-sr-q-edit-save]').disabled).toBe(true);
    typeInto($('[data-sr-q-edit-box]'), 'x'.repeat(140));
    expect($('[data-sr-q-edit-save]').disabled).toBe(false);
  });
});

describe('K-5: the five rows — one open, every other one line, the state mark from `state`', () => {
  it.each([
    ['ownGetCheckNone'], ['getStaleSegment'], ['ownGetWhy'], ['storyGetReady'], ['getIncompleteWhy'],
  ])('%s: each row\'s mark is the server\'s state (a partly question with nothing set, a stale segment under set names)', async (k) => {
    await openOn(QA[k]);
    for (const q of QA[k].body.thesis.questions) {
      expect(rowOf(q.id).getAttribute('data-sr-q-state'), q.id).toBe(q.state);
      expect(rowOf(q.id).querySelector('[data-sr-q-dot]').getAttribute('data-sr-q-dot'), q.id).toBe(q.state);
    }
  });
  it('a closed row is one line — its question and its answer, cut short — and only question 2 takes a second line (the research company)', async () => {
    await openOn(QA.ownGetAgainst);
    expect(openRow()).toBe('breaks');
    expect(lineOf('real')).toBe(QA.ownGetAgainst.body.record.findings.find((f) => f.findingId === qOf('ownGetAgainst', 'real').check.lead).fact);
    expect(lineOf('who')).toBe('Corning Incorporated (GLW)');
    expect(lineOf('why')).toBe(QA.ownGetAgainst.body.thesis.parts.why.shared);
    expect(lineOf('know')).toBe(Q.nextResults);
    const cut = rowOf('real').querySelector('[data-sr-q-line]').style;
    expect([cut.whiteSpace, cut.overflow, cut.textOverflow]).toEqual(['pre', 'hidden', 'ellipsis']);
    expect($$('[data-sr-q-rows] [data-sr-q-research-mark]')).toHaveLength(1);
    expect(rowOf('who').querySelector('[data-sr-q-research-mark]').textContent).toBe(Q.researchCompany);
  });
  it('tapping a row opens it; tapping the open row closes it', async () => {
    await openOn(QA.ownGetCheckNone);
    expect(openRow()).toBe('who');
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    expect(openRow()).toBe('know');
    expect(panel('know')).toBeTruthy();
    expect(panel('who')).toBeNull();
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    expect(openRow()).toBeNull();
  });
});

describe('K-6: which question is open', () => {
  it('a fresh draw opens the server\'s nextQuestion — not the first question not answered', async () => {
    await openOn(QA.ownGetCheckNone);
    expect(qOf('ownGetCheckNone', 'real').state).toBe('partly');
    expect(QA.ownGetCheckNone.body.thesis.nextQuestion).toBe('who');
    expect(openRow()).toBe('who');
  });
  it('after an answer the open question is the new nextQuestion; a tapped row stays open while nextQuestion stands and gives way when it changes', async () => {
    await openOn(QA.ownGetCheckNone, { step: [QA.ownMap, QA.ownNames], card: QA.ownSegment });
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    await tap('[data-sr-research="map_segments"]'); // the map: nextQuestion stays who
    expect(QA.ownMap.body.thesis.nextQuestion).toBe('who');
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    expect(openRow()).toBe('know');
    // a free tap whose answer keeps nextQuestion: the tapped row stays
    server.set('card', QA.ownSegment);
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    await tap('[data-sr-free="confirm:segment"]');
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    server.set('step', QA.ownNames);
    expect(QA.ownNames.body.thesis.nextQuestion).toBe('who');
  });
  it('when nextQuestion changes, it opens by itself', async () => {
    await openOn(QA.ownGetNames, { card: QA.ownNamed });
    await tap(rowOf('real').querySelector('[data-sr-q-head]'));
    expect(openRow()).toBe('real');
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    await tap('[data-sr-free="confirm:names"]');
    expect(QA.ownNamed.body.thesis.nextQuestion).toBe('why');
    expect(openRow()).toBe('why');
  });
  it('nextQuestion null: nothing opens by itself', async () => {
    await openOn(QA.ownGetReady);
    expect(QA.ownGetReady.body.thesis.nextQuestion).toBeNull();
    expect(openRow()).toBeNull();
    expect($('[data-sr-q-panel]')).toBeNull();
  });
});

describe('K-7: inside the open question', () => {
  it('in order: the last report, that step\'s reply (two lines with More), the answer, the offers, "Or tap another row"', async () => {
    await openOn(QA.ownGetMap);
    const p = panel('who');
    const order = ['[data-sr-q-last-report]', '[data-sr-q-reply]', '[data-sr-free^="set:segment"], [data-sr-free="confirm:segment"]', '[data-sr-q-offer]', '[data-sr-q-tap-another]']
      .map((sel) => [...p.querySelectorAll('*')].indexOf(p.querySelector(sel)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(p.querySelector('[data-sr-q-reply]').getAttribute('data-sr-said-folded')).toBe('true');
    expect(p.querySelector('[data-sr-q-reply]').textContent).toContain(QA.ownGetMap.body.session.exchanges.filter((x) => x.report?.question === 'who').at(-1).text);
    expect(p.querySelector('[data-sr-q-tap-another]').textContent).toBe(Q.tapAnother);
  });
  it.each([['ownGetProposed'], ['ownGetMap'], ['ownGetNamed'], ['ownGetWhyConfirmed'], ['ownGetAgainst'], ['storyGetChecked']])('%s: each question offers exactly its research choices, none other', async (k) => {
    await openOn(QA[k]);
    for (const q of QA[k].body.thesis.questions) {
      if (openRow() !== q.id) await tap(rowOf(q.id).querySelector('[data-sr-q-head]'));
      const want = QA[k].body.thesis.choices.research.filter((g) => g.question === q.id).map((g) => `${g.goal}${g.part ? `:${g.part}` : ''}`);
      expect($$('[data-sr-research]', panel(q.id)).map((b) => b.getAttribute('data-sr-research')), `${k} ${q.id}`).toEqual(want);
    }
  });
  it('the answer as today\'s part panel draws it: question 2 its segment and names, question 5 the checkpoint and the time frame', async () => {
    await openOn(QA.ownGetReady);
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-panel="segment"]', panel('who'))).toBeTruthy();
    expect($('[data-sr-panel="names"]', panel('who'))).toBeTruthy();
    expect($('[data-sr-panel-close]', panel('who'))).toBeNull(); // open inside its question: no close
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-q-checkpoint]', panel('know')).textContent).toContain(Q.checkpointOne('Corning Incorporated'));
    expect($('[data-sr-panel="timeFrame"]', panel('know'))).toBeTruthy();
  });
  it('the point against under answer 4 while the why is set; never in question 3; never on an unset why (a kept one, C7 R-6)', async () => {
    await openOn(QA.ownGetAgainst);
    expect($('[data-sr-against]', panel('breaks')).textContent).toContain(QA.ownGetAgainst.body.thesis.parts.why.against.text);
    await tap(rowOf('why').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-against]', panel('why'))).toBeNull();
    for (const m of mounted) m.unmount();
    mounted = [];
    await openOn(QA.getWhyClearedKeptAgainst);
    expect(QA.getWhyClearedKeptAgainst.body.thesis.parts.why).toMatchObject({ state: 'unset', against: { text: expect.any(String) } });
    if (openRow() !== 'breaks') await tap(rowOf('breaks').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-against]', panel('breaks'))).toBeNull();
  });
  it('a free choice is sent as offered with the rev the player saw; a Change that clears others asks first, in its question', async () => {
    await openOn(QA.ownGetAgainst, { card: QA.ownWrongIf });
    const pick = QA.ownGetAgainst.body.thesis.choices.free.find((c) => c.op === 'confirm' && c.part === 'wrongIf');
    await tap(`[data-sr-q-panel="breaks"] [data-sr-free="confirm:wrongIf"]`);
    expect(last('card')).toMatchObject({ action: 'card', sessionId: sid('ownGetAgainst'), rev: QA.ownGetAgainst.body.thesis.rev, op: 'confirm', part: 'wrongIf', value: pick.value });
    for (const m of mounted) m.unmount();
    mounted = [];
    await openOn(QA.ownGetReady);
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    const sent = server.sent('card').length;
    await tap('[data-sr-q-panel="who"] [data-sr-change="segment"]');
    expect($('[data-sr-clear-confirm="segment"]', panel('who'))).toBeTruthy();
    expect(server.sent('card')).toHaveLength(sent);
  });
});

describe('K-8: a step\'s report', () => {
  it('Added: the lead finding\'s fact and "· and 1 more"; Still open: "Nothing on this question." once answered', async () => {
    await openOn(QA.ownGetCheckFound);
    await tap(rowOf('real').querySelector('[data-sr-q-head]'));
    const r = QA.ownGetCheckFound.body.session.exchanges.filter((x) => x.report?.question === 'real').at(-1).report;
    const lead = QA.ownGetCheckFound.body.record.findings.find((f) => f.findingId === r.added.leadFindingId).fact;
    expect($('[data-sr-q-report-line="added"]', panel('real')).textContent).toBe(`${Q.added}${lead} ${Q.andMore(1)}`);
    expect($('[data-sr-q-report-line="still-open"]', panel('real')).textContent).toBe(`${Q.stillOpen}${Q.nothingOnThis}`);
  });
  it('neither a lead nor anything landed: "Nothing new this step."; Still open: the first missing item as it stands now', async () => {
    await openOn(QA.ownGetCheckNone);
    await tap(rowOf('real').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-q-report-line="added"]', panel('real')).textContent).toBe(`${Q.added}${Q.nothingNew}`);
    expect($('[data-sr-q-report-line="still-open"]', panel('real')).textContent).toBe(`${Q.stillOpen}${Q.stillOpenBy.no_source_found()}`);
  });
  it('no lead, something landed: its phrase ("Atlas\'s pick for the time frame")', async () => {
    await openOn(QA.ownGetPickTimeFrame);
    if (openRow() !== 'know') await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-q-report-line="added"]', panel('know')).textContent).toBe(`${Q.added}Atlas’s pick for the time frame`);
  });
  it('a step that added only an unsourced finding names none of it', async () => {
    await openOn(QA.getNoAgainst);
    if (openRow() !== 'breaks') await tap(rowOf('breaks').querySelector('[data-sr-q-head]'));
    const added = $('[data-sr-q-report-line="added"]', panel('breaks')).textContent;
    expect(added).toBe(`${Q.added}${Q.nothingSourceBacked}`); // C8 W-5 (was "Nothing new this step.")
    for (const f of QA.getNoAgainst.body.record.findings.filter((x) => x.status !== 'verified')) expect(added.includes(f.fact)).toBe(false);
  });
  it('a typed direction whose report names no question shows it in the conversation, in no question', async () => {
    await openOn(QA.getDirectionNothing);
    expect($('[data-sr-q-null-report]')).toBeNull(); // the disclosure is closed
    for (const id of ['real', 'who', 'why', 'breaks', 'know']) {
      if (openRow() !== id) await tap(rowOf(id).querySelector('[data-sr-q-head]'));
      expect($('[data-sr-q-null-report]', panel(id))).toBeNull();
    }
    await tap('[data-sr-q-conversation] button[aria-expanded]');
    expect($('[data-sr-q-conversation] [data-sr-q-null-report]')).toBeTruthy();
    expect($('[data-sr-q-conversation] [data-sr-q-null-report] [data-sr-q-report-line="still-open"]')).toBeNull();
  });
});

describe('K-9: the purpose line before every step; a step and a free action never alike; no cost label', () => {
  it('each step draws "Question {n} · {question}" and its line from the card, then the step with its pip; the label is today\'s', async () => {
    await openOn(QA.ownGetWhyConfirmed);
    expect(openRow()).toBe('breaks');
    const offer = $('[data-sr-research="find_against"]', panel('breaks')).closest('[data-sr-q-offer]');
    expect($('[data-sr-q-purpose-head]', offer).textContent).toBe('Question 4 · What could break it?');
    expect($('[data-sr-q-purpose]', offer).textContent).toBe(Q.purpose.find_against('GLW'));
    expect($('[data-sr-q-purpose]', offer).textContent).not.toBe(QA.ownGetWhyConfirmed.body.session.exchanges.at(-2).text);
    expect($('[data-sr-research="find_against"] [data-sr-q-pip="step"]')).toBeTruthy();
    expect($('[data-sr-research="find_against"]').textContent).toBe(`${B.goals.find_against}→`);
  });
  it.each([['ownGetProposed'], ['ownGetMap'], ['ownGetAgainst'], ['ownGetReady'], ['storyGetReady']])('%s: no button carries a cost label; free actions have no pip', async (k) => {
    await openOn(QA[k]);
    for (const id of ['real', 'who', 'why', 'breaks', 'know']) {
      if (openRow() !== id) await tap(rowOf(id).querySelector('[data-sr-q-head]'));
      expect($$('[data-sr-cost]', frame()), `${k} ${id}`).toEqual([]);
      for (const b of $$('button', frame())) expect(/\b1 step\b|\bfree\b/i.test(b.textContent), b.textContent).toBe(false);
      for (const b of $$('[data-sr-free]', frame())) expect(b.querySelector('[data-sr-q-pip]')).toBeNull();
    }
  });
  it('tapping a step sends it as offered', async () => {
    await openOn(QA.ownGetWhyConfirmed, { step: QA.ownAgainst });
    await tap('[data-sr-research="find_against"]');
    expect(last('step')).toMatchObject({ action: 'step', sessionId: sid('ownGetWhyConfirmed'), intent: 'build', goal: 'find_against' });
    expect(last('step')).not.toHaveProperty('part');
  });
});

describe('K-10, K-11, K-12: the theme in question 1; the research company; the conversation kept', () => {
  it('the theme\'s suggestion, Use it and Write your own sit in question 1\'s panel; Use it sends the server\'s confirm', async () => {
    await openOn(QA.ownGetCheckFound, { card: QA.ownGetCheckFound });
    await tap(rowOf('real').querySelector('[data-sr-q-head]'));
    const line = $('[data-sr-theme-line]', panel('real'));
    expect(line).toBeTruthy();
    expect($('[data-sr-theme-suggestion]', line).textContent).toBe(QA.ownGetCheckFound.body.thesis.parts.theme.suggestion);
    await tap('[data-sr-theme-own]');
    expect($('[data-sr-composer="free"]', panel('real'))).toBeTruthy();
    await tap('[data-sr-free="confirm:theme"]');
    expect(last('card')).toMatchObject({ op: 'confirm', part: 'theme', value: QA.ownGetCheckFound.body.thesis.parts.theme.suggestion });
  });
  it('a story on game-list companies carries no research company marker', async () => {
    await openOn(QA.storyGetReady);
    expect($('[data-sr-q-research-mark]')).toBeNull();
  });
  it('"The whole conversation · {n}": today\'s log, every line kept; the composer pinned, a typed direction runs as today', async () => {
    await openOn(QA.ownGetAgainst, { step: QA.directionNothing });
    const n = $$('[data-sr-q-conversation] [data-sr-row]').length;
    expect(n).toBe(0); // closed
    expect($('[data-sr-q-conversation] button').textContent).toContain(Q.conversation(QA.ownGetAgainst.body.session.exchanges.length + QA.ownGetAgainst.body.session.exchanges.filter((x) => x.who === 'partner' && x.goal && x.goal !== 'direction').length));
    await tap('[data-sr-q-conversation] button[aria-expanded]');
    expect($$('[data-sr-q-conversation] [data-sr-said]').length).toBe(QA.ownGetAgainst.body.session.exchanges.filter((x) => x.who === 'partner').length);
    expect($('[data-sr-foot="questions"] [data-sr-composer="direction"]')).toBeTruthy();
    typeInto($('[data-sr-foot="questions"] [data-sr-composer-input]'), 'look at who buys the fiber');
    await tap('[data-sr-foot="questions"] [data-sr-composer-send]');
    expect(last('step')).toMatchObject({ action: 'step', intent: 'build', goal: 'direction', direction: 'look at who buys the fiber' });
  });
});

describe('K-13: Conclude — in the foot, the primary once ready, never jumping', () => {
  it('not ready: a plain outline; ready: the primary button — and the frame stays on the questions', async () => {
    await openOn(QA.ownGetWrongIf, { card: QA.ownTimeFrame });
    expect($('[data-sr-foot="questions"] [data-sr-q-conclude]').getAttribute('data-sr-q-conclude')).toBe('not-ready');
    if (openRow() !== 'know') await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    const tf = QA.ownGetWrongIf.body.thesis.choices.free.find((c) => c.op === 'confirm' && c.part === 'timeFrame');
    await tap(`[data-sr-q-panel="know"] [data-sr-free="confirm:timeFrame"][data-sr-free-value="${tf.value}"]`);
    expect(QA.ownTimeFrame.body.thesis.ready).toBe(true);
    expect($('[data-sr-q-conclude]').getAttribute('data-sr-q-conclude')).toBe('ready');
    expect(frame().getAttribute('data-sr-q-frame')).toBe('one-column');
    expect($('[data-sr-q-ready]')).toBeNull();
    expect($('[data-sr-ready]')).toBeNull(); // today's automatic ready view is not used
  });
  it('a ready card read from the record opens on the questions too', async () => {
    await openOn(QA.ownGetReady);
    expect($('[data-sr-q-ready]')).toBeNull();
    expect($('[data-sr-q-conclude]').getAttribute('data-sr-q-conclude')).toBe('ready');
  });
  it('Conclude opens the readiness check; End without saving is today\'s conclude', async () => {
    await openOn(QA.ownGetWhyConfirmed, { close: { status: 200, body: { session: { ...QA.ownGetWhyConfirmed.body.session, status: 'completed' }, record: { ...QA.ownGetWhyConfirmed.body.record, state: 'completed', terminalReason: 'concluded' }, thesis: QA.ownGetWhyConfirmed.body.thesis } } });
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-ready]')).toBeTruthy();
    expect(document.activeElement?.hasAttribute('data-sr-q-back')).toBe(true); // its first control (review B7)
    await tap('[data-sr-q-end]');
    expect(last('close')).toEqual({ action: 'close', sessionId: sid('ownGetWhyConfirmed'), reason: 'concluded' });
  });
});

describe('K-14: the readiness check — ThesisReady\'s save behaviour, Round 4b\'s layout', () => {
  const check = async (get, routes = {}) => { await openOn(get, routes); await tap('[data-sr-q-conclude]'); };
  it('"Ready to save?", the five answers two lines each, a cost line for each question not answered, the sentence, Save pinned', async () => {
    await check(QA.storyGetReady);
    expect($('[data-sr-q-ready-title]').textContent).toBe(Q.readyTitle);
    expect($$('[data-sr-q-ready-row]').map((r) => r.getAttribute('data-sr-q-ready-row'))).toEqual(['real', 'who', 'why', 'breaks', 'know']);
    const two = $('[data-sr-q-ready-row="why"] [data-sr-q-ready-line]').style;
    expect([two.display, two.webkitLineClamp ?? two.WebkitLineClamp]).toEqual(['-webkit-box', '2']);
    expect($$('[data-sr-q-cost]').map((n) => n.getAttribute('data-sr-q-cost'))).toEqual(['point_against']);
    expect($('[data-sr-q-cost="point_against"]').textContent).toBe(Q.costBy.point_against());
    expect($('[data-sr-q-sentence] [data-sr-sentence="server"]').textContent).toBe(QA.storyGetReady.body.thesis.sentence);
    expect($('[data-sr-q-sentence] [role="button"]')).toBeNull(); // to read, not to tap
    expect($('[data-sr-foot="q-ready"] [data-sr-save-thesis]').disabled).toBe(false);
    expect($('[data-sr-foot="q-ready"]').style.position).toBe('sticky');
  });
  it('Save is held while ready is false; the sentence so far with its gaps', async () => {
    await check(QA.ownGetWhyConfirmed);
    expect(QA.ownGetWhyConfirmed.body.thesis.ready).toBe(false);
    expect($('[data-sr-save-thesis]').disabled).toBe(true);
    expect($('[data-sr-q-sentence] [data-sr-sentence="slots"]')).toBeTruthy();
    expect($('[data-sr-q-sentence]').textContent).toContain(Q.theThesisSoFar);
    expect($$('[data-sr-q-cost]').map((n) => n.getAttribute('data-sr-q-cost'))).toEqual(['point_against', 'wrong_if', 'time_frame']);
    expect($('[data-sr-edit]')).toBeNull();
  });
  it('Save sends adopt with the rev seen; the saved screen follows with the five answers', async () => {
    await check(QA.ownGetReady, { adopt: QA.ownSaved, get: [QA.ownGetReady, QA.ownGetSaved] });
    await tap('[data-sr-save-thesis]');
    expect(last('adopt')).toEqual({ action: 'adopt', sessionId: sid('ownGetReady'), rev: QA.ownGetReady.body.thesis.rev });
    expect($('[data-sr-thesis-saved]')).toBeTruthy();
    expect($$('[data-sr-saved-answers] [data-sr-q-answer]')).toHaveLength(5);
  });
  it('the statement edit goes as `statement`', async () => {
    await check(QA.ownGetReady, { adopt: QA.ownSaved, get: [QA.ownGetReady, QA.ownGetSaved] });
    await tap('[data-sr-edit]');
    typeInto($('#sr-q-thesis-edit'), `${QA.ownGetReady.body.thesis.sentence} My own words.`);
    await tap('[data-sr-save-thesis]');
    expect(last('adopt')).toEqual({ action: 'adopt', sessionId: sid('ownGetReady'), rev: QA.ownGetReady.body.thesis.rev, statement: `${QA.ownGetReady.body.thesis.sentence} My own words.` });
  });
  it.each([
    ['not_ready', () => QA.notReady.why, () => [QA.ownGetReady, QA.getNotReadyWhy]],
    ['unsupported_assertion', () => QA.adoptRefused.unsupported_assertion, () => [QA.ownGetReady]],
    ['names_not_supported', () => QA.adoptRefused.names_not_supported, () => [QA.ownGetReady]],
  ])('a refusal (%s) draws the server\'s line', async (code, adopt, get) => {
    await check(QA.ownGetReady, { adopt: adopt(), get: get() });
    await tap('[data-sr-save-thesis]');
    if (code === 'not_ready') {
      // not_ready reads the card the server judged: its why changed, so the refusal belongs to that card's rev — the
      // readiness check stays, Save held, the costs the server's
      expect(server.sent('get').length).toBeGreaterThan(1);
      expect($('[data-sr-q-ready]')).toBeTruthy();
      expect($('[data-sr-save-thesis]').disabled).toBe(true);
      expect($$('[data-sr-q-cost]').map((n) => n.getAttribute('data-sr-q-cost'))).toContain('reasons');
    } else {
      expect($('[data-sr-save="failed"]').textContent).toBe(adopt().body.message);
      expect($('[data-sr-save-thesis]').textContent).toBe(COPY.retry);
    }
  });
  it('card_stale: the fresh card on screen with the server\'s line', async () => {
    await check(QA.ownGetReady, { adopt: QA.adoptRefused.card_stale });
    await tap('[data-sr-save-thesis]');
    expect($('[data-sr-save="stale"]').textContent).toBe(QA.adoptRefused.card_stale.body.message);
  });
  it('an answer that never came: uncertain — only "Check the record", never a second Save; the check finds it saved', async () => {
    await check(QA.ownGetReady, { adopt: NETWORK, get: [QA.ownGetReady, QA.ownGetSaved] });
    await tap('[data-sr-save-thesis]');
    expect($('[data-sr-save="uncertain"]')).toBeTruthy();
    expect($('[data-sr-save-thesis]')).toBeNull();
    expect(server.sent('adopt')).toHaveLength(1);
    await tap('[data-sr-check]');
    expect($('[data-sr-recovered]')).toBeTruthy();
    expect($$('[data-sr-saved-answers] [data-sr-q-answer]')).toHaveLength(5);
  });
  it('nothing in the frame, the check or the saved screen says "measured against" (N-15)', async () => {
    await check(QA.ownGetReady, { adopt: QA.ownSaved, get: [QA.ownGetReady, QA.ownGetSaved] });
    expect(/measured against/i.test(textOf())).toBe(false);
    await tap('[data-sr-save-thesis]');
    expect(/measured against/i.test(textOf())).toBe(false);
    for (const m of mounted) m.unmount();
    mounted = [];
    await openOn(QA.ownGetReady);
    for (const id of ['real', 'who', 'why', 'breaks', 'know']) { await tap(rowOf(id).querySelector('[data-sr-q-head]')); expect(/measured against/i.test(textOf())).toBe(false); }
  });
  it('a row of the check goes back to the questions with that question open', async () => {
    await check(QA.storyGetReady);
    await tap('[data-sr-q-ready-row="breaks"] button');
    expect($('[data-sr-q-ready]')).toBeNull();
    expect(openRow()).toBe('breaks');
  });
});

describe('K-15: the saved screen — the five answers above the sentence, the point against under answer 4', () => {
  it('each answer under its question\'s name, two lines; the point against when the saved why has one; everything else as today', async () => {
    await openOn(QA.ownGetSaved);
    const answers = $$('[data-sr-saved-answers] [data-sr-q-answer]');
    expect(answers.map((a) => a.getAttribute('data-sr-q-answer'))).toEqual(['real', 'who', 'why', 'breaks', 'know']);
    expect(answers[0].textContent.startsWith('1 · Is it real?')).toBe(true);
    expect($('[data-sr-q-answer="breaks"] [data-sr-q-against]').textContent).toBe(`${Q.pointAgainst}${QA.ownGetSaved.body.thesis.parts.why.against.text}`);
    expect($$('[data-sr-q-against]')).toHaveLength(1);
    const order = [...document.querySelectorAll('[data-sr-saved-answers], [data-sr-saved-statement], [data-sr-honest], [data-sr-idea-book]')].map((e) => [...e.attributes].find((a) => a.name.startsWith('data-sr-')).name);
    expect(order).toEqual(['data-sr-saved-answers', 'data-sr-saved-statement', 'data-sr-honest', 'data-sr-idea-book']);
    expect($('[data-sr-research-only]')).toBeTruthy(); // the research company's line, as today
  });
  it('a saved why without a point against draws none', async () => {
    await openOn(QA.storyGetSaved);
    expect($$('[data-sr-saved-answers] [data-sr-q-answer]')).toHaveLength(5);
    expect($('[data-sr-q-against]')).toBeNull();
  });
});

describe('K-16: two columns once the sheet is 880 px wide', () => {
  it('the open question\'s work, the conversation and the composer on the left; the five questions on the right', async () => {
    const real = Element.prototype.getBoundingClientRect;
    const RO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe() {} disconnect() {} };
    Element.prototype.getBoundingClientRect = function wide() { return this.hasAttribute?.('data-sr-builder-view') ? { width: 960, height: 600, top: 0, bottom: 600, left: 0, right: 960 } : real.call(this); };
    try {
      await openOn(QA.ownGetAgainst, {}, { phone: false });
      expect(frame().getAttribute('data-sr-q-frame')).toBe('two-column');
      expect($$('[data-sr-q-rows="right"] [data-sr-q-row]').map((r) => r.getAttribute('data-sr-q-row'))).toEqual(['real', 'who', 'why', 'breaks', 'know']);
      expect($('[data-sr-q-rows="right"] [data-sr-q-panel]')).toBeNull();
      expect($('[data-sr-q-left] [data-sr-q-work] [data-sr-q-panel="breaks"]')).toBeTruthy();
      expect($('[data-sr-q-left] [data-sr-q-conversation]')).toBeTruthy();
      expect($('[data-sr-q-left] [data-sr-foot="questions"] [data-sr-composer]')).toBeTruthy();
      await tap('[data-sr-q-rows="right"] [data-sr-q-head="know"]');
      expect($('[data-sr-q-left] [data-sr-q-panel="know"]')).toBeTruthy();
    } finally {
      Element.prototype.getBoundingClientRect = real;
      globalThis.ResizeObserver = RO;
    }
  });
});

describe('the review\'s fixes (lens A, honesty)', () => {
  it('A1 (K-6): a tap spent when nextQuestion moved never revives when nextQuestion comes back to it', async () => {
    // the fixtures come from two points of the walk, so the cleared card reads as a step landed unheard: the hook reads
    // the record again, and the read answers the cleared card
    await openOn(QA.ownGetWhyConfirmed, { card: [QA.getWhyClearedKeptAgainst, QA.ownWhyConfirmed], step: QA.ownWhy, get: [QA.ownGetWhyConfirmed, QA.getWhyClearedKeptAgainst] });
    expect(openRow()).toBe('breaks');
    await tap(rowOf('why').querySelector('[data-sr-q-head]')); // tapped while nextQuestion is breaks
    await tap('[data-sr-q-panel="why"] [data-sr-change="why"]');
    if ($('[data-sr-clear-yes]')) await tap('[data-sr-clear-yes]');
    expect(QA.getWhyClearedKeptAgainst.body.thesis.nextQuestion).toBe('why'); // nextQuestion moved: the tap is spent
    await tap('[data-sr-research="build_why"]');
    await tap('[data-sr-free="confirm:why"]');
    expect(QA.ownWhyConfirmed.body.thesis.nextQuestion).toBe('breaks'); // back to the value the tap was made under
    expect(openRow()).toBe('breaks');
  });
  it('A7: an unconfirmed save survives a trip to Discard and back — the frame reopens on the check with "Check the record"; the check offers no Discard', async () => {
    await openOn(QA.ownGetReady, { adopt: NETWORK, get: [QA.ownGetReady, QA.ownGetSaved] });
    await tap('[data-sr-q-conclude]');
    await tap('[data-sr-save-thesis]');
    expect($('[data-sr-check]')).toBeTruthy();
    expect($('[data-sr-more]')).toBeNull();
    await tap('[data-sr-q-back]');
    await tap('[data-sr-more="top"]');
    await tap('[data-sr-discard="top"]');
    await tap($$('button').find((b) => b.textContent.trim() === COPY.keep));
    expect($('[data-sr-q-ready]')).toBeTruthy();
    expect($('[data-sr-check]')).toBeTruthy();
    expect(server.sent('adopt')).toHaveLength(1);
  });
  it('A8: the composer\'s direction Send carries the step\'s pip and no cost label', async () => {
    await openOn(QA.ownGetCheckFound);
    const send = $('[data-sr-foot="questions"] [data-sr-composer-send="direction"]');
    expect(send.querySelector('[data-sr-q-pip="step"]')).toBeTruthy();
    expect(send.querySelector('[data-sr-cost]')).toBeNull();
  });
  it('A9: Change\'s confirm is retired when another question opens — it never fires later on a newer card', async () => {
    await openOn(QA.ownGetReady);
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    await tap('[data-sr-q-panel="who"] [data-sr-change="segment"]');
    expect($('[data-sr-clear-confirm]')).toBeTruthy();
    await tap(rowOf('know').querySelector('[data-sr-q-head]'));
    await tap(rowOf('who').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-clear-confirm]')).toBeNull();
  });
  it('A10: a refused edit\'s line goes with Cancel; a fresh Edit starts clean', async () => {
    await openOn(QA.ownGetProposed, { question: QA.setRefused });
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), 'Why?');
    await tap('[data-sr-q-edit-save]');
    expect($('[data-sr-q-edit-refused]')).toBeTruthy();
    await tap('[data-sr-q-edit-cancel]');
    await tap('[data-sr-q-edit]');
    expect($('[data-sr-q-edit-refused]')).toBeNull();
  });
  it('A13: a lead finding corrected since its step carries the Superseded mark in the report', async () => {
    await openOn(QA.getStaleWhy);
    if (openRow() !== 'why') await tap(rowOf('why').querySelector('[data-sr-q-head]'));
    const lead = QA.getStaleWhy.body.session.exchanges.filter((x) => x.report?.question === 'why').at(-1).report.added.leadFindingId;
    expect((QA.getStaleWhy.body.record.superseded ?? []).map((f) => f.findingId)).toContain(lead);
    expect($('[data-sr-q-panel="why"] [data-sr-q-superseded]').textContent).toBe(COPY.superseded);
    await tap(rowOf('real').querySelector('[data-sr-q-head]'));
    expect($('[data-sr-q-panel="real"] [data-sr-q-superseded]')).toBeNull();
  });
  it.each([
    ['a waiting why proposal', 'getConcludedWithProposal', 'why', '[data-sr-why-proposal]'],
    ['an asked pick', 'getConcludedWithPick', 'know', '[data-sr-asked-pick]'],
  ])('A14: a concluded investigation draws no %s (as today\'s builder)', async (_l, k, id, sel) => {
    await openOn(QA[k]);
    await tap(rowOf(id).querySelector('[data-sr-q-head]'));
    expect(panel(id)).toBeTruthy();
    expect($(sel, panel(id))).toBeNull();
    expect($('[data-sr-q-conclude]')).toBeNull();
  });
  it('A15 (K-5): a stale segment is not drawn as question 2\'s answer', async () => {
    await openOn(QA.getStaleSegment);
    expect(QA.getStaleSegment.body.thesis.parts.segment.state).toBe('stale');
    if (openRow() === 'who') await tap(rowOf('who').querySelector('[data-sr-q-head]')); // closed: its one line
    expect(lineOf('who')).toBe(Q.notSetYet); // C8 W-2: a partly question with nothing to show (was "Open")
  });
});

describe('the review\'s fixes (lens B, the phone)', () => {
  it('B1: Escape in the question\'s edit box closes the edit, never the sheet (it does not reach the sheet\'s own key handler)', async () => {
    const sheetKeys = vi.fn();
    server.set('get', QA.ownGetProposed);
    keep(mount(<div onKeyDown={(e) => { if (e.key === 'Escape') sheetKeys(); }}><Body mode="session" sessionId={sid('ownGetProposed')} agentName="Atlas" phone onClose={vi.fn()} /></div>));
    await flush();
    await tap('[data-sr-q-edit]');
    press($('[data-sr-q-edit-box]'), 'Escape');
    await flush();
    expect($('[data-sr-q-edit-box]')).toBeNull();
    expect(sheetKeys).not.toHaveBeenCalled();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.activeElement?.hasAttribute('data-sr-q-edit')).toBe(true); // B7: back on Edit itself
  });
  it('B3, B5: a save\'s outcome sits in the pinned foot — the uncertain line with Check the record (focused), a stale card\'s line', async () => {
    await openOn(QA.ownGetReady, { adopt: NETWORK });
    await tap('[data-sr-q-conclude]');
    await tap('[data-sr-save-thesis]');
    await new Promise((r) => setTimeout(r, 0));
    expect($('[data-sr-foot="q-ready"] [data-sr-save="uncertain"]')).toBeTruthy();
    expect($('[data-sr-foot="q-ready"] [data-sr-check]')).toBeTruthy();
    expect(document.activeElement?.hasAttribute('data-sr-check')).toBe(true);
    for (const m of mounted) m.unmount();
    mounted = [];
    await openOn(QA.ownGetReady, { adopt: QA.adoptRefused.card_stale });
    await tap('[data-sr-q-conclude]');
    await tap('[data-sr-save-thesis]');
    expect($('[data-sr-foot="q-ready"] [data-sr-save="stale"]')).toBeTruthy();
  });
  it('B6: the readiness check\'s costs are a live region', async () => {
    await openOn(QA.storyGetReady);
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-costs]').getAttribute('role')).toBe('status');
    expect($('[data-sr-q-costs] [data-sr-q-cost="point_against"]')).toBeTruthy();
  });
  it('B8: a refused edit keeps focus in the box; the box is read-only, not disabled, while the request runs', async () => {
    const held = deferred();
    await openOn(QA.ownGetProposed, { question: () => held.promise });
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), 'Why?');
    press($('[data-sr-q-edit-box]'), 'Enter');
    await flush();
    expect($('[data-sr-q-edit-box]').disabled).toBe(false);
    expect($('[data-sr-q-edit-box]').readOnly).toBe(true);
    held.resolve(QA.setRefused);
    await flush();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.activeElement?.hasAttribute('data-sr-q-edit-box')).toBe(true);
  });
  it('B9: a readiness row goes back to its question with focus on that question\'s row', async () => {
    await openOn(QA.ownGetReady);
    await tap('[data-sr-q-conclude]');
    await tap('[data-sr-q-ready-row="why"] button');
    expect(openRow()).toBe('why');
    expect(document.activeElement?.getAttribute('data-sr-q-head')).toBe('why');
  });
  it('B13, B15, B16: a long word breaks anywhere in a bubble; the research mark is in the check row\'s name; the check\'s sentence draws no underline', async () => {
    await openOn(QA.ownGetReady);
    await tap('[data-sr-q-conversation] button[aria-expanded]');
    const bubble = $('[data-sr-q-conversation] [data-sr-words] > div');
    expect(bubble.style.overflowWrap).toBe('anywhere');
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-ready-row="who"] button').getAttribute('aria-label').endsWith(` · ${Q.researchCompany}`)).toBe(true);
    const underlined = $$('[data-sr-q-sentence] span').filter((e) => /border-bottom/.test(e.getAttribute('style') ?? ''));
    expect(underlined).toEqual([]);
  });
  it('B16 (refuter): on a card not ready, the sentence so far draws only its gaps with a line — a suggested part is plain, its mark kept', async () => {
    await openOn(QA.ownGetWhy);
    await tap('[data-sr-q-conclude]');
    const lined = $$('[data-sr-q-sentence] span').filter((e) => /border-bottom/.test(e.getAttribute('style') ?? ''));
    expect(lined.length).toBeGreaterThan(0);
    for (const e of lined) expect(e.hasAttribute('data-sr-blank'), e.outerHTML.slice(0, 80)).toBe(true);
    expect($('[data-sr-q-sentence] [data-sr-suggested-mark]')).toBeTruthy();
  });
});

describe('one request at a time', () => {
  it('while a step is in flight every control of the frame is held and a second tap sends nothing', async () => {
    const held = deferred();
    await openOn(QA.ownGetCheckNone, { step: () => held.promise });
    await tap('[data-sr-research="map_segments"]');
    expect($('[data-sr-working]', panel('who'))).toBeTruthy();
    const live = $$('button, input, textarea', frame()).filter((b) => !b.disabled && !b.closest('[data-sr-q-rows] [data-sr-q-head]') && !b.matches('[data-sr-q-head], [aria-expanded], [data-sr-said-more]'));
    expect(live.map((b) => b.outerHTML.slice(0, 80))).toEqual([]);
    click($('[data-sr-q-conclude]'));
    await flush();
    expect(server.sent('step')).toHaveLength(1);
    held.resolve(QA.ownMap);
    await flush();
    expect($('[data-sr-working]')).toBeNull();
  });
});
