// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPlainLines.guideOn.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART B, ON THE PLAN'S PAGE WITH THE GUIDE'S SWITCH ON (the review of 28 Dec 2026). With that switch on the page draws the
// card "What could go wrong" through another arm of its code, inside the place a pointer of the guide can stand at. The card there is the same
// card: the plain sentence, the approved line, then what the agent watches for with the exact test; and with nothing plain sent, today's card.
// The other test of these screens (PlanPlainLines.jsdom.test.jsx) runs with the guide's switch as it ships, off, and so never draws this arm.
// Every plan, company and line is made up; the lines are filler.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next() }));
vi.mock('../../config/onboardingGuideFlags', () => ({ ONBOARDING_GUIDE_ENABLED: true }));

import { click, mount } from './__fixtures__/hubTestKit';
import { PLANS_ANSWERS, PLANS_PAGES } from './__fixtures__/plansFixtures';
import { POINTS } from './hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { HubAgentFormContext } from './HubAgentForm';
import { HubLayoutContext } from './HubParts';
import PlanPage from './sections/PlanPage';
import { plansViewOf, readFollowedPlan, readPlanToChoose } from '../../services/directionPlansService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });

const LINE = 'the kettle boils more slowly than before';
const SENTENCE = 'The kettle boils more slowly than before.';
const ASKED = 'Does the lantern still burn through the night?';
const PLAIN_WORDS = /kettle|lantern|watches for/;
const SENT = { test: { clause: LINE, case: 'leaves_one_out' }, question: { line: ASKED } };
const [NORTHLINE] = PLANS_ANSWERS.boardChoose.rows;
const [ROW] = plansViewOf({ ...PLANS_ANSWERS.empty, rows: [NORTHLINE], counts: { toChoose: 1, following: 0, max: 5 } }).rows;
const answer = (body) => async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body });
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
function showPage(layout, page) {
  view?.unmount();
  view = mount(
    <HubAgentFormContext.Provider value={{ status: 'ready', agent: { name: 'Astra' } }}>
      <HubLayoutContext.Provider value={layout}>
        <PlanPage page={page} row={ROW} chart={null} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
      </HubLayoutContext.Provider>
    </HubAgentFormContext.Provider>,
  );
}
/** The card's lines, in their order: its title, the large line, and every small line under it. */
const cardOf = (sel) => { const card = one(sel); return card ? [card.querySelector('h3').textContent, card.querySelector('div').textContent, ...all('p', card).map((p) => p.textContent)] : null; };
/** The card beside the plan, inside the place the guide's pointer for it stands at: only this arm of the page draws that place. */
const POINTED = `[data-hub-guide-place-of="${POINTS.WRONG}"] [data-hub-plan-part="wrongIf"]`;
const IN_TAB = '[data-hub-plan-risk="wrongIf"]';

it('the guide\'s switch is on in this file: the page draws the place its pointer stands at, which it draws in no other state', async () => {
  showPage('desktop', await pageOf('choose', null));
  expect(one(`[data-hub-guide-place-of="${POINTS.WRONG}"]`)).not.toBeNull();
  expect(one(`[data-hub-guide-place-of="${POINTS.FOLLOW}"]`)).not.toBeNull();
});

describe.each(['phone', 'desktop'])('the card "What could go wrong" with the guide on, %s', (layout) => {
  describe.each(['choose', 'followed'])('a plan to %s', (kind) => {
    it('THE PLAIN TEST SHOWN: the plain sentence, the approved line, then what the agent watches for with the exact test; the Risks tab\'s copy is the same card', async () => {
      const page = await pageOf(kind, SENT);
      showPage(layout, page);
      const card = [PLANS.chart.risk, SENTENCE, 'If that happens, the idea is wrong.', `What Astra watches for: ${page.facts.saved.wrongIf}`];
      expect(cardOf(POINTED)).toEqual(card);
      expect(one(`${POINTED} [data-hub-plan-plain]`).textContent).toBe(SENTENCE);
      // the Why tab, open at first, asks the plain question alone
      expect(one('[data-hub-plan-part="question"] div').textContent).toBe(ASKED);
      click(one('[data-hub-plan-tab="risks"]'));
      expect(cardOf(IN_TAB)).toEqual(card);
    });

    it('NOTHING PLAIN SENT (refused, missing, an older plan, the switch off): today\'s card, with no "watches for" line and no plain word on the page', async () => {
      const page = await pageOf(kind, null);
      showPage(layout, page);
      expect(cardOf(POINTED)).toEqual([PLANS.chart.risk, page.facts.saved.wrongIf, 'If that happens, the idea is wrong.']);
      expect(one('[data-hub-plan-watches]')).toBeNull();
      expect(one('[data-hub-plan-page]').textContent).not.toMatch(PLAIN_WORDS);
    });

    it('the question shown and the test not: today\'s card beside the plain question', async () => {
      const page = await pageOf(kind, { test: null, question: { line: ASKED } });
      showPage(layout, page);
      expect(cardOf(POINTED)).toEqual([PLANS.chart.risk, page.facts.saved.wrongIf, 'If that happens, the idea is wrong.']);
      expect(one('[data-hub-plan-part="question"] div').textContent).toBe(ASKED);
    });
  });
});
