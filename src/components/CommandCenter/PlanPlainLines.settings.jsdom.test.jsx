// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPlainLines.settings.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART B — THE SWITCH'S THREE SETTINGS, FROM THE STORE TO EACH SCREEN (the build page of Dec 29, 2026, section 5).
// One made-up store holds plans whose two plain lines were written and kept WHILE BOTH LINES WERE ON: a plan to choose whose plain test keeps
// everything, one whose plain test leaves a number out, a price test, and a followed plan with its own copy. It is read by the server's own
// functions under each setting (directionPlans/tab.js readPlansTab, ideaPlans/model.js planOf, directionPlans/pageCheckDay.js pagePlanOf), carried
// by the tab's own service, and drawn by the real screens: the Plans tab's row, the guide's sheet, a followed plan's row in Monitoring, and the
// plan's page. So a plain test that slips past the setting at any step shows up here as words on a screen.
//   'off'       today's exact test in every place, and the question as it was saved;
//   'question'  the same exact test in every place, and the plain question on the page's Why tab;
//   'both'      the plain test in every place, and the plain question.
// Every plan and line is made up; the plain lines are filler.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const flag = vi.hoisted(() => ({ mode: 'off' }));
const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../config/plainLinesFlags.js', () => ({ get PLAIN_LINES_MODE() { return flag.mode; } }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next() }));

import { installFakeLayout, mount } from './__fixtures__/hubTestKit';
import { agentCalled } from './hub/guideCopy';
import { HubPlansContext } from './hub/hubBookRead';
import { HubAgentFormContext } from './HubAgentForm';
import { HubLayoutContext } from './HubParts';
import FollowedRows from './sections/FollowedRows';
import GuidePlanSheet from './sections/GuidePlanSheet';
import PlanBoard from './sections/PlanBoard';
import PlanPage from './sections/PlanPage';
import { plansViewOf, readFollowedPlan } from '../../services/directionPlansService';
import { readPlansTab } from '../../../api/_utils/directionPlans/tab.js';
import { planRowOf } from '../../../api/_utils/directionPlans/row.js';
import { pagePlanOf } from '../../../api/_utils/directionPlans/pageCheckDay.js';
import { planOf } from '../../../api/_utils/ideaPlans/model.js';
import { formOf as finishedFormOf } from '../../../api/_utils/ideaPlans/__fixtures__/planForms.js';
import { makeSrFirestore } from '../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../../../api/_utils/directionPlans/__fixtures__/maskedFirestore.js';
import { plainInputOf, plainLinesOf, priceClauseOf } from '../../../api/_utils/plainLines/lines.js';
import { STORED_TESTS } from '../../../api/_utils/plainLines/__fixtures__/forms.js';
import { FORM_SHAPE } from '../../constants/sharedResearch.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });

const UID = 'u1';
const AT = '2026-12-22T15:00:00.000Z';
const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z');
const TODAY = '2026-12-23';
const LINE = 'the kettle boils more slowly than before';
const SENTENCE = 'The kettle boils more slowly than before.';
const ASKED = 'Does the lantern still burn through the night?';
const PLAIN_WORDS = /kettle|lantern|watches for/;
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });

/** A finished form of a made-up research run, with one of the stored tests in it, and its two plain lines as both settings on wrote them. */
const made = finishedFormOf('complete');
function writtenAtBoth(test) {
  const form = { ...made.form, fields: { ...made.form.fields, wrongIf: { ...made.form.fields.wrongIf, value: null, ...test } } };
  const input = plainInputOf(form);
  const price = test.check === 'price' ? priceClauseOf(input).clause : null;
  const plainLines = plainLinesOf({
    form, input, test: price === null ? shown(LINE) : { written: null, trimmed: null, refused: null, shown: price }, testBy: price === null ? 'model' : 'code', question: shown(ASKED),
    call: { made: true, model: 'a-made-up-model', inputTokens: 1, outputTokens: 1, costUsd: 0.000012, elapsedMs: 1, budgetMs: 6000 }, wordsVersion: 2, startedAt: AT, at: AT,
  });
  return { form, plainLines, price };
}
const KEEPS = writtenAtBoth(STORED_TESTS.news);
const LEAVES = writtenAtBoth(STORED_TESTS.figure);
const PRICE = writtenAtBoth(STORED_TESTS.price);
const sessionOf = (id, { form, plainLines }) => ({
  sessionId: id, userId: UID, researchWorkId: `sr_${id}`, status: 'completed', shape: FORM_SHAPE, exchanges: [], form, plainLines,
  planRow: planRowOf({ form, findings: made.findings, urls: new Map(), nowIso: AT }),
});
/** The plan as it was followed while both lines were on: it keeps its own copy of both. */
function followedAtBoth(id, written) {
  flag.mode = 'both';
  const session = sessionOf(id, written);
  const { ok, plan } = planOf({ session, record: { researchWorkId: session.researchWorkId, userId: UID, findings: made.findings }, userId: UID, nowIso: AT });
  flag.mode = 'off';
  expect(ok).toBe(true);
  return plan;
}

/** The board and the followed list as the browser holds them, read from the store under one setting. */
async function tabAt(mode) {
  const docs = {
    'sharedResearchSessions/keeps': sessionOf('keeps', KEEPS), 'sharedResearchSessions/leaves': sessionOf('leaves', LEAVES), 'sharedResearchSessions/price': sessionOf('price', PRICE),
    'sharedResearchSessions/followed': sessionOf('followed', LEAVES), 'ideaPlans/followed': followedAtBoth('followed', LEAVES),
  };
  flag.mode = mode;
  const { rows } = plansViewOf(await readPlansTab(makeMaskedDb(makeSrFirestore(docs).db).db, { uid: UID, nowMs: NOW_MS }));
  flag.mode = 'off';
  return Object.fromEntries(rows.map((row) => [row.sessionId ?? row.planId, row]));
}
/** A followed plan's page as the browser holds it, sent under one setting. */
async function pageAt(mode, written) {
  const plan = followedAtBoth('followed', written);
  expect(plan.plainLines.test.shown).not.toBeNull();
  flag.mode = mode;
  const sent = pagePlanOf(plan, TODAY);
  flag.mode = 'off';
  net.next = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => JSON.parse(JSON.stringify({ plan: sent })) });
  const out = await readFollowedPlan({ planId: 'followed' });
  expect(out.ok).toBe(true);
  return { kind: 'followed', status: 'ready', opened: 1, busy: null, error: null, said: null, facts: out.page };
}

let view;
let errors;
beforeEach(() => { view = null; flag.mode = 'off'; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
const one = (sel) => document.body.querySelector(sel);
const show = (element) => { view?.unmount(); view = mount(element); };

function rowSays(row) {
  show(<PlanBoard rows={[row]} held={[]} counts={{ toChoose: 1, following: 0, max: 5 }} shown={{ half: null, sort: 'confidence' }} onShow={() => {}} onOpen={() => {}} arrive={() => {}} arriveRow={() => {}} reducedMotion />);
  return one('[data-hub-plan-test]').firstChild.textContent;
}
function sheetSays(plan) {
  show(
    <HubLayoutContext.Provider value="desktop">
      <GuidePlanSheet brought={{ runId: 'run-1', from: { place: 'own_words', thought: 'The grid is full' }, plan, count: 1 }} agent={agentCalled('Astra')} phone={false} opener={null} onClose={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
  return [...one('[data-hub-guide-beside="wrong"]').querySelectorAll(':scope > div > p')].map((p) => p.textContent);
}
function followedRowSays(row) {
  const { restore } = installFakeLayout({ followedWidth: 932 });
  try {
    show(
      <HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
        <FollowedRows rows={[row]} counts={{ toChoose: 0, following: 1, max: 5 }} onOpenPlan={() => {}} onNewIdea={() => {}} arriveRow={() => {}} />
      </HubPlansContext.Provider>,
    );
    return one('[data-hub-followed-test]').textContent;
  } finally { restore(); }
}
/** The plan page's card and its Why tab's question; `row`: the plan's own row, which the page has beside it. */
function pageSays(page, row) {
  show(
    <HubAgentFormContext.Provider value={{ status: 'ready', agent: { name: 'Astra' } }}>
      <HubLayoutContext.Provider value="desktop">
        <PlanPage page={page} row={row} chart={null} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
      </HubLayoutContext.Provider>
    </HubAgentFormContext.Provider>,
  );
  const card = one('[data-hub-plan-part="wrongIf"]');
  return { card: [card.querySelector('div').textContent, ...[...card.querySelectorAll('p')].map((p) => p.textContent)], question: one('[data-hub-plan-part="question"] div').textContent };
}

const bare = (line) => line.replace(/\.+$/, '');
const STORED = { keeps: STORED_TESTS.news.text, leaves: STORED_TESTS.figure.text, price: STORED_TESTS.price.text };
const SAVED_QUESTION = made.form.fields.question.text;

describe.each(['off', 'question'])('the setting %s: TODAY\'S EXACT TEST IN EVERY PLACE, though the store holds plain tests from a time both were on', (mode) => {
  it('the store does hold them: the sessions and the followed plan\'s own copy', () => {
    for (const { plainLines } of [KEEPS, LEAVES, PRICE]) expect(plainLines.test.shown).not.toBeNull();
    expect(followedAtBoth('followed', LEAVES).plainLines.test.shown).toBe(LINE);
  });
  it('THE PLANS TAB\'S ROW, of each kind of test', async () => {
    const rows = await tabAt(mode);
    for (const key of ['keeps', 'leaves', 'price']) {
      const said = rowSays(rows[key]);
      expect(said, key).toContain(`Wrong if ${bare(STORED[key])}`);
      expect(said, key).not.toMatch(/kettle|What could go wrong|Dec 21 close/);
    }
  });
  it('THE GUIDE\'S SHEET: after its own "Wrong if", and nothing small under it', async () => {
    const rows = await tabAt(mode);
    for (const key of ['keeps', 'leaves', 'price']) expect(sheetSays(rows[key]), key).toEqual([`Wrong if ${bare(STORED[key])}.`]);
  });
  it('A FOLLOWED PLAN\'S ROW in Monitoring', async () => {
    const { followed } = await tabAt(mode);
    expect(followed.kind).toBe('followed');
    expect(followedRowSays(followed)).toContain(bare(STORED.leaves));
    // "What could go wrong" is the column's own name since the founder's line of 30 Dec 2026, and what is read aloud before every row's test: it
    // says nothing of the setting. The plain clause is what must not be here. The name stands once over the column and once in what is read aloud.
    expect(document.body.textContent).not.toMatch(/kettle/);
    expect(document.body.textContent.match(/What could go wrong/g)).toHaveLength(2);
    expect(followedRowSays(followed)).not.toMatch(/What could go wrong/);
  });
  it('THE PLAN\'S PAGE: the card holds the exact test alone; the Why tab asks the plain question only when that is on', async () => {
    const { followed } = await tabAt(mode);
    for (const [written, key] of [[KEEPS, 'keeps'], [LEAVES, 'leaves'], [PRICE, 'price']]) {
      const { card, question } = pageSays(await pageAt(mode, written), followed);
      expect(card[0], key).toContain(bare(STORED[key]));
      expect(card.join(' '), key).not.toMatch(/kettle|watches for/);
      expect(question, key).toBe(mode === 'question' ? ASKED : SAVED_QUESTION);
    }
  });
});

describe('the setting both: the plain test in every place, from the same store', () => {
  it('the row: after "Wrong if" when it keeps every number and day, after the card\'s own title when it leaves one out', async () => {
    const rows = await tabAt('both');
    expect(rowSays(rows.keeps)).toContain(`Wrong if ${LINE}`);
    expect(rowSays(rows.leaves)).toContain(`What could go wrong: ${LINE}`);
    expect(rowSays(rows.price)).toContain(`Wrong if ${PRICE.price}`);
  });
  it('the sheet: the same three, and the exact test under the one that leaves a number out', async () => {
    const rows = await tabAt('both');
    expect(sheetSays(rows.keeps)).toEqual([`Wrong if ${LINE}.`]);
    expect(sheetSays(rows.leaves)).toEqual([SENTENCE, `What Astra watches for: ${STORED.leaves}`]);
    expect(sheetSays(rows.price)).toEqual([`Wrong if ${PRICE.price}.`]);
  });
  it('a followed plan\'s row and its page: the plan\'s own copy of the lines', async () => {
    const { followed } = await tabAt('both');
    expect(followedRowSays(followed)).toContain(LINE);
    const { card, question } = pageSays(await pageAt('both', LEAVES), followed);
    expect(card[0]).toContain(SENTENCE);
    expect(card.at(-1)).toBe(`What Astra watches for: ${STORED.leaves}`);
    expect(question).toBe(ASKED);
  });
});

it('a word the switch does not know is read as off, in every place', async () => {
  const [unknown, off] = [await tabAt('on'), await tabAt('off')];
  expect(JSON.stringify(unknown)).toBe(JSON.stringify(off));
  expect(JSON.stringify(unknown)).not.toMatch(PLAIN_WORDS);
  expect((await pageAt('on', LEAVES)).facts).toEqual((await pageAt('off', LEAVES)).facts);
});
