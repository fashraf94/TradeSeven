// @vitest-environment jsdom
//
// Shared Research — B7b's report rulings, drawn (Amendment C §C8, W-1 to W-10; the founder's rulings of Nov 30, 2026 on
// the B7b report's Q-1 to Q-10). The frame rendered from the server's own answers (__fixtures__/questionsAnswers.json,
// composed with the switch on; B4's thesisAnswers.json for today's saved screen). No network: fetchWithAuth is the fake
// route. One describe per ruling. The words are pinned in questionsView.c8.test.js; today's screens, byte for byte, in
// SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx (unedited).

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchWithAuth = vi.hoisted(() => vi.fn());
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth }));
const transitionHypothesis = vi.hoisted(() => vi.fn());
vi.mock('../../services/hypothesisVersionService', () => ({ transitionHypothesis }));
const equipLoadoutBook = vi.hoisted(() => vi.fn());
vi.mock('../../services/loadoutService', () => ({ equipLoadoutBook }));

const { default: Body } = await import('./SharedResearchSheetBody');
const { TopQuestion } = await import('./questionParts');
const { SR_COPY: COPY } = await import('./sharedResearchCopy');
const kit = await import('./__fixtures__/srKit');
const { default: QA } = await import('./__fixtures__/questionsAnswers.json');
const { default: TA } = await import('./__fixtures__/thesisAnswers.json');
const { fakeServer, mount, flush, click, typeInto, $, $$, NETWORK } = kit;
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

const bodyOf = (get, props = {}) => <Body mode="session" sessionId={get.body.session.sessionId} agentName="Atlas" agentId="agent-fixture-1" phone onClose={vi.fn()} {...props} />;
async function openOn(get, routes = {}, props = {}) {
  server.set('get', get);
  for (const [k, v] of Object.entries(routes)) server.set(k, v);
  const m = keep(mount(bodyOf(get, props)));
  await flush();
  return m;
}
const tap = async (sel) => { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error(`no ${sel}`); click(el); await flush(); };
const rowOf = (id) => $(`[data-sr-q-rows] [data-sr-q-row="${id}"]`);
const openRow = () => $('[data-sr-q-rows] [data-sr-q-open="true"]')?.getAttribute('data-sr-q-row') ?? null;
const panel = (id) => $(`[data-sr-q-panel="${id}"]`);
const lineOf = (id) => rowOf(id)?.querySelector('[data-sr-q-line]')?.textContent.replace(/^ · /, '') ?? null;
const head = (id) => rowOf(id).querySelector('[data-sr-q-head]');
const unmountAll = () => { for (const m of mounted) m.unmount(); mounted = []; };

describe('W-1: on own words, the claim check reads "Check what you wrote against a source"', () => {
  it('the step in question 1, its echo in the conversation and its retry; a story keeps today\'s label', async () => {
    await openOn(QA.ownGetProposed, { step: NETWORK });
    expect($('[data-sr-research="verify_source"]').textContent).toBe(`${Q.checkWords}→`);
    expect(Q.checkWords).toBe('Check what you wrote against a source');
    await tap('[data-sr-research="verify_source"]');
    expect($('[data-sr-retry-step]').textContent).toBe(`${B.tryAgainGoal(Q.checkWords)}→`);
    unmountAll();
    await openOn(QA.ownGetCheckNone);
    await tap('[data-sr-q-conversation] button[aria-expanded]');
    expect($('[data-sr-q-conversation] [data-sr-tap="verify_source"]').textContent).toContain(Q.checkWords);
    unmountAll();
    await openOn(QA.storyGetOpen);
    expect($('[data-sr-research="verify_source"]').textContent).toBe(`${B.goals.verify_source}→`);
  });
});

describe('W-2: "Open" only when the server\'s state is open', () => {
  it('a partly row with nothing to show reads "Not set yet"; an open one "Open"', async () => {
    await openOn(QA.ownGetWhy);
    const breaks = QA.ownGetWhy.body.thesis.questions.find((q) => q.id === 'breaks');
    expect(breaks.state).toBe('partly');
    expect(openRow()).toBe('why');
    expect(lineOf('breaks')).toBe('Not set yet');
    unmountAll();
    await openOn(QA.ownGetProposed);
    for (const id of ['who', 'why', 'breaks', 'know']) expect(lineOf(id), id).toBe('Open');
  });
  it('the readiness check: its rows the same, and each cost line says "Question {n} isn\'t answered yet."', async () => {
    await openOn(QA.ownGetWhyConfirmed);
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-ready-row="breaks"] [data-sr-q-ready-line]').textContent).toBe('Not set yet');
    expect($('[data-sr-q-cost="wrong_if"]').textContent).toBe('Question 4 isn’t answered yet. A thesis needs a result that would prove it wrong.');
    expect($('[data-sr-q-cost="time_frame"]').textContent).toBe('Question 5 isn’t answered yet. A thesis needs a time frame.');
    expect($$('[data-sr-q-cost]').filter((n) => /is open/.test(n.textContent))).toEqual([]);
  });
});

describe('W-3: confirm_why\'s cost line', () => {
  it('"Confirm {agent}\'s reason before saving."', async () => {
    await openOn(QA.ownGetWhy);
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-cost="confirm_why"]').textContent).toBe('Confirm Atlas’s reason before saving.');
  });
});

describe('W-4: point_against\'s cost line', () => {
  it('"No point against yet. You can save, but the thesis shows no case against itself."', async () => {
    await openOn(QA.storyGetReady);
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-cost="point_against"]').textContent).toBe('No point against yet. You can save, but the thesis shows no case against itself.');
    expect($('[data-sr-save-thesis]').disabled).toBe(false); // the cost does not block
  });
});

describe('W-5: "Added:" when the step added nothing Source-backed', () => {
  it('findings added, none Source-backed, nothing landed: "Nothing Source-backed this step."; no findings: "Nothing new this step."', async () => {
    await openOn(QA.getNoAgainst);
    if (openRow() !== 'breaks') await tap(head('breaks'));
    expect($('[data-sr-q-report-line="added"]', panel('breaks')).textContent).toBe(`${Q.added}Nothing Source-backed this step.`);
    unmountAll();
    await openOn(QA.ownGetCheckNone);
    await tap(head('real'));
    expect($('[data-sr-q-report-line="added"]', panel('real')).textContent).toBe(`${Q.added}Nothing new this step.`);
  });
});

describe('W-6: the research company\'s line follows the card\'s names', () => {
  it('a research company only supported (not chosen): no line, and none in the readiness row\'s name; chosen: both', async () => {
    await openOn(QA.ownGetNames);
    expect(QA.ownGetNames.body.companies.supported.some((c) => c.eligibility === 'research')).toBe(true);
    expect(QA.ownGetNames.body.thesis.parts.names.value ?? []).toEqual([]);
    expect($('[data-sr-q-research-mark]')).toBeNull();
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-ready-row="who"] button').getAttribute('aria-label').includes(Q.researchCompany)).toBe(false);
    unmountAll();
    await openOn(QA.ownGetNamed);
    expect(rowOf('who').querySelector('[data-sr-q-research-mark]').textContent).toBe(Q.researchCompany);
    await tap('[data-sr-q-conclude]');
    expect($('[data-sr-q-ready-row="who"] button').getAttribute('aria-label').endsWith(` · ${Q.researchCompany}`)).toBe(true);
  });
});

describe('W-7: "{agent}\'s wording" beside Edit', () => {
  it('while the question is the agent\'s proposal; gone after the player\'s edit', async () => {
    await openOn(QA.ownGetProposed, { question: QA.ownEdited });
    const mark = $('[data-sr-q-top] [data-sr-q-wording]');
    expect(mark.textContent).toBe('Atlas’s wording');
    expect($('[data-sr-q-top] [data-sr-q-edit]')).toBeTruthy();
    await tap('[data-sr-q-edit]');
    typeInto($('[data-sr-q-edit-box]'), QA.ids.own.sampleQuestion);
    await tap('[data-sr-q-edit-save]');
    expect($('[data-sr-q-question]').textContent).toBe(QA.ids.own.sampleQuestion);
    expect($('[data-sr-q-wording]')).toBeNull();
  });
  it('review R8: the mark sits beside Edit — drawn only while Edit is', async () => {
    const at = (editable) => {
      const m = keep(mount(<TopQuestion top={{ text: QA.ownProposed.body.question.text, ownWords: true, stored: true }} editable={editable} busy={false} failure={null}
        onSave={() => null} stepsLeft={9} stepBudget={10} wording={Q.partnerWording('Atlas')} topRef={React.createRef()} />));
      const seen = [Boolean($('[data-sr-q-edit]')), $('[data-sr-q-wording]')?.textContent ?? null];
      m.unmount();
      mounted = mounted.filter((x) => x !== m);
      return seen;
    };
    expect(at(true)).toEqual([true, 'Atlas’s wording']);
    expect(at(false)).toEqual([false, null]);
  });
  it('none for the player\'s own question, and none on a story', async () => {
    await openOn(QA.ownGetCheckNone);
    expect(QA.ownGetCheckNone.body.session.question.by).toBe('player_wrote');
    expect($('[data-sr-q-wording]')).toBeNull();
    unmountAll();
    await openOn(QA.storyGetOpen);
    expect($('[data-sr-q-wording]')).toBeNull();
  });
});

describe('W-8: the saved screen with the five answers — every line at least 15 px', () => {
  // each text's size: its nearest element (in the saved screen) that sets one; aria-hidden marks aside. Uppercase labels
  // are NOT set aside here (review R11: the ruling says every line — "optional" included)
  const sizesIn = (root) => {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (!t || !/[A-Za-z0-9]/.test(t)) continue;
      const el = n.parentElement;
      if (el.closest('[aria-hidden="true"]')) continue;
      let at = el;
      while (at && at !== root.parentElement && !at.style?.fontSize) at = at.parentElement;
      out.push({ text: t.slice(0, 40), size: at?.style?.fontSize ? parseFloat(at.style.fontSize) : null });
    }
    return out;
  };
  it('the saved screen that draws the five answers: every line 15 px or more', async () => {
    await openOn(QA.ownGetSaved);
    const saved = $('[data-sr-thesis-saved]').closest('section');
    expect($('[data-sr-saved-answers]', saved)).toBeTruthy();
    const sizes = sizesIn(saved);
    expect(sizes.length).toBeGreaterThan(12);
    expect(sizes.filter((s) => s.size === null || s.size < 15)).toEqual([]);
    expect($('[data-sr-saved-line]').style.fontSize).toBe('15px');
    expect($('[data-sr-honest]').style.fontSize).toBe('15px');
    // "optional" is a line under its button, not today's small tag; the date may drop under "Thesis saved"
    expect($('[data-sr-equip] [data-sr-cost]')).toBeNull();
    expect($('[data-sr-equip]').textContent).toContain(B.optional);
    expect($('[data-sr-thesis-saved]').parentElement.style.flexWrap).toBe('wrap');
  });
  it('today\'s saved screen (no five answers) is unchanged: its lines keep their sizes', async () => {
    await openOn(TA.walkGetSaved);
    expect($('[data-sr-saved-answers]')).toBeNull();
    expect($('[data-sr-saved-line]').style.fontSize).toBe('12.5px');
    expect($('[data-sr-honest]').style.fontSize).toBe('14px');
    expect($('[data-sr-equip] [data-sr-cost]').textContent).toBe(B.optional);
    expect($('[data-sr-thesis-saved]').parentElement.style.flexWrap).toBe('');
  });
});

describe('W-9: a tapped row gives way when its question turns answered; the frame says why it moved on', () => {
  it('a step: question 1, tapped while partly, answered by the claim check — question 2 opens with the line under its head', async () => {
    await openOn(QA.ownGetCheckNone, { step: QA.ownCheckFound });
    expect(openRow()).toBe('who');
    await tap(head('real'));
    expect(openRow()).toBe('real');
    expect(QA.ownCheckFound.body.thesis.nextQuestion).toBe(QA.ownGetCheckNone.body.thesis.nextQuestion); // nextQuestion stood: K-6 alone kept the tap
    await tap('[data-sr-research="verify_source"]');
    expect(openRow()).toBe('who');
    const line = $('[data-sr-q-moved-on]', panel('who'));
    expect(line.textContent).toBe('Question 1 is answered, so this one opened next.');
    expect(line.getAttribute('data-sr-q-moved-on')).toBe('real');
    expect(panel('who').firstElementChild).toBe(line); // under the question's head, first in its work
  });
  it('a choice: question 5, tapped while partly, answered by a time frame — the frame opens the suggested question 4', async () => {
    await openOn(QA.storyGetWhyConfirmed, { card: [QA.storyWrongIf, QA.storyTimeFrame] });
    await tap('[data-sr-q-panel="breaks"] [data-sr-free^="confirm:wrongIf"], [data-sr-q-panel="breaks"] [data-sr-free^="set:wrongIf"]');
    expect(QA.storyWrongIf.body.thesis.nextQuestion).toBe('breaks');
    await tap(head('know'));
    expect(openRow()).toBe('know');
    await tap('[data-sr-q-panel="know"] [data-sr-free^="confirm:timeFrame"], [data-sr-q-panel="know"] [data-sr-free^="set:timeFrame"]');
    expect(QA.storyTimeFrame.body.thesis.nextQuestion).toBe('breaks');
    expect(openRow()).toBe('breaks');
    expect($('[data-sr-q-moved-on]', panel('breaks')).textContent).toBe('Question 5 is answered, so this one opened next.');
  });
  it('the same line whenever the frame moves on after an answer; gone when the player opens another row', async () => {
    await openOn(QA.ownGetNames, { card: QA.ownNamed });
    expect(openRow()).toBe('who');
    expect($('[data-sr-q-moved-on]')).toBeNull(); // a fresh draw says nothing
    await tap('[data-sr-free="confirm:names"]');
    expect(openRow()).toBe('why');
    expect($('[data-sr-q-moved-on]', panel('why')).textContent).toBe('Question 2 is answered, so this one opened next.');
    await tap(head('know'));
    expect($('[data-sr-q-moved-on]')).toBeNull();
  });
  it('A1 (re-cut for W-9): a tap on a question that stays answered is spent when nextQuestion moves, and never revives when it comes back', async () => {
    // W-9 spends a tap whose question turns answered; here the tapped question is answered all along, so only A1 (the
    // spent tap cleared when nextQuestion moves) keeps it from reviving
    await openOn(QA.ownGetWhyConfirmed, { step: [QA.ownWhy, QA.ownAgainst] });
    expect(openRow()).toBe('breaks');
    await tap(head('who'));
    expect(openRow()).toBe('who');
    const send = async (words) => {
      typeInto($('[data-sr-foot="questions"] [data-sr-composer-input]'), words);
      await tap('[data-sr-foot="questions"] [data-sr-composer-send]');
    };
    await send('look at who buys the fiber');
    expect(QA.ownWhy.body.thesis.nextQuestion).toBe('why');
    expect(openRow()).toBe('why');
    await send('and at the price of the cable');
    expect(QA.ownAgainst.body.thesis.nextQuestion).toBe('breaks'); // back to the value the tap was made under
    for (const k of ['ownGetWhyConfirmed', 'ownWhy', 'ownAgainst']) expect(QA[k].body.thesis.questions.find((q) => q.id === 'who').state, k).toBe('answered');
    expect(openRow()).toBe('breaks');
  });
  it('review R1: the line never outlives its answer — question 1 turned partly again (nextQuestion standing) takes it away', async () => {
    // the server's own rule (a superseded check finding no longer counts) can turn `real` partly after a later step; the
    // server never suggests a `real` that has run, so nextQuestion stands and the open question does not change
    const partlyAgain = structuredClone(QA.ownMap);
    const real = partlyAgain.body.thesis.questions.find((q) => q.id === 'real');
    Object.assign(real, { state: 'partly', missing: [{ code: 'no_source_found' }], check: null });
    partlyAgain.body.thesis.answered = partlyAgain.body.thesis.questions.filter((q) => q.state === 'answered').length;
    await openOn(QA.ownGetCheckNone, { step: [QA.ownCheckFound, partlyAgain] });
    await tap(head('real'));
    await tap('[data-sr-research="verify_source"]');
    expect($('[data-sr-q-moved-on="real"]', panel('who'))).toBeTruthy();
    await tap('[data-sr-research="map_segments"]');
    expect(partlyAgain.body.thesis.nextQuestion).toBe('who');
    expect(openRow()).toBe('who');
    expect(lineOf('real')).toBe(Q.noSource);
    expect($('[data-sr-q-moved-on]')).toBeNull();
  });
  it('a row tapped while already answered stays open, as built, while nextQuestion stands — with no line', async () => {
    await openOn(QA.ownGetWhyConfirmed, { step: QA.ownAgainst });
    expect(openRow()).toBe('breaks');
    await tap(head('why'));
    expect(QA.ownGetWhyConfirmed.body.thesis.questions.find((q) => q.id === 'why').state).toBe('answered');
    await tap('[data-sr-research="strengthen:why"]');
    expect(QA.ownAgainst.body.thesis.nextQuestion).toBe('breaks');
    expect(openRow()).toBe('why');
    expect($('[data-sr-q-moved-on]')).toBeNull();
  });
});

describe('W-10: the pinned question shows at most three lines, always, with More', () => {
  const scrollerOf = (el) => { for (let p = el?.parentElement; p; p = p.parentElement) if (['auto', 'scroll'].includes(getComputedStyle(p).overflowY)) return p; return null; };
  const clampOf = (el) => [el.style.display, el.style.webkitLineClamp ?? el.style.WebkitLineClamp];
  it('three lines, pinned or not — the same cut either way; More shows the whole question, Less folds it again', async () => {
    server.set('get', QA.ownGetProposed);
    keep(mount(<div style={{ overflowY: 'auto', height: 600 }}>{bodyOf(QA.ownGetProposed)}</div>));
    await flush();
    const top = $('[data-sr-q-top]');
    const q = () => $('[data-sr-q-question]');
    const stuck = () => Boolean(top.querySelector(':scope > span[aria-hidden="true"]'));
    expect(stuck()).toBe(false);
    expect(clampOf(q())).toEqual(['-webkit-box', '3']);
    const unpinned = q().getAttribute('style');
    // pinned: the sheet scrolled, the top at its pinning place (jsdom lays out nothing: every box sits at 0)
    const scroller = scrollerOf(top);
    Object.defineProperty(scroller, 'scrollTop', { configurable: true, get: () => 120, set: () => {} });
    scroller.dispatchEvent(new Event('scroll'));
    await flush();
    expect(stuck()).toBe(true);
    expect(q().getAttribute('style')).toBe(unpinned);
    // More (jsdom measures nothing, so it is offered) — the whole question, then Less
    const more = $('[data-sr-q-more]');
    expect([more.textContent, more.getAttribute('aria-expanded'), more.getAttribute('aria-controls')]).toEqual([Q.moreQuestion, 'false', q().id]);
    expect(more.getAttribute('aria-label').startsWith(Q.moreQuestion)).toBe(true); // review R9: label in name
    await tap(more);
    expect(q().getAttribute('data-sr-q-whole')).toBe('true');
    expect(q().style.display).not.toBe('-webkit-box');
    expect([$('[data-sr-q-more]').textContent, $('[data-sr-q-more]').getAttribute('aria-expanded')]).toEqual([Q.lessQuestion, 'true']);
    await tap('[data-sr-q-more]');
    expect(clampOf(q())).toEqual(['-webkit-box', '3']);
  });
  it('review R8: More is offered only when three lines do not hold the question (measured)', async () => {
    const own = (name) => Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    const before = { clientHeight: own('clientHeight'), scrollHeight: own('scrollHeight') };
    const measure = (client, scroll) => {
      Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return this.hasAttribute?.('data-sr-q-question') ? client : 0; } });
      Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get() { return this.hasAttribute?.('data-sr-q-question') ? scroll : 0; } });
    };
    try {
      measure(70, 70); // three lines hold it
      await openOn(QA.storyGetOpen);
      expect($('[data-sr-q-question]')).toBeTruthy();
      expect($('[data-sr-q-more]')).toBeNull();
      unmountAll();
      measure(70, 140); // it spills past three lines
      await openOn(QA.storyGetOpen);
      expect($('[data-sr-q-more]').textContent).toBe(Q.moreQuestion);
    } finally {
      for (const [name, d] of Object.entries(before)) {
        if (d) Object.defineProperty(HTMLElement.prototype, name, d);
        else delete HTMLElement.prototype[name];
      }
    }
  });
  it('a story\'s question is cut the same way', async () => {
    await openOn(QA.storyGetOpen);
    expect(clampOf($('[data-sr-q-question]'))).toEqual(['-webkit-box', '3']);
  });
});
