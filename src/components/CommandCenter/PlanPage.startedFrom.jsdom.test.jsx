// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPage.startedFrom.jsdom.test.jsx
//
// The plan page, the groundwork of the onboarding guide (the plan thread's go of 24 Dec 2026, Part 4), on the phone and wide:
//   - item 1, the line that says where a plan's direction started, in the approved words, for every place on the server's list. "The
//     direction is never shown as the thought. A plan with no `startedFrom` shows no line."
//   - item 5, the Dates tab when the server has left out a check day that has passed: what the check looks at stays, and no date is drawn.
//     The chart names a report's day too, there and on the card of what could go wrong: it can be that very day, and goes with it.
// The rows and the plan are read by the tab's own service, as the page gets them; its network is a stand-in.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
const net = vi.hoisted(() => ({ body: null }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => net.body }) }));

import { click, mount } from './__fixtures__/hubTestKit';
import { pictures as CHARTS } from './__fixtures__/planPageAnswers.json';
import { PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { formatHubMarketDate } from './hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { HubLayoutContext } from './HubParts';
import PlanPage from './sections/PlanPage';
import { plansViewOf, readFollowedPlan } from '../../services/directionPlansService';
import { STARTED_FROM_PLACES } from '../../../api/_utils/directionPlans/startedFrom.js';
import { pagePictureOf, pagePlanOf } from '../../../api/_utils/directionPlans/pageCheckDay.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const DIRECTION = 'Power for data centers';
const THOUGHT = 'My cousin says the grid is full';
const LINES = {
  x: `Started from X: ${THOUGHT}`,
  news: `Started from the news: ${THOUGHT}`,
  youtube: `Started from YouTube: ${THOUGHT}`,
  reddit: `Started from Reddit: ${THOUGHT}`,
  tiktok: `Started from TikTok: ${THOUGHT}`,
  own_words: `Started with your own words: ${THOUGHT}`,
};
/** A row as the tab reads it: of either kind, with what the server sent. */
const rowOf = (over = {}) => plansViewOf({
  ...PLANS_ANSWERS.empty, counts: { toChoose: 1, following: 0, max: 5 },
  rows: [{ kind: 'choose', sessionId: 's-1', lead: 'research', symbol: 'NRTL', name: 'Northline Grid', idea: 'Its orders are growing.', direction: DIRECTION, answerBy: null, leaves: 'Dec 31', isNew: false, ended: null, ...over }],
}).rows[0];

let view;
let errors;
beforeEach(() => { view = null; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
});
const show = (layout, row, facts = null, chart = null) => {
  view?.unmount();
  const page = { kind: row.kind, status: facts ? 'ready' : 'loading', opened: 1, busy: null, error: null, said: null, facts };
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <PlanPage page={page} row={row} chart={chart} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
    </HubLayoutContext.Provider>,
  );
};
const all = (sel) => [...view.host.querySelectorAll(sel)];
const started = () => all('[data-hub-plan-started-from]').map((el) => el.textContent);
const header = () => view.host.querySelector('header').textContent;

describe.each(['phone', 'desktop'])('where a plan\'s direction started, %s', (layout) => {
  it('every place on the server\'s list has its approved line, and no other place has one', () => {
    expect(Object.keys(PLANS.page.startedFrom)).toEqual([...STARTED_FROM_PLACES]);
    expect(Object.keys(LINES)).toEqual([...STARTED_FROM_PLACES]);
  });

  it.each(Object.entries(LINES))('%s: "%s", under the plan\'s line and over the direction, which stays in its quotes', (place, line) => {
    show(layout, rowOf({ startedFrom: { place, thought: THOUGHT } }));
    expect(started()).toEqual([line]);
    const [idea, from, direction] = ['Its orders are growing.', line, `"${DIRECTION}"`].map((words) => header().indexOf(words));
    expect(idea).toBeGreaterThan(-1);
    expect([from > idea, direction > from]).toEqual([true, true]);
  });

  it('a followed plan has it too', () => {
    show(layout, rowOf({ kind: 'followed', planId: 'p-1', rev: 1, startedFrom: { place: 'news', thought: THOUGHT } }));
    expect(started()).toEqual([LINES.news]);
  });

  it('a plan that has none shows no line, and the direction does not take its place', () => {
    for (const startedFrom of [undefined, null, { place: 'facebook', thought: THOUGHT }, { place: 'x', thought: '' }, { place: 'x' }]) {
      show(layout, rowOf({ startedFrom }));
      expect(started(), JSON.stringify(startedFrom)).toEqual([]);
      expect(header()).not.toMatch(/Started (from|with)/);
      expect(header()).toContain(`"${DIRECTION}"`);
    }
  });

  it('the player\'s words are only ever text', () => {
    show(layout, rowOf({ startedFrom: { place: 'own_words', thought: '<img src=x onerror=alert(1)> & "more"' } }));
    expect(started()).toEqual(['Started with your own words: <img src=x onerror=alert(1)> & "more"']);
    expect(all('[data-hub-plan-started-from] *')).toEqual([]);
  });
});

describe.each(['phone', 'desktop'])('the Dates tab and a check day that has passed, %s', (layout) => {
  const WHAT = 'Whether orders are still rising.';
  const CHECK = '2026-12-21';
  /** The plan file as the server answers it on `todayEt`, read as the page reads it. */
  const factsOn = async (todayEt, fields = {}) => {
    const nextCheck = { date: CHECK, rule: 'earnings', what: WHAT };
    const plan = {
      planId: 'p-1', rev: 1, status: 'following', choice: { symbol: 'NRTL', name: 'Northline Grid' }, nextCheck, known: [], story: [{ day: '2026-12-22', code: 'started', text: 'You started following Northline Grid (NRTL).' }],
      research: { state: 'complete', fields: { question: { state: 'filled', text: 'Will its orders last?' }, nextCheck: { state: 'filled', ...nextCheck }, ...fields } },
    };
    net.body = { plan: pagePlanOf(plan, todayEt) };
    return (await readFollowedPlan({ planId: 'p-1' })).page;
  };
  const datesOn = async (todayEt) => {
    show(layout, rowOf({ kind: 'followed', planId: 'p-1', rev: 1 }), await factsOn(todayEt));
    const tab = view.host.querySelector('[data-hub-plan-tab="dates"]');
    if (tab) click(tab);
    return all('[data-hub-plan-date]').map((el) => el.textContent);
  };
  it('on the day and before it: the day, its name and what the check looks at; once it has passed: no day, and the rest as it was', async () => {
    const rest = `${PLANS.run.parts.nextCheck}${WHAT}`;
    for (const today of ['2026-12-18', CHECK]) expect(await datesOn(today), today).toEqual([`${formatHubMarketDate(CHECK)}${rest}`]);
    expect(await datesOn('2026-12-22')).toEqual([rest]);
    expect(view.host.textContent).not.toContain(formatHubMarketDate(CHECK));
  });
  it('the chart\'s report, on the check day itself: said in the Dates tab and on both cards of what could go wrong until that day has passed, and in none of them after', async () => {
    const chart = CHARTS.naturalTurn;
    const marks = { nextCheck: { date: CHECK, why: null }, nextReport: { date: CHECK, symbol: 'NRTL', why: null } };
    const line = PLANS.chart.reports('NRTL', formatHubMarketDate(CHECK));
    const saidOn = async (todayEt) => {
      const facts = await factsOn(todayEt, { wrongIf: { state: 'filled', text: 'Orders fall in its next report.' } });
      show(layout, rowOf({ kind: 'followed', planId: 'p-1', rev: 1 }), facts, { status: 'ready', picture: pagePictureOf({ ...chart, plan: { ...chart.plan, ...marks } }, todayEt) });
      const cards = () => all('[data-hub-plan-report]').map((el) => el.textContent);
      const seen = { beside: cards() };
      click(view.host.querySelector('[data-hub-plan-tab="risks"]'));
      seen.risks = cards();
      click(view.host.querySelector('[data-hub-plan-tab="dates"]'));
      seen.dates = all('[data-hub-plan-date="report"]').map((el) => el.lastChild.textContent);
      // the chart itself is there either way
      expect(all('[data-hub-plan-part="wrongIf"]')).toHaveLength(1);
      return seen;
    };
    for (const today of ['2026-12-18', CHECK]) expect(await saidOn(today), today).toEqual({ beside: [line], risks: [line, line], dates: [line] });
    expect(await saidOn('2026-12-22')).toEqual({ beside: [], risks: [], dates: [] });
    expect(view.host.textContent).not.toContain('reports next');
  });
});
