// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPlainLines.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART B, AS A PLAYER READS IT (the plan thread's go of 27 Dec 2026, section 1), on the phone and wide: what could go wrong
// and the question, in plain words, in each of their places and in each state.
//   - THE CARD "What could go wrong" (beside the chart, and the Risks tab's own copy): the plain clause with the card's capital and full stop,
//     the approved line under it, then, small, "What {agent} watches for:" and the exact test as stored. It shows the plain clause in both
//     cases, since the exact test is under it.
//   - THE PLANS TAB'S ROW and THE GUIDE'S SHEET: the plain clause after their own "Wrong if" only when it keeps every number and day of the
//     stored test (case 1). When it leaves one out (case 2; the founder's yes of Dec 29, 2026) the row says it after "What could go wrong: ", and
//     the sheet as a sentence with the exact test small under it. When there is none (case 3) they keep today's line.
//   - THE WHY TAB: the plain question alone, with no small line.
//   - A refused or missing line, an older plan and the switch off all reach the screens the same way: nothing plain was sent. Each place then
//     shows today's words, and the card has no "watches for" line.
// The rows and pages are read by the tab's own service, from what the server's own view sends (plainLines/view.js); nothing here asks the
// network for anything, and no screen file reads the switch. Every plan, company and line is made up; the lines are filler.
// Case 2 in each place, its end marks and the agent's name on the sheet: PlanPlainLines.leavesOneOut.jsdom.test.jsx.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next() }));

import { click, installFakeLayout, mount } from './__fixtures__/hubTestKit';
import { pictures as PICTURES } from './__fixtures__/planPageAnswers.json';
import { PLANS_ANSWERS, PLANS_PAGES } from './__fixtures__/plansFixtures';
import { GUIDE_COPY as GUIDE, agentCalled } from './hub/guideCopy';
import { HubPlansContext } from './hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { HubAgentFormContext } from './HubAgentForm';
import { HubLayoutContext } from './HubParts';
import FollowedRows from './sections/FollowedRows';
import GuidePlanSheet from './sections/GuidePlanSheet';
import PlanBoard from './sections/PlanBoard';
import PlanPage from './sections/PlanPage';
import { plansViewOf, readFollowedPlan, readPlanToChoose } from '../../services/directionPlansService';
import { plainViewOf } from '../../../api/_utils/plainLines/view.js';
import { plainInputOf, plainLinesOf, priceClauseOf } from '../../../api/_utils/plainLines/lines.js';
import { formOf } from '../../../api/_utils/plainLines/__fixtures__/forms.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });

const LAYOUTS = ['phone', 'desktop'];
const AT = '2026-12-22T15:00:00.000Z';
const LINE = 'the kettle boils more slowly than before';
const SENTENCE = 'The kettle boils more slowly than before.';
const ASKED = 'Does the lantern still burn through the night?';
const PLAIN_WORDS = /kettle|lantern|watches for/;
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });
const refused = (line) => ({ written: line, trimmed: null, refused: { reason: 'trade_word', category: null }, shown: null });
const missing = () => ({ written: null, trimmed: null, refused: { reason: 'missing', category: 'timeout' }, shown: null });
/** What the server sends for a made-up form of one kind, by its own view: null when it would send nothing. */
function sentFor(kind, { test = shown(LINE), question = shown(ASKED) } = {}) {
  const form = formOf({ kind });
  const plainLines = plainLinesOf({
    form, input: plainInputOf(form), test, testBy: 'model', question,
    call: { made: true, why: null, failed: null, timedOut: false, model: 'a-made-up-model', inputTokens: 1, outputTokens: 1, costUsd: 0.000012, elapsedMs: 1, budgetMs: 6000 },
    wordsVersion: 1, startedAt: AT, at: AT,
  });
  return plainViewOf({ plainLines, wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true });
}
/** A test that holds no number is kept whole by any clause (case 1); one that holds a number the filler leaves out is case 2. */
const KEEPS_ALL = sentFor('news');
const LEAVES_ONE_OUT = sentFor('figure');
/**
 * A `price` test: its line is CODE'S (lines.js priceClauseOf), stored with no full stop, and it keeps the stored percent and names the close's
 * day, so it is case 1. The model writes only its question; `PRICE_ALONE` is the answer when that call failed.
 */
function sentForPrice({ question = shown(ASKED) } = {}) {
  const form = formOf({ kind: 'price' });
  const input = plainInputOf(form);
  const { clause } = priceClauseOf({ company: input.company, test: input.test });
  const plainLines = plainLinesOf({
    form, input, test: { written: null, trimmed: null, refused: null, shown: clause }, testBy: 'code', question,
    call: { made: true, why: null, failed: null, timedOut: false, model: 'a-made-up-model', inputTokens: 1, outputTokens: 1, costUsd: 0.000012, elapsedMs: 1, budgetMs: 6000 },
    wordsVersion: 1, startedAt: AT, at: AT,
  });
  return plainViewOf({ plainLines, wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true });
}
const PRICE = sentForPrice();
const PRICE_ALONE = sentForPrice({ question: missing() });
const PRICE_CLAUSE = "Zentrobe Sheds's stock falls 20% from its Dec 21 close";

const [NORTHLINE, COPPERVALE] = PLANS_ANSWERS.boardChoose.rows;
const STORED = NORTHLINE.test.line;
const rowsOf = (...rows) => plansViewOf({ ...PLANS_ANSWERS.empty, rows, counts: { toChoose: rows.length, following: 0, max: 5 } }).rows;
const answer = (body) => async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body });
/** A plan's page as the hook keeps it, read by the service from the server's answer. */
async function pageOf(kind, plain) {
  const more = plain ? { plain } : {};
  net.next = kind === 'choose' ? answer({ ...PLANS_PAGES.free, ...more }) : answer({ plan: { ...PLANS_PAGES.followed.plan, ...more } });
  const out = kind === 'choose' ? await readPlanToChoose({ sessionId: 'form-northline' }) : await readFollowedPlan({ planId: 'form-northline' });
  expect(out.ok).toBe(true);
  return { kind, status: 'ready', opened: 1, busy: null, error: null, said: null, facts: out.page };
}

let view;
let errors;
beforeEach(() => { view = null; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
const all = (sel, root = document.body) => [...root.querySelectorAll(sel)];
const one = (sel, root) => { const found = all(sel, root); expect(found.length, sel).toBeLessThan(2); return found[0] ?? null; };
const textOf = (sel, root) => one(sel, root)?.textContent ?? null;
/** An element's HTML with React's own ids numbered in the order they come: they count up with every mount, and say nothing of the page. */
function htmlOf(sel) {
  const seen = new Map();
  return one(sel).outerHTML.replace(/_r_[0-9a-z]+_/g, (id) => { if (!seen.has(id)) seen.set(id, `_id${seen.size}_`); return seen.get(id); });
}

const AGENT_READY = { status: 'ready', agent: { name: 'Astra' } };
function showBoard(layout, ...rows) {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <PlanBoard rows={rows} held={[]} counts={{ toChoose: rows.length, following: 0, max: 5 }} shown={{ half: null, sort: 'confidence' }} onShow={() => {}} onOpen={() => {}} arrive={() => {}} arriveRow={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
}
/** The plans followed, as Monitoring lists them (sections/FollowedRows.jsx), every row closed. */
function showFollowed(layout, ...rows) {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
        <FollowedRows rows={rows} counts={{ toChoose: 0, following: rows.length, max: 5 }} onOpenPlan={() => {}} onNewIdea={() => {}} arriveRow={() => {}} />
      </HubPlansContext.Provider>
    </HubLayoutContext.Provider>,
  );
}
function showPage(layout, page, { agent = AGENT_READY, row = rowsOf(NORTHLINE)[0], chart = null } = {}) {
  view?.unmount();
  view = mount(
    <HubAgentFormContext.Provider value={agent}>
      <HubLayoutContext.Provider value={layout}>
        <PlanPage page={page} row={row} chart={chart} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
      </HubLayoutContext.Provider>
    </HubAgentFormContext.Provider>,
  );
}
function showSheet(layout, plan) {
  view?.unmount();
  const brought = { runId: 'run-1', from: { place: 'own_words', thought: 'The grid is full' }, plan, count: 1 };
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <GuidePlanSheet brought={brought} agent={agentCalled('Astra')} phone={layout === 'phone'} opener={null} onClose={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
}
/** The card's lines, in their order: its title, the large line, and every small line under it. */
const cardOf = (sel) => { const card = one(sel); return card ? [card.querySelector('h3').textContent, card.querySelector('div').textContent, ...all('p', card).map((p) => p.textContent)] : null; };
const BESIDE = '[data-hub-plan-part="wrongIf"]';
const IN_TAB = '[data-hub-plan-risk="wrongIf"]';
const openTab = (key) => click(one(`[data-hub-plan-tab="${key}"]`));

it('the made-up answers are the two cases, as the server\'s own view sends them', () => {
  expect(KEEPS_ALL).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
  expect(LEAVES_ONE_OUT).toEqual({ test: { clause: LINE, case: 'leaves_one_out' }, question: { line: ASKED } });
  expect(sentFor('news', { test: refused(LINE), question: refused(ASKED) })).toBeNull();
  expect(sentFor('news', { test: missing(), question: missing() })).toBeNull();
});

describe.each(LAYOUTS)('the Plans tab\'s row, %s', (layout) => {
  const testOf = (rowId) => one(`[data-hub-plan-row="${rowId}"] [data-hub-plan-test]`);

  it('case 1, the plain clause keeps every number and day: it stands after "Wrong if", in the stored line\'s place', () => {
    showBoard(layout, ...rowsOf({ ...NORTHLINE, plainTest: KEEPS_ALL.test }));
    const test = testOf(NORTHLINE.sessionId);
    expect([test.textContent, test.dataset.hubPlanPlain]).toEqual([`Wrong if ${LINE}`, 'keeps_all']);
    expect(test.textContent).not.toContain(STORED);
  });

  it('case 2, the plain clause leaves one out: it stands after the card\'s own title, and never after "Wrong if"', () => {
    showBoard(layout, ...rowsOf({ ...NORTHLINE, plainTest: LEAVES_ONE_OUT.test }));
    const test = testOf(NORTHLINE.sessionId);
    expect([test.textContent, test.dataset.hubPlanPlain]).toEqual([`What could go wrong: ${LINE}`, 'leaves_one_out']);
    expect(one('[data-hub-plan-row]').textContent).not.toMatch(/Wrong if|watches for/);
    expect(one('[data-hub-plan-row]').textContent).not.toContain(STORED);
  });

  it('case 3, no plain line (refused, missing, an older plan, the switch off): today\'s line, and the row is today\'s row to the letter', () => {
    showBoard(layout, ...rowsOf(NORTHLINE));
    const today = htmlOf('[data-hub-plan-row]');
    expect(textOf('[data-hub-plan-test]')).toBe(`Wrong if ${STORED}`);
    for (const plainTest of [null, sentFor('news', { test: refused(LINE) })?.test ?? null, sentFor('news', { test: missing() })?.test ?? null, { clause: LINE, case: 'a case from a later build' }]) {
      showBoard(layout, ...rowsOf({ ...NORTHLINE, plainTest }));
      expect(htmlOf('[data-hub-plan-row]')).toBe(today);
    }
  });

  it('a price test keeps its percent at the line\'s end in every case, beside the plain clause too', () => {
    const [bare, plain] = rowsOf(COPPERVALE, { ...COPPERVALE, sessionId: 's-plain', plainTest: { clause: "Coppervale Cable's stock falls 8% from its Dec 21 close", case: 'keeps_all' } });
    expect(bare.test.percent).toBe(8);
    showBoard(layout, bare, plain);
    expect(testOf(COPPERVALE.sessionId).textContent).toBe(`Wrong if ${COPPERVALE.test.line}8%`);
    expect(testOf('s-plain').textContent).toBe("Wrong if Coppervale Cable's stock falls 8% from its Dec 21 close8%");
    expect(all('[data-hub-plan-percent]').map((el) => el.textContent)).toEqual(['8%', '8%']);
  });

  // Since monitoring in tabs, a plan the player follows is a row of Monitoring's own list. It takes its line by the same rule, after that list's
  // approved words. The list's form is by its own width; on a phone a closed row is the company and the last check alone, and says no test.
  it('a followed plan\'s row is drawn by the same row: the three cases read the same', () => {
    const [followed] = PLANS_ANSWERS.boardFollowing.rows;
    const rows = rowsOf({ ...followed, planId: 'p-1', plainTest: KEEPS_ALL.test }, { ...followed, planId: 'p-2', plainTest: LEAVES_ONE_OUT.test }, { ...followed, planId: 'p-3' });
    expect(rows.map((r) => r.kind)).toEqual(['followed', 'followed', 'followed']);
    const { restore } = installFakeLayout({ followedWidth: layout === 'phone' ? 362 : 932 });
    try {
      showFollowed(layout, ...rows);
      // The line as it is shown, and as it is read aloud in its place.
      const lines = all('[data-hub-followed-test]').map((el) => [el.textContent, el.closest('[aria-hidden="true"]').previousElementSibling.textContent]);
      const titled = `What could go wrong: ${LINE}`;
      expect(lines).toEqual(layout === 'phone' ? [] : [[LINE, `Idea wrong: ${LINE}`], [titled, titled], [followed.test.line, `Idea wrong: ${followed.test.line}`]]);
      expect(['p-1', 'p-2', 'p-3'].map((id) => PLAIN_WORDS.test(one(`[data-hub-followed-plan="${id}"]`).textContent))).toEqual([layout === 'desktop', layout === 'desktop', false]);
    } finally { restore(); }
  });

  it('a row with no stored test draws no line, even if a plain test came with it', () => {
    showBoard(layout, ...rowsOf({ ...NORTHLINE, test: null, plainTest: KEEPS_ALL.test }));
    expect(one('[data-hub-plan-test]')).toBeNull();
    expect(one('[data-hub-plan-row]').textContent).not.toMatch(PLAIN_WORDS);
  });
});

describe.each(LAYOUTS)('the guide\'s sheet, %s', (layout) => {
  /** The row's head, its large line, and the small one under it when there is one. */
  const wrong = () => { const el = one('[data-hub-guide-beside="wrong"]'); return el && [el.querySelector('h3').textContent, ...all(':scope > div > p', el).map((p) => p.textContent)]; };

  it('case 1: the plain clause after the sheet\'s own "Wrong if", with the sheet\'s own full stop', () => {
    showSheet(layout, rowsOf({ ...NORTHLINE, plainTest: KEEPS_ALL.test })[0]);
    expect(wrong()).toEqual([GUIDE.sheet.wrongFirst, `Wrong if ${LINE}.`]);
  });

  it('case 2: the plain clause as a sentence, and small under it what the agent watches for: the exact test', () => {
    showSheet(layout, rowsOf({ ...NORTHLINE, plainTest: LEAVES_ONE_OUT.test })[0]);
    expect(wrong()).toEqual([GUIDE.sheet.wrongFirst, SENTENCE, `What Astra watches for: ${STORED}`]);
  });

  it('case 3: today\'s line', () => {
    showSheet(layout, rowsOf(NORTHLINE)[0]);
    expect(wrong()).toEqual([GUIDE.sheet.wrongFirst, `Wrong if ${STORED}.`]);
    expect(document.body.textContent).not.toMatch(PLAIN_WORDS);
  });

  it('a clause never gets two full stops, and a stored test that ends in one keeps the one', () => {
    showSheet(layout, rowsOf({ ...NORTHLINE, plainTest: { clause: `${LINE}.`, case: 'keeps_all' } })[0]);
    expect(wrong()[1]).toBe(`Wrong if ${LINE}.`);
    showSheet(layout, rowsOf({ ...NORTHLINE, test: { line: `${STORED}.`, percent: null } })[0]);
    expect(wrong()[1]).toBe(`Wrong if ${STORED}.`);
  });

  it('a plan with no stored test has no such row', () => {
    showSheet(layout, rowsOf({ ...NORTHLINE, test: null, plainTest: KEEPS_ALL.test })[0]);
    expect(wrong()).toBeNull();
  });

  it('a price test, whose line code writes: the clause after the sheet\'s own "Wrong if", with the sheet\'s own full stop; and so on the Plans tab\'s row', () => {
    const [row] = rowsOf({ ...NORTHLINE, plainTest: PRICE.test });
    showSheet(layout, row);
    expect(wrong()).toEqual([GUIDE.sheet.wrongFirst, `Wrong if ${PRICE_CLAUSE}.`]);
    showBoard(layout, row);
    expect(one('[data-hub-plan-row] [data-hub-plan-test]').textContent.startsWith(`Wrong if ${PRICE_CLAUSE}`)).toBe(true);
    expect(one('[data-hub-plan-row]').textContent).not.toContain(STORED);
  });
});

describe.each(LAYOUTS)('the card "What could go wrong" and the Why tab, %s', (layout) => {
  describe.each(['choose', 'followed'])('a plan to %s', (kind) => {
    const savedOf = (page) => page.facts.saved;

    it('BOTH LINES SHOWN: the plain sentence, the approved line, then what the agent watches for with the exact test; the Why tab asks the plain question alone', async () => {
      const page = await pageOf(kind, KEEPS_ALL);
      showPage(layout, page);
      const stored = savedOf(page).wrongIf;
      expect(cardOf(BESIDE)).toEqual([PLANS.chart.risk, SENTENCE, 'If that happens, the idea is wrong.', `What Astra watches for: ${stored}`]);
      expect(one(`${BESIDE} [data-hub-plan-plain]`).textContent).toBe(SENTENCE);
      // the Why tab is the one open at first
      const question = one('[data-hub-plan-part="question"]');
      expect([question.querySelector('h3').textContent, question.querySelector('div').textContent, Object.hasOwn(question.dataset, 'hubPlanPlain')]).toEqual([PLANS.run.parts.question, ASKED, true]);
      expect(question.textContent).not.toContain(savedOf(page).question);
      expect(all('p', question)).toEqual([]);
      // the Risks tab's own copy of the card is the same card
      openTab('risks');
      expect(cardOf(IN_TAB)).toEqual([PLANS.chart.risk, SENTENCE, 'If that happens, the idea is wrong.', `What Astra watches for: ${stored}`]);
    });

    it('THE CARD SHOWS THE PLAIN CLAUSE IN CASE 2 TOO: the exact test stands under it', async () => {
      const page = await pageOf(kind, LEAVES_ONE_OUT);
      expect(page.facts.plain.test.case).toBe('leaves_one_out');
      showPage(layout, page);
      expect(cardOf(BESIDE)).toEqual([PLANS.chart.risk, SENTENCE, 'If that happens, the idea is wrong.', `What Astra watches for: ${savedOf(page).wrongIf}`]);
      // and so does the Risks tab's own copy of the card
      openTab('risks');
      expect(cardOf(IN_TAB)).toEqual([PLANS.chart.risk, SENTENCE, 'If that happens, the idea is wrong.', `What Astra watches for: ${savedOf(page).wrongIf}`]);
    });

    it('A PRICE TEST, WHOSE LINE CODE WRITES, as the server\'s own view sends it: the card beside the plan and in the Risks tab, and the plain question on the Why tab', async () => {
      expect(PRICE).toEqual({ test: { clause: PRICE_CLAUSE, case: 'keeps_all' }, question: { line: ASKED } });
      const page = await pageOf(kind, PRICE);
      showPage(layout, page);
      const card = [PLANS.chart.risk, `${PRICE_CLAUSE}.`, 'If that happens, the idea is wrong.', `What Astra watches for: ${savedOf(page).wrongIf}`];
      expect(cardOf(BESIDE)).toEqual(card);
      expect(textOf('[data-hub-plan-part="question"] div')).toBe(ASKED);
      openTab('risks');
      expect(cardOf(IN_TAB)).toEqual(card);
      // the price line alone (the call for the question failed): the card is plain, the question as it was saved
      const alone = await pageOf(kind, PRICE_ALONE);
      showPage(layout, alone);
      expect(cardOf(BESIDE)).toEqual(card);
      expect(textOf('[data-hub-plan-part="question"] div')).toBe(savedOf(alone).question);
    });

    it('THE TEST REFUSED OR MISSING, the question shown: today\'s card with no "watches for" line; the plain question still stands', async () => {
      for (const test of [refused(LINE), missing()]) {
        const page = await pageOf(kind, sentFor('news', { test }));
        showPage(layout, page);
        expect(cardOf(BESIDE)).toEqual([PLANS.chart.risk, savedOf(page).wrongIf, 'If that happens, the idea is wrong.']);
        expect(one('[data-hub-plan-watches]')).toBeNull();
        expect(one(`${BESIDE} [data-hub-plan-plain]`)).toBeNull();
        expect(textOf('[data-hub-plan-part="question"] div')).toBe(ASKED);
      }
    });

    it('THE QUESTION REFUSED OR MISSING, the test shown: the question as it was saved; the card is plain', async () => {
      for (const question of [refused(ASKED), missing()]) {
        const page = await pageOf(kind, sentFor('news', { question }));
        showPage(layout, page);
        const part = one('[data-hub-plan-part="question"]');
        expect([part.querySelector('div').textContent, Object.hasOwn(part.dataset, 'hubPlanPlain')]).toEqual([savedOf(page).question, false]);
        expect(cardOf(BESIDE)[1]).toBe(SENTENCE);
      }
    });

    it('NOTHING PLAIN SENT (both refused, both missing, an older plan, the switch off): the page is today\'s page to the letter', async () => {
      const bare = await pageOf(kind, null);
      showPage(layout, bare);
      const today = htmlOf('[data-hub-plan-page]');
      expect(cardOf(BESIDE)).toEqual([PLANS.chart.risk, savedOf(bare).wrongIf, 'If that happens, the idea is wrong.']);
      expect(textOf('[data-hub-plan-part="question"] div')).toBe(savedOf(bare).question);
      expect(today).not.toMatch(PLAIN_WORDS);
      for (const none of [sentFor('news', { test: refused(LINE), question: refused(ASKED) }), sentFor('news', { test: missing(), question: missing() })]) {
        expect(none).toBeNull();
        showPage(layout, await pageOf(kind, none));
        expect(htmlOf('[data-hub-plan-page]')).toBe(today);
      }
      openTab('risks');
      expect(cardOf(IN_TAB)).toEqual([PLANS.chart.risk, savedOf(bare).wrongIf, 'If that happens, the idea is wrong.']);
    });

    it('an agent with no name is "your agent", in the hub\'s own words; so is one that is not read yet', async () => {
      const page = await pageOf(kind, KEEPS_ALL);
      for (const agent of [null, { status: 'loading' }, { status: 'ready', agent: null }, { status: 'ready', agent: { name: '   ' } }]) {
        showPage(layout, page, { agent });
        expect(textOf('[data-hub-plan-watches]')).toBe(`What your agent watches for: ${savedOf(page).wrongIf}`);
      }
    });

    it('a plan with no stored test has no card, whatever came with it', async () => {
      const page = await pageOf(kind, KEEPS_ALL);
      showPage(layout, { ...page, facts: { ...page.facts, saved: { ...page.facts.saved, wrongIf: null } } });
      expect(one(BESIDE)).toBeNull();
      expect(one('[data-hub-plan-watches]')).toBeNull();
    });

    it('a plan with no stored question has no question part, whatever came with it', async () => {
      const page = await pageOf(kind, KEEPS_ALL);
      showPage(layout, { ...page, facts: { ...page.facts, saved: { ...page.facts.saved, question: null } } });
      expect(one('[data-hub-plan-part="question"]')).toBeNull();
      expect(one('[data-hub-plan-saved]')?.textContent ?? '').not.toContain(ASKED);
    });
  });

  it('a price test, whose line code writes: the sentence with the card\'s full stop, and the exact test under it', async () => {
    const clause = "Northline Grid's stock falls 8% from its Dec 21 close";
    const page = await pageOf('choose', { test: { clause, case: 'keeps_all' }, question: null });
    showPage(layout, page);
    expect(cardOf(BESIDE)).toEqual([PLANS.chart.risk, `${clause}.`, 'If that happens, the idea is wrong.', `What Astra watches for: ${page.facts.saved.wrongIf}`]);
  });

  it('the Dates tab keeps the stored test beside its day, with a plain line or without: the go names no words for that place', async () => {
    const chart = { status: 'ready', picture: PICTURES.wrongIfDate };
    const lineOf = async (plain) => {
      const page = await pageOf('choose', plain);
      showPage(layout, page, { chart });
      openTab('dates');
      return [one('[data-hub-plan-date="wrongIf"]').lastElementChild.textContent, page.facts.saved.wrongIf];
    };
    const [withPlain, stored] = await lineOf(KEEPS_ALL);
    expect(withPlain).toBe(stored);
    expect(await lineOf(null)).toEqual([stored, stored]);
  });
});
