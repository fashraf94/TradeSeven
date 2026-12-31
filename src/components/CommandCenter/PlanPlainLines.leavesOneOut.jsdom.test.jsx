// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPlainLines.leavesOneOut.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART B — WHEN THE PLAIN CLAUSE LEAVES A NUMBER OR A DAY OUT (the founder's yes of Dec 29, 2026, on the words' owner's card; the
// build page of that day, section 8b). It was a draft until then, and this file held it as one. In each place the clause never stands after
// "Wrong if":
//   - THE PLANS TAB'S ROW, and a followed plan's row in Monitoring's wide list, which takes its line by the same rule: "What could go wrong: ", then
//     the clause with its small first letter;
//   - THE GUIDE'S SHEET, whose head says those words already: the clause as a sentence, and under it, small, what the agent watches for: the
//     exact test, in the plan page's own words and with the plan page's own name for the agent.
// Cases 1 and 3 do not move with it. And in every place that shows a plain clause, one that ends in "U.S." has one full stop at its end.
// Every plan and line is made up; the lines are filler.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));

import { installFakeLayout, mount } from './__fixtures__/hubTestKit';
import { PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { bandAgentNameOf } from './hub/bandModel';
import { GUIDE_COPY as GUIDE, agentCalled } from './hub/guideCopy';
import { HubPlansContext } from './hub/hubBookRead';
import { HubAgentFormContext } from './HubAgentForm';
import { HubLayoutContext } from './HubParts';
import FollowedRows from './sections/FollowedRows';
import GuidePlanSheet from './sections/GuidePlanSheet';
import PlanBoard from './sections/PlanBoard';
import { RiskCard } from './sections/PlanSideCards';
import { plansViewOf } from '../../services/directionPlansService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });

const LINE = 'the kettle boils more slowly than before';
const SENTENCE = 'The kettle boils more slowly than before.';
const LEAVES_ONE_OUT = { clause: LINE, case: 'leaves_one_out' };
const KEEPS_ALL = { clause: LINE, case: 'keeps_all' };
const [NORTHLINE] = PLANS_ANSWERS.boardChoose.rows;
const STORED = NORTHLINE.test.line;
const rowOf = (plainTest) => plansViewOf({ ...PLANS_ANSWERS.empty, rows: [{ ...NORTHLINE, ...(plainTest ? { plainTest } : {}) }], counts: { toChoose: 1, following: 0, max: 5 } }).rows[0];

let view;
let errors;
beforeEach(() => { view = null; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
const one = (sel) => document.body.querySelector(sel);

/** The Plans tab's row: its line, and the case it is marked with. */
function rowSays(layout, row) {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <PlanBoard rows={[row]} held={[]} counts={{ toChoose: 1, following: 0, max: 5 }} shown={{ half: null, sort: 'confidence' }} onShow={() => {}} onOpen={() => {}} arrive={() => {}} arriveRow={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
  const test = one('[data-hub-plan-test]');
  return [test.textContent, test.dataset.hubPlanPlain ?? null];
}
/** The guide's sheet: the head, the large line and every small line under it. */
function sheetSays(layout, plan, agent = agentCalled('Astra')) {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <GuidePlanSheet brought={{ runId: 'run-1', from: { place: 'own_words', thought: 'The grid is full' }, plan, count: 1 }} agent={agent} phone={layout === 'phone'} opener={null} onClose={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
  const el = one('[data-hub-guide-beside="wrong"]');
  return [el.querySelector('h3').textContent, ...[...el.querySelectorAll(':scope > div > p')].map((p) => p.textContent)];
}
/** The plan page's card, with the agent as the hub has read it: its large line and every small one. */
function cardSays(plain, agentRead) {
  view?.unmount();
  view = mount(<HubAgentFormContext.Provider value={agentRead}><RiskCard wrongIf={STORED} plain={plain} /></HubAgentFormContext.Provider>);
  return [one('[data-hub-plan-part="wrongIf"] div').textContent, one('[data-hub-plan-watches]')?.textContent ?? null];
}
/** A followed plan's row in Monitoring's wide list (monitoring in tabs; on a phone a closed row says no test): its line as shown, and as read aloud. */
function followedRowSays(plainTest) {
  view?.unmount();
  const [followed] = PLANS_ANSWERS.boardFollowing.rows;
  const { rows } = plansViewOf({ ...PLANS_ANSWERS.empty, rows: [{ ...followed, ...(plainTest ? { plainTest } : {}) }], counts: { toChoose: 0, following: 1, max: 5 } });
  const { restore } = installFakeLayout({ followedWidth: 932 });
  try {
    view = mount(
      <HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
        <FollowedRows rows={rows} counts={{ toChoose: 0, following: 1, max: 5 }} onOpenPlan={() => {}} onNewIdea={() => {}} arriveRow={() => {}} />
      </HubPlansContext.Provider>,
    );
    const line = one('[data-hub-followed-test]');
    return [line.textContent, line.closest('[aria-hidden="true"]').previousElementSibling.textContent];
  } finally { restore(); }
}

// Since the founder's line of 30 Dec 2026 the column itself is named "What could go wrong", the card's own title. So in every case the cell shows
// its sentence alone under that name, and the title is read aloud once before it (a screen reader is not given the columns' names).
it('a followed plan\'s row, in Monitoring: under the column "What could go wrong" the cell shows the sentence alone, and the title is read aloud before it, in all three cases', () => {
  const stored = PLANS_ANSWERS.boardFollowing.rows[0].test.line;
  expect(followedRowSays(LEAVES_ONE_OUT)).toEqual([LINE, `What could go wrong: ${LINE}`]);
  expect(followedRowSays(KEEPS_ALL)).toEqual([LINE, `What could go wrong: ${LINE}`]);
  expect(followedRowSays(null)).toEqual([stored, `What could go wrong: ${stored}`]);
});

describe.each(['phone', 'desktop'])('case 2, %s', (layout) => {
  it('on the row: the card\'s own title, then the plain clause with its small first letter, in place of "Wrong if"', () => {
    expect(rowSays(layout, rowOf(LEAVES_ONE_OUT))).toEqual([`What could go wrong: ${LINE}`, 'leaves_one_out']);
    // the exact test is not beside it, and the row says nothing of it: the plan's own page does
    expect(one('[data-hub-plan-row]').textContent).not.toMatch(/Wrong if|watches for/);
    expect(one('[data-hub-plan-row]').textContent).not.toContain(STORED);
  });

  it('on the guide\'s sheet: the clause as a sentence, no words before it, and the exact test small under it; the sheet\'s head is the only place that says "What could go wrong"', () => {
    expect(sheetSays(layout, rowOf(LEAVES_ONE_OUT))).toEqual([GUIDE.sheet.wrongFirst, SENTENCE, `What Astra watches for: ${STORED}`]);
    expect(one('[data-hub-guide-watches]').textContent).toBe(`What Astra watches for: ${STORED}`);
    expect(one('[data-hub-guide-beside="wrong"]').textContent.match(/What could go wrong/g)).toHaveLength(1);
    expect(one('[data-hub-guide-beside="wrong"]').textContent).not.toContain('Wrong if');
  });

  it('cases 1 and 3 do not move with it, and hold no small line', () => {
    expect(rowSays(layout, rowOf(KEEPS_ALL))).toEqual([`Wrong if ${LINE}`, 'keeps_all']);
    expect(rowSays(layout, rowOf(null))).toEqual([`Wrong if ${STORED}`, null]);
    expect(sheetSays(layout, rowOf(KEEPS_ALL))).toEqual([GUIDE.sheet.wrongFirst, `Wrong if ${LINE}.`]);
    expect(sheetSays(layout, rowOf(null))).toEqual([GUIDE.sheet.wrongFirst, `Wrong if ${STORED}.`]);
    expect(one('[data-hub-guide-watches]')).toBeNull();
  });

  it('ONE FULL STOP: a clause that ends in "U.S." has one on the row, on the sheet and on the plan page\'s card, in cases 1 and 2', () => {
    const clause = 'the kettle maker sells fewer kettles in the U.S.';
    const sentence = 'The kettle maker sells fewer kettles in the U.S.';
    const says = [
      rowSays(layout, rowOf({ clause, case: 'keeps_all' }))[0], rowSays(layout, rowOf({ clause, case: 'leaves_one_out' }))[0],
      sheetSays(layout, rowOf({ clause, case: 'keeps_all' }))[1], sheetSays(layout, rowOf({ clause, case: 'leaves_one_out' }))[1],
      cardSays(clause, null)[0], followedRowSays({ clause, case: 'keeps_all' })[1], followedRowSays({ clause, case: 'leaves_one_out' })[1],
    ];
    expect(says).toEqual([
      `Wrong if ${clause}`, `What could go wrong: ${clause}`, `Wrong if ${clause}`, sentence, sentence, `What could go wrong: ${clause}`, `What could go wrong: ${clause}`,
    ]);
    for (const line of says) expect(line).not.toMatch(/\.\./);
  });
});

it('the sheet names the agent as the plan page\'s card does, by its name or in the hub\'s own words, and says the same small line', () => {
  for (const read of [{ status: 'ready', agent: { name: 'Astra' } }, null, { status: 'loading' }, { status: 'ready', agent: null }, { status: 'ready', agent: { name: '   ' } }]) {
    const [, watches] = cardSays(LINE, read);
    // the sheet is handed the name as the guide's own scope works it out (hub/guideContext.js useGuide)
    expect(sheetSays('phone', rowOf(LEAVES_ONE_OUT), agentCalled(bandAgentNameOf(read)))[2], JSON.stringify(read)).toBe(watches);
    expect(watches).toBe(`What ${read?.agent?.name?.trim() ? 'Astra' : 'your agent'} watches for: ${STORED}`);
  }
});
