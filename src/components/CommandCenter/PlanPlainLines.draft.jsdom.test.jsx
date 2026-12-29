// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPlainLines.draft.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART B — THE DRAFT FOR CASE 2, NOT APPROVED AND SHOWN TO NO PLAYER (the plan thread's go of 27 Dec 2026, section 1): when
// the plain clause leaves a number or a day out, the row and the guide's sheet "would lead with the card's own title, "What could go wrong: "
// and then the plain clause, instead of "Wrong if"". The build keeps it one named constant away (hub/planBoardModel.js LEAVES_ONE_OUT_SHOWS).
// This file stands in for that one line: the board's model answers case 2 as the draft would, and the row and the sheet are drawn. It holds
// that the one-line change is all it takes, and that cases 1 and 3 do not move with it. With the constant as shipped, the same rows are in
// PlanPlainLines.jsdom.test.jsx. Every plan and line is made up; the lines are filler.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));
// The one line, changed: case 2 shows the draft. Everything else of the model is its own.
vi.mock('./hub/planBoardModel', async (importOriginal) => {
  const model = await importOriginal();
  return { ...model, LEAVES_ONE_OUT_SHOWS: model.TEST_SHOWS.TITLED, testLineOf: (row) => model.testLineOf(row, model.TEST_SHOWS.TITLED) };
});

import { installFakeLayout, mount } from './__fixtures__/hubTestKit';
import { PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { GUIDE_COPY as GUIDE, agentCalled } from './hub/guideCopy';
import { HubPlansContext } from './hub/hubBookRead';
import { HubLayoutContext } from './HubParts';
import FollowedRows from './sections/FollowedRows';
import GuidePlanSheet from './sections/GuidePlanSheet';
import PlanBoard from './sections/PlanBoard';
import { plansViewOf } from '../../services/directionPlansService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });

const LINE = 'the kettle boils more slowly than before';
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
function sheetSays(layout, plan) {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <GuidePlanSheet brought={{ runId: 'run-1', from: { place: 'own_words', thought: 'The grid is full' }, plan, count: 1 }} agent={agentCalled('Astra')} phone={layout === 'phone'} opener={null} onClose={() => {}} reducedMotion />
    </HubLayoutContext.Provider>,
  );
  const el = one('[data-hub-guide-beside="wrong"]');
  return [el.querySelector('h3').textContent, el.querySelector(':scope > div > p').textContent];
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

it('the draft on a followed plan\'s row, in Monitoring: case 2 leads with the card\'s own title, shown and read aloud, and cases 1 and 3 do not move with it', () => {
  const stored = PLANS_ANSWERS.boardFollowing.rows[0].test.line;
  expect(followedRowSays({ clause: LINE, case: 'leaves_one_out' })).toEqual([`What could go wrong: ${LINE}`, `What could go wrong: ${LINE}`]);
  expect(followedRowSays({ clause: LINE, case: 'keeps_all' })).toEqual([LINE, `Idea wrong: ${LINE}`]);
  expect(followedRowSays(null)).toEqual([stored, `Idea wrong: ${stored}`]);
});

describe.each(['phone', 'desktop'])('the draft, %s', (layout) => {
  it('case 2 on the row: the card\'s own title, then the plain clause, in place of "Wrong if"', () => {
    expect(rowSays(layout, rowOf({ clause: LINE, case: 'leaves_one_out' }))).toEqual([`What could go wrong: ${LINE}`, 'leaves_one_out']);
  });

  it('case 2 on the guide\'s sheet: the same, with the sheet\'s own full stop', () => {
    expect(sheetSays(layout, rowOf({ clause: LINE, case: 'leaves_one_out' }))).toEqual([GUIDE.sheet.wrongFirst, `What could go wrong: ${LINE}.`]);
  });

  it('cases 1 and 3 do not move with it', () => {
    expect(rowSays(layout, rowOf({ clause: LINE, case: 'keeps_all' }))).toEqual([`Wrong if ${LINE}`, 'keeps_all']);
    expect(rowSays(layout, rowOf(null))).toEqual([`Wrong if ${STORED}`, null]);
    expect(sheetSays(layout, rowOf({ clause: LINE, case: 'keeps_all' }))[1]).toBe(`Wrong if ${LINE}.`);
    expect(sheetSays(layout, rowOf(null))[1]).toBe(`Wrong if ${STORED}.`);
  });
});
