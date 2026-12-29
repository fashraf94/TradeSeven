// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanOpening.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART A, AS A PLAYER READS IT (the plan thread's go of 27 Dec 2026), on the phone and wide, for every kind of plan: from an
// offered direction, from a typed thought, from a typed area, from a company or a ticker alone, and an older plan.
//   - THE PLANS TAB'S ROW opens with the sentence, alone in the idea's place; a long typed thought is cut in it (D5).
//   - THE PLAN'S OWN PAGE opens with the sentence whole, and what the company sells stands under it, smaller. D3: "The under-line is drawn only
//     when it truly is the "sells" line."
//   - D4: "On a plan from an offered direction the quoted line is left out, on the row and on the page. The player typed nothing." A typed one's
//     words are in the sentence, and are not said a second time under it.
//   - "Only a company or ticker typed: Nothing changes."
// The rows are read by the tab's own service, as the screens get them; nothing here asks the network for anything. Every row, company and
// typed word is made up. The guide's pointer and its sheet are in CommandCenterHub.guideOpening.jsdom.test.jsx, with the guide's switch on.

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));

import { mount } from './__fixtures__/hubTestKit';
import { PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { HubPlansContext } from './hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { ideaSlideOf } from './hub/monitorModel';
import { OPENING_WORDS_MOST } from './hub/planBoardModel';
import { HubLayoutContext } from './HubParts';
import FollowedRows from './sections/FollowedRows';
import PlanBoard from './sections/PlanBoard';
import PlanPage from './sections/PlanPage';
import { plansViewOf } from '../../services/directionPlansService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const SELLS = 'It sells switchgear to the firms that build data centers.';
const QUESTION = 'Will orders for switchgear keep rising?';
const THOUGHT = 'The grid is full';
const AREA = 'Power for data centers';
const [NORTHLINE] = PLANS_ANSWERS.boardChoose.rows;
/** A row as the tab reads it, with what the server sent. The company's whole name, as the server sends one. */
const rowOf = (over = {}) => plansViewOf({
  ...PLANS_ANSWERS.empty, counts: { toChoose: 1, following: 0, max: 5 },
  rows: [{ ...NORTHLINE, sessionId: 's-1', name: 'The Northline Grid Company, Inc.', idea: SELLS, isNew: false, ...over }],
}).rows[0];

/** Every kind of plan: what the server sends for it, and what a player reads. `opening` null: no sentence, the row's line as before. */
const KINDS = {
  'an offered direction': {
    sent: { direction: 'Electric grid equipment', cameFrom: { kind: 'offered', offerId: 'electric-grid-equipment' }, sells: SELLS },
    kind: 'offered', opening: 'If more power lines get built and repaired, Northline Grid sells more.', under: SELLS,
  },
  'a typed thought': {
    sent: { direction: THOUGHT, cameFrom: { kind: 'thought', offerId: null }, sells: SELLS },
    kind: 'thought', opening: 'You said "The grid is full." If you are right, Northline Grid does more business.', under: SELLS,
  },
  'a typed area': {
    sent: { direction: AREA, cameFrom: { kind: 'area', offerId: null }, sells: SELLS },
    kind: 'area', opening: 'You asked about "Power for data centers." If demand goes up, Northline Grid does more business.', under: SELLS,
  },
  // The server reads an older row's typed words as an area, and sends no line on what the company sells: its `idea` may be the form's question.
  'an older plan with typed words': {
    sent: { direction: AREA, cameFrom: { kind: 'area', offerId: null }, sells: null, idea: QUESTION },
    kind: 'area', opening: 'You asked about "Power for data centers." If demand goes up, Northline Grid does more business.', under: null,
  },
  'a ticker alone': { sent: { direction: null, cameFrom: { kind: 'company', offerId: null }, sells: null, idea: QUESTION }, kind: null, opening: null, line: QUESTION, quoted: null },
  'one company named in a sentence': {
    sent: { direction: 'Northline will win the grid', cameFrom: { kind: 'company', offerId: null }, sells: null, idea: QUESTION },
    kind: null, opening: null, line: QUESTION, quoted: '"Northline will win the grid"',
  },
  // Review PT-3. A company alone whose row DOES keep the line on what the company sells (every row stored by this build does): still nothing
  // changes. That line is the row's line, once, as before: it is no under-line, for there is no sentence over it.
  'a ticker alone, whose row keeps what the company sells': {
    sent: { direction: null, cameFrom: { kind: 'company', offerId: null }, sells: SELLS, idea: SELLS }, kind: null, opening: null, line: SELLS, quoted: null,
  },
  'one company named in a sentence, whose row keeps what the company sells': {
    sent: { direction: 'Northline will win the grid', cameFrom: { kind: 'company', offerId: null }, sells: SELLS, idea: SELLS },
    kind: null, opening: null, line: SELLS, quoted: '"Northline will win the grid"',
  },
  'a row that does not say where it came from': { sent: { direction: AREA }, kind: null, opening: null, line: SELLS, quoted: `"${AREA}"` },
};
/** What makes a row a followed plan's, as the tab's rows have it. */
const FOLLOWED = { kind: 'followed', planId: 'p-1', rev: 1 };

let view;
let errors;
beforeEach(() => { view = null; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
});
const all = (sel) => [...view.host.querySelectorAll(sel)];
const one = (sel) => { const found = all(sel); expect(found.length, sel).toBeLessThan(2); return found[0] ?? null; };

const showBoard = (layout, ...rows) => {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}><HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
      <PlanBoard rows={rows} held={[]} counts={{ toChoose: rows.length, following: 0, max: 5 }} shown={{ sort: 'confidence' }} onShow={() => {}} onOpen={() => {}} arrive={() => {}} arriveRow={() => {}} reducedMotion />
    </HubPlansContext.Provider></HubLayoutContext.Provider>,
  );
};
const showList = (layout, ...rows) => {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}><HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
      <FollowedRows rows={rows} counts={{ toChoose: 0, following: rows.length, max: 5 }} onOpenPlan={() => {}} onNewIdea={() => {}} arriveRow={() => {}} />
    </HubPlansContext.Provider></HubLayoutContext.Provider>,
  );
};
const showPage = (layout, row) => {
  view?.unmount();
  const page = { kind: row.kind, status: 'loading', opened: 1, busy: null, error: null, said: null, facts: null };
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <PlanPage page={page} row={row} chart={null} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
    </HubLayoutContext.Provider>,
  );
};
const header = () => view.host.querySelector('header');

describe.each(['phone', 'desktop'])('the Plans tab\'s row, %s', (layout) => {
  it.each(Object.entries(KINDS))('%s', (_name, { sent, kind, opening, line, quoted }) => {
    showBoard(layout, rowOf(sent));
    const idea = one('[data-hub-plan-idea]');
    if (opening) {
      // the sentence, alone in the idea's place, marked with its kind; the quoted words are not under it, and neither is the "sells" line
      expect([idea.textContent, idea.dataset.hubPlanOpening]).toEqual([opening, kind]);
      expect(one('[data-hub-plan-direction]')).toBeNull();
      expect(one('[data-hub-plan-row]').textContent.split(opening)).toHaveLength(2);
      for (const words of [SELLS, QUESTION]) expect(one('[data-hub-plan-row]').textContent, words).not.toContain(words);
    } else {
      // nothing changes: the row's line, and the player's words in their quotes under it when they typed a sentence
      expect([idea.textContent, Object.hasOwn(idea.dataset, 'hubPlanOpening')]).toEqual([line, false]);
      expect(one('[data-hub-plan-direction]')?.textContent ?? null).toBe(quoted);
      expect(one('[data-hub-plan-row]').textContent).not.toMatch(/You said|You asked about|does more business|sells more\./);
    }
  });

  // Review PT-2, since monitoring in tabs (the go of 27 Dec 2026, ruling 3): a plan the player follows is a row of a list of its own, in Monitoring
  // (sections/FollowedRows.jsx). Closed, the row says nothing of the idea. Open, its first slide says the same sentence: the half
  // from "If" on is its heading, and the half that quotes the player stands above it. A plan without a sentence is headed by the row's line.
  it.each(Object.entries(KINDS))('a followed plan, %s: its row says nothing of the idea, and the open row opens with it', (_name, { sent, kind, opening, line }) => {
    const row = rowOf({ ...sent, ...FOLLOWED });
    expect(row.kind).toBe('followed');
    showList(layout, row);
    expect([all('[data-hub-followed-row="closed"]').length, one('[data-hub-plan-idea]'), one('[data-hub-plan-direction]')]).toEqual([1, null, null]);
    for (const words of [SELLS, QUESTION, sent.direction].filter(Boolean)) expect(one('[data-hub-followed-row]').textContent, words).not.toContain(words);
    expect(one('[data-hub-followed-row]').textContent).not.toMatch(/You said|You asked about|does more business|sells more\./);
    const { above, heading } = ideaSlideOf({ row, panel: { parts: null, level: null } });
    expect([[above, heading].filter(Boolean).join(' '), above !== null, heading.includes('"')]).toEqual([opening ?? line, ['thought', 'area'].includes(kind), false]);
  });

  it('a long typed thought is cut at a whole word, with "\u2026" inside the quotes and no full stop after it; the rest of the sentence is whole', () => {
    const long = `${'abcde '.repeat(23)}abcdefghij klmno and more words after that`;
    expect(long.length).toBeGreaterThan(OPENING_WORDS_MOST);
    showBoard(layout, rowOf({ ...KINDS['a typed thought'].sent, direction: long }));
    expect(one('[data-hub-plan-idea]').textContent).toBe(`You said "${'abcde '.repeat(23).trimEnd()}\u2026" If you are right, Northline Grid does more business.`);
    showBoard(layout, rowOf({ ...KINDS['a typed area'].sent, direction: long }));
    expect(one('[data-hub-plan-idea]').textContent).toBe(`You asked about "${'abcde '.repeat(23).trimEnd()}\u2026" If demand goes up, Northline Grid does more business.`);
  });

  // The plan thread's rulings on Part A's questions 5 and 7: a pair of quote marks typed around all of the words is not said twice, two
  // pairs inside them stay, and a face typed after the end mark gets no full stop.
  it.each([
    ['a thought typed inside its own quote marks', '"The grid is full"', 'You said "The grid is full." If you are right, Northline Grid does more business.'],
    ['two pairs inside the words', '"Cheap" is the new "premium"', 'You said ""Cheap" is the new "premium"." If you are right, Northline Grid does more business.'],
    ['a face typed after the end mark', 'To the moon! :)', 'You said "To the moon! :)" If you are right, Northline Grid does more business.'],
  ])('%s', (_name, typed, sentence) => {
    showBoard(layout, rowOf({ ...KINDS['a typed thought'].sent, direction: typed }));
    expect(one('[data-hub-plan-idea]').textContent).toBe(sentence);
  });

  it('an offered direction whose id has no sentence here reads as an area, in the direction\'s own words', () => {
    showBoard(layout, rowOf({ direction: 'A direction added later', cameFrom: { kind: 'offered', offerId: 'a-direction-added-later' }, sells: SELLS }));
    const idea = one('[data-hub-plan-idea]');
    expect([idea.textContent, idea.dataset.hubPlanOpening]).toEqual(['You asked about "A direction added later." If demand goes up, Northline Grid does more business.', 'area']);
  });

  it('every row has its own: three kinds of plan side by side, and the rest of each row as it was', () => {
    const rows = ['an offered direction', 'a typed thought', 'a ticker alone'].map((name, i) => rowOf({ ...KINDS[name].sent, sessionId: `s-${i + 1}` }));
    showBoard(layout, ...rows);
    expect(all('[data-hub-plan-idea]').map((el) => el.textContent).sort()).toEqual([KINDS['an offered direction'].opening, KINDS['a typed thought'].opening, QUESTION].sort());
    for (const el of all('[data-hub-plan-row]')) {
      expect(el.textContent).toContain(PLANS.board.wrongIf(NORTHLINE.test.line));
      expect(el.querySelectorAll('[data-hub-plan-ring]')).toHaveLength(1);
    }
  });

  it('the player\'s words are only ever text in it', () => {
    const typed = '<img src=x onerror=alert(1)> & "more"';
    showBoard(layout, rowOf({ ...KINDS['a typed thought'].sent, direction: typed }));
    expect(one('[data-hub-plan-idea]').textContent).toBe(`You said "${typed}." If you are right, Northline Grid does more business.`);
    expect(all('[data-hub-plan-idea] *')).toEqual([]);
  });
});

describe.each(['phone', 'desktop'])('the top of a plan\'s own page, %s', (layout) => {
  it.each(Object.entries(KINDS))('%s', (_name, { sent, kind, opening, under, line, quoted }) => {
    showPage(layout, rowOf(sent));
    const lines = [...header().querySelectorAll('p')].map((p) => p.textContent);
    if (opening) {
      const top = one('[data-hub-plan-opening]');
      expect([top.textContent, top.dataset.hubPlanOpening]).toEqual([opening, kind]);
      // what the company sells, under it, only when the server sent that line; never the row's `idea` in its place
      expect(one('[data-hub-plan-sells]')?.textContent ?? null).toBe(under);
      expect(lines.filter((words) => [opening, SELLS, QUESTION].includes(words))).toEqual(under ? [opening, under] : [opening]);
      // the quoted line is left out: the player typed nothing (an offer), or their words are in the sentence
      expect(lines.filter((words) => words.startsWith('"'))).toEqual([]);
    } else {
      expect(one('[data-hub-plan-opening]')).toBeNull();
      expect(one('[data-hub-plan-sells]')).toBeNull();
      expect(lines.filter((words) => [SELLS, QUESTION].includes(words))).toEqual([line]);
      expect(lines.filter((words) => words.startsWith('"'))).toEqual(quoted ? [quoted] : []);
      expect(header().textContent).not.toMatch(/You said|You asked about|does more business|sells more\./);
    }
  });

  it('the under-line is smaller and quieter than the sentence over it, and both wrap', () => {
    showPage(layout, rowOf(KINDS['a typed thought'].sent));
    const [top, sells] = [one('[data-hub-plan-opening]'), one('[data-hub-plan-sells]')];
    expect(parseFloat(sells.style.fontSize)).toBeLessThan(parseFloat(top.style.fontSize));
    expect(sells.style.color).not.toBe(top.style.color);
    expect([top.style.overflowWrap, sells.style.overflowWrap]).toEqual(['anywhere', 'anywhere']);
    expect(top.compareDocumentPosition(sells) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('a long typed thought is said whole on the page: nothing is cut', () => {
    const long = `${'abcde '.repeat(60)}the end`;
    showPage(layout, rowOf({ ...KINDS['a typed thought'].sent, direction: long }));
    expect(one('[data-hub-plan-opening]').textContent).toBe(`You said "${long}." If you are right, Northline Grid does more business.`);
  });

  it.each([
    ['a thought typed inside its own quote marks', '"The grid is full"', 'You said "The grid is full." If you are right, Northline Grid does more business.'],
    ['two pairs inside the words', '"Cheap" is the new "premium"', 'You said ""Cheap" is the new "premium"." If you are right, Northline Grid does more business.'],
    ['a face typed after the end mark', 'To the moon! :)', 'You said "To the moon! :)" If you are right, Northline Grid does more business.'],
  ])('%s', (_name, typed, sentence) => {
    showPage(layout, rowOf({ ...KINDS['a typed thought'].sent, direction: typed }));
    expect(one('[data-hub-plan-opening]').textContent).toBe(sentence);
  });

  it('where the direction started stays, under the sentence and what the company sells', () => {
    const startedFrom = { place: 'x', thought: 'A post said the grid is full' };
    showPage(layout, rowOf({ ...KINDS['a typed thought'].sent, startedFrom }));
    const from = one('[data-hub-plan-started-from]');
    expect(from.textContent).toBe(PLANS.page.startedFrom.x(startedFrom.thought));
    expect(one('[data-hub-plan-sells]').compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // Review PY-8: a followed plan's page is held to every line the page to choose from is, the row's `idea` under the sentence included.
  it.each(Object.entries(KINDS))('a followed plan, %s: the same', (_name, { sent, kind, opening, under, line, quoted }) => {
    showPage(layout, rowOf({ ...sent, ...FOLLOWED }));
    const lines = [...header().querySelectorAll('p')].map((p) => p.textContent);
    if (opening) {
      const top = one('[data-hub-plan-opening]');
      expect([top.textContent, top.dataset.hubPlanOpening]).toEqual([opening, kind]);
      expect(one('[data-hub-plan-sells]')?.textContent ?? null).toBe(under);
      expect(lines.filter((words) => [opening, SELLS, QUESTION].includes(words))).toEqual(under ? [opening, under] : [opening]);
      expect(lines.filter((words) => words.startsWith('"'))).toEqual([]);
    } else {
      expect([one('[data-hub-plan-opening]'), one('[data-hub-plan-sells]')]).toEqual([null, null]);
      expect(lines.filter((words) => [SELLS, QUESTION].includes(words))).toEqual([line]);
      expect(lines.filter((words) => words.startsWith('"'))).toEqual(quoted ? [quoted] : []);
      expect(header().textContent).not.toMatch(/You said|You asked about|does more business|sells more\./);
    }
  });

  it('the player\'s words are only ever text in it', () => {
    const typed = '<img src=x onerror=alert(1)> & "more"';
    showPage(layout, rowOf({ ...KINDS['a typed area'].sent, direction: typed }));
    expect(one('[data-hub-plan-opening]').textContent).toBe(`You asked about "${typed}." If demand goes up, Northline Grid does more business.`);
    expect(all('[data-hub-plan-opening] *')).toEqual([]);
  });

  // The chart's own top is `data-hub-plan-top` (sections/PlanPlayer.jsx), and its tests find it by that name: the sentence never wears it.
  it('the sentence\'s mark is its own, never the name of the chart\'s top', () => {
    showPage(layout, rowOf(KINDS['a typed thought'].sent));
    expect(all('[data-hub-plan-top]')).toEqual([]);
    expect(all('[data-hub-plan-opening]')).toHaveLength(1);
  });
});
