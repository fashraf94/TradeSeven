// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPage.chart.jsdom.test.jsx
//
// The plan page, sessions 1 and 2 (the goes of 23 Dec 2026) — A TEST FOR EVERY ROW OF THE ACCEPTED STATE TABLE, on the phone and wide. The page is
// drawn with the answers the server's own functions made (__fixtures__/planPageAnswers.json) and the play is stepped by hand, so no time
// passes. Then what holds for all of them: every number a player reads is the answer's own words, no step is lit before its own candle, a
// step holds only when it says so, and the labels never leave.
// The tabs under it are PlanPage.tabs.jsdom.test.jsx's. That the app asks for the picture in one place, and what it does with each answer, is CommandCenterHub.planChart.jsdom.test.jsx's.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));

import { pictures as ANSWERS, refusals as REFUSALS } from './__fixtures__/planPageAnswers.json';
import { click, mount } from './__fixtures__/hubTestKit';
import { formatHubMarketDate as day } from './hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { chartOf, lineOf } from './hub/planChartModel';
import { momentOf, playOf } from './hub/planPlayModel';
import { HubLayoutContext } from './HubParts';
import { CHART_DAYS } from './sections/PlanChart';
import PlanPage from './sections/PlanPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const WORDS = PLANS.chart;
const LAYOUTS = ['phone', 'desktop'];

const ROW = {
  id: 'plan-1', name: 'Northline Grid', symbol: 'NRTL', idea: 'Its orders are growing.', direction: 'Power for data centers', span: { words: 'About three months' },
  risk: { word: 'Average', usualMove: 'Usually moves 1.8% in a day' }, answerBy: 'Next report Thu Feb 18', health: { words: 'Not checked yet' }, archetype: null, ended: null,
  evidence: { level: 'well', words: 'Well supported', counts: '6 sources, 4 from the last 30 days, 1 peer' },
};
const SAVED = { question: 'Will its orders last?', isTrue: null, sells: [], fact: null, wrongIf: 'Orders fall below last quarter in its next report.', peers: [], nextCheck: null };
const PAGE = { kind: 'followed', status: 'ready', opened: 1, busy: null, error: null, said: null, facts: { following: true, story: [], sources: [], saved: SAVED } };

let view;
let clock;
let errors;
beforeEach(() => {
  f.reduced = false;
  const due = new Map();
  let id = 0;
  clock = {
    now: 0, asked: 0, due,
    next: (run) => { id += 1; clock.asked += 1; due.set(id, run); return id; },
    cancel: (which) => due.delete(which),
    frame: (ms) => { clock.now += ms; const run = [...due.values()]; due.clear(); run.forEach((g) => g(clock.now)); },
  };
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('the page asked for something'); });
});
afterEach(() => {
  view?.unmount();
  view = null;
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  expect(globalThis.fetch).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

const element = (chart, layout, { row = {}, page = {}, onRetryChart = () => {} } = {}) => (
  <HubLayoutContext.Provider value={layout}>
    <PlanPage page={{ ...PAGE, ...page }} row={{ ...ROW, ...row }} chart={chart} onRetryChart={onRetryChart} clock={clock} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
  </HubLayoutContext.Provider>
);
const show = (chart, layout = 'desktop', more) => { view?.unmount(); view = mount(element(chart, layout, more)); return view; };
const ready = (name) => ({ status: 'ready', picture: ANSWERS[name] });
const draw = (name, layout, more) => show(ready(name), layout, more);
const q = (sel) => view.host.querySelector(sel);
const all = (sel) => [...view.host.querySelectorAll(sel)];
const text = (sel) => q(sel)?.textContent ?? null;
const press = (target) => click(typeof target === 'string' ? q(target) : target);
/** Let `ms` of the play pass, in frames under the clock's own cap (80 ms). */
const pass = (ms) => act(() => { for (let left = ms; left > 0; left -= 75) clock.frame(Math.min(75, left)); });
/** Open the play and let it run to the moment step `at` (from 0) has just lit. */
const playTo = (name, at) => { press('[data-hub-plan-play]'); act(() => clock.frame(0)); pass(momentOf(playOf(ANSWERS[name]), at) + 1); };
const playOut = (name) => { press('[data-hub-plan-play]'); act(() => clock.frame(0)); pass(playOf(ANSWERS[name]).end + 40); };

const stage = () => q('[data-hub-plan-stage]').dataset.hubPlanStage;
const chartIs = () => q('[data-hub-plan-price-chart]')?.dataset.hubPlanPriceChart ?? null;
const shown = () => all('[data-hub-plan-candle]').length;
const levels = () => all('[data-hub-plan-level]').map((el) => el.dataset.hubPlanLevel);
const tiles = () => all('[data-hub-plan-tile]').map((el) => [el.dataset.hubPlanTile, el.children[1].textContent]);
/** What stands under each tile's price, and beside the two of them. */
const beside = () => [...all('[data-hub-plan-tile-under]').map((el) => el.textContent), text('[data-hub-plan-ratio]')];
const besideOf = ({ tiles: said }) => [said.target, said.stop, said.ratio];
const tags = () => Object.fromEntries(all('[data-hub-plan-tag]').map((el) => [el.dataset.hubPlanTag, el.textContent]));
const mark = () => { const el = q('[data-hub-plan-mark]'); return el && [Number(el.dataset.hubPlanMark), Number(el.dataset.hubPlanMarkAt), el.dataset.hubPlanMarkTone]; };
const button = () => { const el = q('[data-hub-plan-play]'); return el && [...el.querySelectorAll('span span')].map((x) => x.textContent); };
const goes = () => all('[data-hub-plan-go]').map((el) => Number(el.dataset.hubPlanGo));
const steps = () => all('[data-hub-plan-step]').map((li) => ({ number: Number(li.dataset.hubPlanStep), holds: li.querySelector('[data-hub-plan-holds]')?.textContent ?? null, words: li.textContent }));
const lit = () => { const el = q('[data-hub-plan-step-lit]'); return el && Number(el.dataset.hubPlanStep); };
const labels = () => all('[data-hub-plan-labels] span').map((el) => el.textContent);
const notes = () => all('[data-hub-plan-note]').map((el) => el.textContent);
const line = () => text('[data-hub-plan-line]');
const HOLDS = { true: WORDS.holds, false: WORDS.doesNotHold, null: null };
const holdsOf = (name) => ANSWERS[name].steps.map((step) => HOLDS[step.holds]);
const REST = [WORDS.play, WORDS.playHint];
const SO_FAR = [WORDS.soFar, WORDS.soFarHint];

/** What the page is without a chart, whatever the reason. */
function finishedWithoutChart() {
  expect(q('[data-hub-plan-price-chart]')).toBeNull();
  expect(q('[data-hub-plan-bar]')).toBeNull();
  expect(text('[data-hub-plan-part="wrongIf"]')).toContain(SAVED.wrongIf);
  expect(text('[data-hub-plan-confidence]')).toBe(PLANS.board.confidence);
  expect(q('[data-hub-plan-action="stop"]').textContent).toBe('Stop following');
  expect(text('[data-hub-plans-nothing-bought]')).toBe('Nothing has been bought');
}

// Some rows draw a play frame by frame, more than once.
vi.setConfig({ testTimeout: 30_000 });

describe.each(LAYOUTS)('every row of the state table, %s', (layout) => {
  it('picture off, or not asked: the page without a chart, and not a word about one', () => {
    for (const none of [null, undefined, { status: 'ready', picture: null }]) {
      show(none, layout);
      expect(stage()).toBe('none');
      finishedWithoutChart();
      expect(all('[data-hub-plan-stage] > div')).toHaveLength(2);
      expect(view.host.textContent).not.toMatch(/chart|pattern|Look only/i);
    }
    // A plan whose facts are not here yet has the one card, and no empty place beside it.
    show(null, layout, { page: { status: 'loading', facts: null } });
    expect(all('[data-hub-plan-stage] > div')).toHaveLength(1);
  });

  it.each(['T1', 'D1', 'naturalPullback', 'naturalTurn'])('found, a stop and a target (%s): both levels, and the play to the end on the two of them', (name) => {
    const { levels: { stop, target }, latest } = ANSWERS[name];
    draw(name, layout);
    // How far each is from the close, and how the two compare, in the server's words.
    expect(beside()).toEqual(besideOf(ANSWERS[name]));
    // Beside the tiles while there is room for a line of it, and under them when there is not: never in a column a word wide.
    expect([q('[data-hub-plan-tiles]').style.flexWrap, q('[data-hub-plan-tiles]').contains(q('[data-hub-plan-ratio]')), q('[data-hub-plan-ratio]').style.flexBasis]).toEqual(layout === 'phone' ? ['', false, '150px'] : ['wrap', true, '150px']);
    expect(beside().every((words) => words.length > 15)).toBe(true);
    expect([stage(), chartIs(), button(), levels(), tiles()]).toEqual(['rest', 'rest', REST, ['target', 'stop'], [['target', target.text], ['stop', stop.text]]]);
    expect(tags()).toMatchObject({ target: `${WORDS.target}${target.text}`, stop: `${WORDS.stop}${stop.text}`, close: `${WORDS.lastClose}${latest.close.text}`, sma50: `${WORDS.average(50)}${latest.sma50.text}` });
    playTo(name, ANSWERS[name].steps.length - 2);
    // Not before the step that sets them.
    expect([levels(), tiles(), tags().stop]).toEqual([[], [], undefined]);
    pass(3_001);
    expect([lit(), levels(), tiles()]).toEqual([ANSWERS[name].steps.length, ['target', 'stop'], []]);
    pass(3_001);
    expect([button(), levels(), tiles(), clock.due.size]).toEqual([[WORDS.again, WORDS.againHint], ['target', 'stop'], [['target', target.text], ['stop', stop.text]], 0]);
    expect(beside()).toEqual(besideOf(ANSWERS[name]));
  });

  it.each(['T1', 'D1', 'T2', 'D2', 'T4', 'T9', 'naturalPullback', 'naturalBreakout', 'naturalTurn'])('the place over the chart (%s): all that stood there, or will, is in it from the first moment to the last, and one is seen, so the chart never moves', (name) => {
    const { steps: all6, through, levels: { stop, target } } = ANSWERS[name];
    const both = stop.value !== null && target.value !== null;
    // A stop alone is a tile too. The play does not end on it, and it still keeps its place: the chart must not go up as the play opens.
    const some = stop.value !== null || target.value !== null;
    draw(name, layout);
    const over = () => [...q('[data-hub-plan-top]').children];
    const atRest = q('[data-hub-plan-top]').textContent;
    expect(atRest === '').toBe(!some);
    // At rest there are the tiles and nothing that waits.
    expect(all('[data-hub-plan-unseen]')).toHaveLength(0);
    const headings = all6.slice(0, through).map((step) => step.heading);
    const wait = () => {
      const all7 = over();
      expect(all7.map((el) => [el.style.gridArea.replace(/ \/ auto/g, ''), el.style.minWidth])).toEqual(all7.map(() => ['1 / 1', '0px']));
      expect(all7.map((el) => el.textContent).filter((words, at) => at < through && !words.includes(headings[at]))).toEqual([]);
      expect(all7.slice(through).map((el) => el.textContent)).toEqual(some ? [atRest] : []);
      // One that is not seen is not read out either, and carries no mark of the one that is.
      for (const el of all7) expect([el.style.visibility === 'hidden', el.getAttribute('aria-hidden') === 'true', el.querySelector('[data-hub-plan-lit], [data-hub-plan-tile], [data-hub-plan-tiles], [data-hub-plan-ratio], [data-hub-plan-tile-under]') === null]).toEqual(Array(3).fill(el.dataset.hubPlanUnseen === ''));
      return all7.findIndex((el) => el.style.visibility !== 'hidden');
    };
    press('[data-hub-plan-play]');
    act(() => clock.frame(0));
    // Before the first step lights nothing is seen, and the room is there.
    expect(wait()).toBe(-1);
    const seen = [];
    for (let at = 0; at < through; at += 1) { pass(momentOf(playOf(ANSWERS[name]), at) - (at ? momentOf(playOf(ANSWERS[name]), at - 1) : -1)); seen.push(wait()); }
    expect(seen).toEqual(headings.map((_, at) => at));
    pass(6_000);
    expect(wait()).toBe(both ? through : through - 1);
    expect(tiles()).toHaveLength(both ? 2 : 0);
  });

  it('the last close has its price from the moment the last day is on, and not before', () => {
    draw('naturalPullback', layout);
    press('[data-hub-plan-play]');
    act(() => clock.frame(0));
    const seen = [];
    for (let i = 0; i < 400 && shown() < 60; i += 1) { seen.push([shown() < 60, 'close' in tags()]); act(() => clock.frame(75)); }
    expect(seen.length).toBeGreaterThan(5);
    expect(seen.filter(([, said]) => said)).toEqual([]);
    expect([shown(), tags()]).toEqual([60, { close: `${WORDS.lastClose}${ANSWERS.naturalPullback.latest.close.text}` }]);
  });

  it.each(['T1', 'naturalPullback'])('the tags beside the chart do not move as the stop and the target come in (%s)', (name) => {
    draw(name, layout);
    const places = () => Object.fromEntries(all('[data-hub-plan-tag]').map((el) => [el.dataset.hubPlanTag, el.style.top]));
    playTo(name, ANSWERS[name].steps.length - 2);
    const before = places();
    expect(Object.keys(before)).toEqual(['close']);
    pass(6_002);
    const after = places();
    expect(Object.keys(after).sort()).toEqual(['close', 'stop', 'target']);
    expect(after.close).toBe(before.close);
    expect(new Set(Object.values(after)).size).toBe(3);
  });

  it.each(['T2', 'D2'])('found, a stop but no target (%s): the stop\'s line alone, and no box', (name) => {
    draw(name, layout);
    expect([levels(), tiles().map(([key]) => key), 'target' in tags()]).toEqual([['stop'], ['stop'], false]);
    expect(q('[data-hub-plan-level]').style.background).toBe('');
    // Its own percent, and nothing to compare it with.
    expect([beside(), ANSWERS[name].tiles.stop.endsWith('% below the close')]).toEqual([[ANSWERS[name].tiles.stop, null], true]);
    playOut(name);
    // The play ends on both or on its last step: never on a stop alone.
    expect([levels(), tiles(), text('[data-hub-plan-lit]') !== null, q('[data-hub-plan-peak]')]).toEqual([['stop'], [], true, null]);
  });

  it.each(['T9', 'D8'])('found, no levels (%s): it plays to the last step, which does not hold and says so', (name) => {
    const last = ANSWERS[name].steps.at(-1);
    draw(name, layout);
    expect([levels(), tiles(), button()]).toEqual([[], [], REST]);
    playOut(name);
    expect([lit(), steps().at(-1).holds, levels(), tiles()]).toEqual([last.number, WORDS.doesNotHold, [], []]);
    expect(steps().at(-1).words).toContain(last.line);
    // It is about no one day, so no ring is drawn for it.
    expect([last.day, mark()]).toEqual([null, null]);
  });

  it.each(['T3', 'naturalBreakout'])('found breakout, no rule for a stop and a target (%s): the last step is "not set", never drawn as failed', (name) => {
    draw(name, layout);
    expect([levels(), tiles()]).toEqual([[], []]);
    playOut(name);
    expect([lit(), steps().at(-1).holds, mark()]).toEqual([6, null, null]);
    expect(steps().at(-1).words).toContain('This pattern has no stop and target rule yet.');
    expect(text('[data-hub-plan-panel]')).not.toContain(WORDS.doesNotHold);
  });

  it('a breakout on the same day: the server\'s words under the steps, at rest and in the play', () => {
    draw('T2b', layout);
    expect(text('[data-hub-plan-same-day]')).toBe(ANSWERS.T2b.sameDayBreakout);
    // Once, and with the steps, which at rest are there for a screen reader only.
    expect([all('[data-hub-plan-same-day]').length, q('[data-hub-plan-same-day]').parentElement === q('[data-hub-plan-steps]').parentElement, q('[data-hub-plan-same-day]').parentElement.style.position]).toEqual([1, true, 'absolute']);
    press('[data-hub-plan-play]');
    expect(text('[data-hub-plan-panel] [data-hub-plan-same-day]')).toBe('It also broke out on the same day.');
    draw('T1', layout);
    expect(q('[data-hub-plan-same-day]')).toBeNull();
  });

  it.each([['T4', 3], ['T5', 4], ['T6', 5], ['T6p', 5], ['D4', 3]])('waiting (%s): it plays to step %i, and each later step says its own line', (name, to) => {
    const { steps: own } = ANSWERS[name];
    draw(name, layout);
    expect([button(), goes(), all('[data-hub-plan-not-reached]').length, levels()]).toEqual([SO_FAR, own.slice(0, to).map((s) => s.number), own.length - to, []]);
    playOut(name);
    expect([lit(), steps()[to - 1].holds, mark()?.[2]]).toEqual([to, WORDS.doesNotHold, 'neg']);
    for (const step of steps().slice(to)) { expect(step.holds).toBeNull(); expect(step.words).toContain(own[step.number - 1].line); }
    // Nothing after the step it waits for has lit.
    expect(all('[data-hub-plan-step]').slice(to).every((li) => li.dataset.hubPlanStepLit === undefined)).toBe(true);
  });

  it('waiting, and step 1 already does not hold though it plays to 3: each step is drawn by its own `holds`', () => {
    draw('D4a', layout);
    expect([goes(), button()]).toEqual([[1, 2, 3], SO_FAR]);
    playTo('D4a', 0);
    // The day before the last, in red: 59 candles are on.
    expect([mark(), shown(), steps().map((s) => s.holds)]).toEqual([[1, 58, 'neg'], 59, [WORDS.doesNotHold, null, null, null, null]]);
    pass(6_100);
    expect([lit(), mark(), shown()]).toEqual([3, null, 60]);
  });

  it.each(['T7', 'T8', 'D5', 'D6', 'D7', 'splitInside', 'D1fundSplit'])('nothing plays (%s): the chart and the server\'s own line, and no bar', (name) => {
    draw(name, layout);
    expect([chartIs(), line(), q('[data-hub-plan-bar]'), q('[data-hub-plan-steps]'), levels()]).toEqual(['rest', ANSWERS[name].line, null, null, []]);
    expect(line().length).toBeGreaterThan(20);
    expect(labels()).toEqual(ANSWERS[name].labels);
  });

  it('nothing yet, and it plays (its sector is covered): to step 4, which does not hold; no line of its own', () => {
    expect([ANSWERS.covered.state, ANSWERS.covered.line]).toEqual(['nothing_yet', null]);
    draw('covered', layout);
    expect([goes(), button(), line()]).toEqual([[1, 2, 3, 4], SO_FAR, null]);
    playOut('covered');
    expect([lit(), steps().map((s) => s.holds)]).toEqual([4, holdsOf('covered')]);
    expect(holdsOf('covered')).toEqual([WORDS.holds, WORDS.holds, WORDS.holds, WORDS.doesNotHold, null]);
  });

  it('not judged, and it plays (another plan\'s sector could not be read): to step 4, which says what it waits for and has no word; the server\'s line shows too', () => {
    const { heading, line: waits } = ANSWERS.coverNotKnown.steps[3];
    expect(waits).toBe('Not known for Mon Dec 21. The sector of another plan you follow could not be read.');
    draw('coverNotKnown', layout);
    expect([goes(), button(), line()]).toEqual([[1, 2, 3, 4], SO_FAR, ANSWERS.coverNotKnown.line]);
    playOut('coverNotKnown');
    expect([lit(), steps()[3]]).toEqual([4, { number: 4, holds: null, words: `4${heading}${waits}` }]);
    expect(text('[data-hub-plan-said]')).toBe(`${WORDS.step(4, heading)} ${waits}`);
  });

  it('the levels\' rule is not known: to step 6, which says what it waits for, with no word and no level', () => {
    const { heading, line: waits } = ANSWERS.levelsRuleNotKnown.steps[5];
    expect(waits).toBe('Not set. The stop and target cannot be shown for Mon Dec 21.');
    draw('levelsRuleNotKnown', layout);
    expect([goes().length, levels(), tiles()]).toEqual([6, [], []]);
    playOut('levelsRuleNotKnown');
    expect([lit(), steps()[5], levels()]).toEqual([6, { number: 6, holds: null, words: `6${heading}${waits}` }, []]);
  });

  it('not computed yet: the server\'s line, and no chart', () => {
    draw('notComputedYet', layout);
    expect([stage(), line(), labels()]).toEqual(['words', 'No read yet for this stock.', ANSWERS.notComputedYet.labels]);
    finishedWithoutChart();
  });

  it.each(Object.keys(ANSWERS).filter((name) => name.startsWith('none_')))('no picture (%s): one sentence, and no chart', (name) => {
    draw(name, layout);
    expect([stage(), line(), labels()]).toEqual(['words', WORDS.none[ANSWERS[name].reason], []]);
    expect(line()).toMatch(/^[A-Z].{30,}\.$/);
    // Never the server's own word for it.
    expect(view.host.textContent).not.toContain(ANSWERS[name].reason);
    finishedWithoutChart();
  });

  it('no picture, for a reason the screen has no words for: nothing at all, as when it is off', () => {
    for (const reason of ['a_new_reason', 'toString', null]) {
      show({ status: 'ready', picture: { state: 'not_available', reason, night: null, labels: ['Look only'] } }, layout);
      expect(stage()).toBe('none');
      finishedWithoutChart();
    }
  });

  it.each([['T1split', 'Wed Aug 12'], ['D1split', 'Wed Aug 12']])('prices restated for a split (%s): a note under the chart, on no candle', (name, when) => {
    draw(name, layout);
    const { splits, days } = ANSWERS[name].candles;
    // It can be older than the chart, as here.
    expect(splits[0].date < days[0].date).toBe(true);
    expect(notes()).toEqual([`Prices before ${when} are restated for a stock split.`]);
    expect(q('[data-hub-plan-price-chart]').contains(q('[data-hub-plan-note]'))).toBe(false);
    draw('T1', layout);
    expect(notes()).toEqual([]);
  });

  it('what would prove it wrong is a price: its line, its own words and its own number; on the side it is on', () => {
    draw('wrongIfPrice', layout);
    expect([q('[data-hub-plan-wrong]').textContent, tags().wrong]).toEqual([WORDS.below, ANSWERS.wrongIfPrice.plan.wrongIf.text]);
    draw('wrongIfRises', layout);
    expect([q('[data-hub-plan-wrong]').textContent, q('[data-hub-plan-wrong]').dataset.hubPlanWrong, tags().wrong]).toEqual([WORDS.above, 'rises', '$112.40']);
    playTo('wrongIfRises', 0);
    expect([q('[data-hub-plan-wrong]'), tags().wrong]).toEqual([null, undefined]);
  });

  it('it is a date: a mark that carries the date alone, and beside the chart the row\'s own words for it', () => {
    draw('wrongIfDate', layout, { row: { answerBy: 'Answer by Fri Jan 15' } });
    expect([text('[data-hub-plan-due]'), notes(), q('[data-hub-plan-wrong]')]).toEqual(['Fri Jan 15', ['Answer by Fri Jan 15'], null]);
    // Without the row's words, the mark alone.
    draw('wrongIfDate', layout, { row: { answerBy: null } });
    expect([text('[data-hub-plan-due]'), notes()]).toEqual(['Fri Jan 15', []]);
  });

  it('that date has come, and the plan is still followed: no mark ahead of today, no line beside it; the sentence stays', () => {
    const { plan, night } = ANSWERS.wrongIfDate;
    for (const date of ['2026-12-18', night]) {
      show({ status: 'ready', picture: { ...ANSWERS.wrongIfDate, plan: { ...plan, wrongIfDate: { date, why: null } } } }, layout);
      expect([q('[data-hub-plan-due]'), notes()]).toEqual([null, []]);
      expect(text('[data-hub-plan-part="wrongIf"]')).toContain(SAVED.wrongIf);
    }
  });

  it.each(['T1', 'wrongIfWithheld'])('it is neither, or its price is held back since a split (%s): the sentence alone', (name) => {
    draw(name, layout);
    expect([q('[data-hub-plan-wrong]'), q('[data-hub-plan-due]'), tags().wrong]).toEqual([null, null, undefined]);
    expect(text('[data-hub-plan-part="wrongIf"]')).toBe(`${WORDS.risk}${SAVED.wrongIf}${WORDS.riskMeans}`);
  });

  it('the stock beside its sector fund: two lines and two names under the sector step in the play; without the fund\'s prices, the step\'s words alone', () => {
    draw('naturalTurn', layout, { row: { symbol: 'HLDN' } });
    expect(q('[data-hub-plan-beside]')).toBeNull();
    playTo('naturalTurn', 0);
    expect(q('[data-hub-plan-beside]')).toBeNull();
    pass(3_100);
    const beside = q('[data-hub-plan-beside]');
    expect([beside.closest('[data-hub-plan-step]').dataset.hubPlanStep, beside.textContent, beside.getAttribute('aria-hidden')]).toEqual(['2', 'HLDNXLK', 'true']);
    // Nor under a step that was not judged: it says it comes after the step before it.
    expect([ANSWERS.D4a.steps[1].holds, ANSWERS.D4a.fund.closes.length > 0]).toEqual([null, true]);
    for (const name of ['fundGap', 'fundSplit', 'T1', 'D4a']) {
      draw(name, layout);
      playOut(name);
      expect(q('[data-hub-plan-beside]'), name).toBeNull();
    }
    const gone = { ...ANSWERS.D1, fund: ANSWERS.fundGap.fund };
    show({ status: 'ready', picture: gone }, layout);
    playTo('D1', 1);
    expect([q('[data-hub-plan-beside]'), steps()[1].words.includes(ANSWERS.D1.steps[1].line)]).toEqual([null, true]);
  });

  it.each(['caseWaiting', 'caseFilled'])('a case (%s): the day its setup was first found', (name) => {
    draw(name, layout);
    expect(notes()).toEqual(['Setup first found on Mon Dec 14.']);
  });

  it.each(Object.keys(REFUSALS).filter((code) => code !== 'off'))('the read is refused (%s): the approved line, and no chart, no label, no code', (code) => {
    show({ status: 'refused', code: REFUSALS[code].code }, layout);
    expect([stage(), line(), labels(), q('[data-hub-plan-card] button')]).toEqual(['words', 'The chart could not be made from the latest prices.', [], null]);
    expect(view.host.textContent).not.toContain(code);
    finishedWithoutChart();
  });

  it('refused as off, or with a code the screen has no words for: nothing at all', () => {
    expect(Object.keys(REFUSALS)).toEqual(['off', 'not_found', 'plan_not_followed', 'plan_unreadable', 'form_not_finished', 'form_unreadable', 'form_already_followed']);
    for (const code of ['off', 'a_new_code', 'constructor', null, undefined]) {
      show({ status: 'refused', code }, layout);
      expect(stage()).toBe('none');
      finishedWithoutChart();
      expect(view.host.textContent).not.toMatch(/chart|pattern|Look only/i);
    }
  });

  it('on its way: one line. Failed: one line and "Try again", which asks once and keeps the reader on the page', () => {
    show({ status: 'loading' }, layout);
    expect([stage(), text('[data-hub-plan-card] [role="status"]')]).toEqual(['loading', 'Loading the chart.']);
    finishedWithoutChart();
    const onRetryChart = vi.fn();
    show({ status: 'error' }, layout, { onRetryChart });
    expect([stage(), text('[data-hub-plan-card] [role="status"]')]).toEqual(['error', 'The chart could not be loaded.Try again']);
    finishedWithoutChart();
    const again = q('[data-hub-plan-card] button');
    again.focus();
    press(again);
    expect([onRetryChart.mock.calls.length, document.activeElement === q('[data-hub-plan-page]')]).toEqual([1, true]);
    // The old picture is no part of a failure: nothing of a chart is left on the page.
    view.rerender(element({ status: 'loading' }, layout));
    expect(stage()).toBe('loading');
  });

  it('a plan to choose has Follow, a followed one Stop, one that has ended neither; the chart is the same', () => {
    const actions = () => all('[data-hub-plan-action]').map((el) => el.dataset.hubPlanAction);
    draw('T1', layout, { page: { kind: 'choose' } });
    expect([actions(), chartIs()]).toEqual([['follow'], 'rest']);
    draw('T1', layout);
    expect(actions()).toEqual(['stop']);
    show(null, layout, { page: { facts: { ...PAGE.facts, following: false } }, row: { ended: 'Ended Mon Dec 21' } });
    expect([actions(), stage(), text('[data-hub-plan-ended]')]).toEqual([[], 'none', 'Ended Mon Dec 21']);
  });

  it('reduced motion: nothing travels. Play opens on the last moment, a step\'s button goes to it, and no frame is ever asked for', () => {
    f.reduced = true;
    draw('naturalTurn', layout);
    press('[data-hub-plan-play]');
    expect([shown(), lit(), levels(), button()[0], clock.asked]).toEqual([60, 5, ['target', 'stop'], WORDS.again, 0]);
    press('[data-hub-plan-go="1"]');
    expect([shown(), lit(), clock.asked, q('[data-hub-plan-running]')]).toEqual([59, 1, 0, null]);
    // The button is never one that does nothing: each press goes on by a step.
    for (const next of [2, 3, 4, 5]) { expect(button()[0]).toBe(WORDS.resume); press('[data-hub-plan-play]'); expect(lit()).toBe(next); }
    press('[data-hub-plan-play]');
    expect(button()[0]).toBe(WORDS.again);
    press('[data-hub-plan-play]');
    expect([lit(), clock.asked]).toEqual([1, 0]);
  });
});

// ── What holds for all of them ──────────────────────────────────────────────

const DRAWN = Object.keys(ANSWERS).filter((name) => ANSWERS[name].candles);
const PLAYS = DRAWN.filter((name) => ANSWERS[name].pattern);

/** Every string of the page that holds a number: what is written, and what a screen reader is given. */
function numbersOnThePage() {
  const out = [];
  const walk = document.createTreeWalker(q('[data-hub-plan-stage]'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) out.push(walk.currentNode.data);
  for (const el of all('[data-hub-plan-stage] *')) for (const name of ['aria-label', 'title', 'alt']) if (el.hasAttribute(name)) out.push(el.getAttribute(name));
  return [...new Set(out.map((s) => s.trim()).filter((s) => /\d/.test(s)))];
}
/** What a number on the page may be: the answer's own `text`s and sentences, a step's own number, one of the answer's days, and the approved lines around them. */
function allowedOf(picture, row = ROW) {
  const texts = [];
  const read = (value, key) => {
    if (typeof value === 'string' && ['text', 'line', 'heading', 'sameDayBreakout'].includes(key)) texts.push(value);
    if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => read(v, Array.isArray(value) ? key : k));
  };
  read(picture);
  // Under the two tiles, and beside them.
  texts.push(...Object.values(picture.tiles));
  const { days } = picture.candles;
  const said = (picture.steps ?? []).flatMap((s) => [String(s.number), WORDS.step(s.number, s.heading)]);
  return new Set([
    ...texts, ...said, ...days.map((d) => day(d.date)), WORDS.from(day(picture.night)), WORDS.label(row.name, 60, day(days.at(-1).date)), WORDS.average(20), WORDS.average(50), WORDS.high(20),
    ...picture.candles.splits.map((s) => WORDS.restated(day(s.date))), picture.case && WORDS.found(day(picture.case.foundOn)), picture.plan.wrongIfDate.date && day(picture.plan.wrongIfDate.date),
    picture.plan.nextReport.date && WORDS.reports(picture.plan.nextReport.symbol, day(picture.plan.nextReport.date)), row.answerBy, row.evidence.counts, `${' · '}${row.evidence.counts}`.trim(),
  ].filter(Boolean));
}

describe('(c) every number a player reads is the answer\'s own words', () => {
  it.each(DRAWN)('%s: at rest, at each step and at the end, on both layouts', (name) => {
    const picture = ANSWERS[name];
    const allowed = allowedOf(picture);
    for (const layout of LAYOUTS) {
      draw(name, layout);
      const stray = () => numbersOnThePage().filter((s) => !allowed.has(s));
      expect(stray()).toEqual([]);
      if (!picture.pattern) continue;
      f.reduced = true;
      draw(name, layout);
      for (const at of goes()) { press(`[data-hub-plan-go="${at}"]`); expect(stray()).toEqual([]); }
      press('[data-hub-plan-play]');
      expect(stray()).toEqual([]);
      f.reduced = false;
    }
  });
  it('the check bites: a price the answer sends as a number alone is not one of them', () => {
    const allowed = allowedOf(ANSWERS.T1);
    const { close, high } = ANSWERS.T1.candles.days[20];
    for (const stray of [`$${close.toFixed(2)}`, String(close), `$${high.toFixed(2)}`, String(ANSWERS.T1.levels.stop.value), '+5.6%', '60']) expect(allowed.has(stray), stray).toBe(false);
  });
  it('the chart\'s one sentence says 60 days, and each example has 60', () => {
    expect(CHART_DAYS).toBe(60);
    for (const name of DRAWN) expect(ANSWERS[name].candles.days).toHaveLength(CHART_DAYS);
    draw('T1');
    expect(q('[data-hub-plan-price-chart]').getAttribute('aria-label')).toBe('Price chart of Northline Grid, 60 market days to Mon Dec 21.');
  });
});

describe('the play, on the page', () => {
  it.each(PLAYS)('%s: at every step the candle of its own day is on the chart, its ring is on that day, and it holds only when it says so', (name) => {
    const picture = ANSWERS[name];
    const { days } = picture.candles;
    const play = playOf(picture);
    draw(name);
    press('[data-hub-plan-play]');
    act(() => clock.frame(0));
    let at = 0;
    const until = (t) => { pass(t - at); at = t; };
    for (const [i, step] of picture.steps.slice(0, picture.through).entries()) {
      // A moment before it lights, and a moment after.
      until(momentOf(play, i) - 1);
      expect(lit()).toBe(i === 0 ? null : i);
      until(momentOf(play, i) + 1);
      const own = days.findIndex((d) => d.date === step.day);
      expect(lit()).toBe(step.number);
      expect(shown()).toBeGreaterThanOrEqual(own < 0 ? days.length : own + 1);
      expect(mark()).toEqual(own < 0 ? null : [step.number, own, step.holds === true ? 'gold' : step.holds === false ? 'neg' : 'ink2']);
      expect(text('[data-hub-plan-lit]')).toContain(step.heading);
      // Said once, as it lights: the live line holds this step and nothing else.
      expect(text('[data-hub-plan-said]')).toBe(`${WORDS.step(step.number, step.heading)}${step.line ? ` ${step.line}` : ''}`);
    }
    until(play.end + 40);
    expect([lit(), shown(), clock.due.size]).toEqual([picture.through, 60, 0]);
  });

  it('the dated line stands on the day the lit step is about, and on the last day that has come on when it is about none', () => {
    draw('naturalPullback');
    press('[data-hub-plan-play]');
    act(() => clock.frame(0));
    pass(20 * 45);
    expect(text('[data-hub-plan-head]')).toBe(day(ANSWERS.naturalPullback.candles.days[shown() - 1].date));
    press('[data-hub-plan-play]');
    expect([1, 3, 4].map((n) => { press(`[data-hub-plan-go="${n}"]`); return [shown(), text('[data-hub-plan-head]')]; })).toEqual([[60, 'Mon Dec 21'], [60, 'Fri Dec 18'], [60, 'Mon Dec 21']]);
    expect(ANSWERS.T9.steps[5].day).toBeNull();
    draw('T9');
    press('[data-hub-plan-go="6"]');
    expect([mark(), text('[data-hub-plan-head]')]).toEqual([null, 'Mon Dec 21']);
  });

  it('turn a step\'s `holds`, and the page turns with it; nothing else on it is read', () => {
    f.reduced = true;
    const with3 = (over) => ({ status: 'ready', picture: { ...ANSWERS.T1, steps: ANSWERS.T1.steps.map((s) => (s.number === 3 ? { ...s, ...over } : s)) } });
    for (const [holds, word, tone] of [[true, WORDS.holds, 'gold'], [false, WORDS.doesNotHold, 'neg'], [null, null, 'ink2']]) {
      show(with3({ holds }));
      press('[data-hub-plan-go="3"]');
      expect([steps()[2].holds, mark()[2]]).toEqual([word, tone]);
    }
    show(with3({ day: ANSWERS.T1.candles.days[30].date }));
    press('[data-hub-plan-go="3"]');
    expect(mark()[1]).toBe(30);
  });

  it('a pattern, a check and a count of steps the screen has never heard of: it plays, each step a ring on its own day and nothing more', () => {
    const { days } = ANSWERS.T1.candles;
    const made = (number, at, holds) => ({ number, check: `made_up_${number}`, heading: `A new step ${number}`, holds, why: null, day: days[at].date, numbers: null, line: `Its own words, ${number}.` });
    const own = [made(1, 11, true), made(2, 31, true), made(3, 31, false), made(4, 44, null), made(5, 44, true), made(6, 58, true), made(7, 59, true)];
    const plain = () => new Set(all('[data-hub-plan-price-chart] path').map((el) => el.getAttribute('stroke-width')));
    show({ status: 'ready', picture: { ...ANSWERS.T1, family: 'new1', pattern: 'a_new_pattern', through: 7, steps: own } });
    expect([goes(), button()]).toEqual([[1, 2, 3, 4, 5, 6, 7], REST]);
    f.reduced = true;
    show({ status: 'ready', picture: { ...ANSWERS.T1, family: 'new1', pattern: 'a_new_pattern', through: 7, steps: own } });
    for (const step of own.slice(0, 6)) {
      press(`[data-hub-plan-go="${step.number}"]`);
      expect(mark()).toEqual([step.number, days.findIndex((d) => d.date === step.day), step.holds === true ? 'gold' : step.holds === false ? 'neg' : 'ink2']);
      // No average brighter, no bracket, no way to the target.
      expect([plain().has('3.4'), plain().has('1.8'), plain().has('2'), q('[data-hub-plan-peak]'), q('[data-hub-plan-beside]')]).toEqual([false, false, false, null, null]);
    }
    press('[data-hub-plan-go="7"]');
    expect(levels()).toEqual([]);
    press('[data-hub-plan-play]');
    // The stop and the target the answer holds are there at its end.
    expect([lit(), levels()]).toEqual([7, ['target', 'stop']]);
  });

  it('the bar plays, pauses, goes on and plays again, and a step\'s button goes to that step; "Back to the plan" gives the cards back, and the focus to the bar', () => {
    draw('naturalTurn');
    expect([text('[data-hub-plan-part="wrongIf"]') !== null, q('[data-hub-plan-panel]')]).toEqual([true, null]);
    press('[data-hub-plan-play]');
    expect([button(), q('[data-hub-plan-running]') !== null, q('[data-hub-plan-panel]') !== null, q('[data-hub-plan-part="wrongIf"]')]).toEqual([[WORDS.pause, WORDS.pauseHint], true, true, null]);
    act(() => clock.frame(0));
    pass(1_000);
    const was = shown();
    press('[data-hub-plan-play]');
    expect([button()[0], shown(), clock.due.size, q('[data-hub-plan-running]')]).toEqual([WORDS.resume, was, 0, null]);
    press('[data-hub-plan-go="3"]');
    expect([lit(), clock.due.size, q('[data-hub-plan-go="3"]').getAttribute('aria-current')]).toEqual([3, 0, 'step']);
    press('[data-hub-plan-close]');
    expect([stage(), button(), document.activeElement === q('[data-hub-plan-play]'), text('[data-hub-plan-part="wrongIf"]') !== null, text('[data-hub-plan-said]')]).toEqual(['rest', REST, true, true, '']);
  });

  it('the page is left as it plays: the clock stops', () => {
    draw('T1');
    press('[data-hub-plan-play]');
    expect(clock.due.size).toBe(1);
    view.unmount();
    view = null;
    expect(clock.due.size).toBe(0);
  });
});

describe('what is drawn is what was sent: places and colours', () => {
  const INK = { gold: 'var(--ft-gold)', average20: 'var(--ft-teal-2)', stock: 'var(--ft-ink)', fund: 'var(--ft-ink-3)', no: 'var(--ft-neg)', yes: 'var(--ft-pos)' };
  const css = (el) => el.getAttribute('style');
  const drawn = (scope, color) => [...q(scope).querySelectorAll('path')].filter((el) => css(el) === `stroke: ${color};`).map((el) => el.getAttribute('d'));
  const numbers = () => all('[data-hub-plan-go]').map((el) => css(el.querySelector('span span')));
  const filled = () => numbers().map((style) => style.includes(`background: ${INK.gold}`));
  const model = (name, layout) => chartOf(ANSWERS[name], { phone: layout === 'phone', playing: true });
  const leftOf = (el) => Number(css(el).match(/left: ([\d.]+)%/)[1]);
  const topOf = (el) => Number(css(el).match(/(?:^|[^-])top: (-?[\d.]+)px/)[1]);

  it.each(LAYOUTS)('the averages go no further than the candles, each in the colour its name has (%s)', (layout) => {
    draw('naturalPullback', layout);
    const chart = model('naturalPullback', layout);
    press('[data-hub-plan-play]');
    act(() => clock.frame(0));
    for (const wait of [450, 450, 900]) {
      pass(wait);
      const count = shown();
      expect(count).toBeLessThan(60);
      expect([drawn('[data-hub-plan-price-chart]', INK.average20), drawn('[data-hub-plan-price-chart]', INK.gold)]).toEqual([[lineOf(chart.sma20, count)], [lineOf(chart.sma50, count)]]);
    }
    const { sma20, sma50 } = ANSWERS.naturalPullback.latest;
    expect(all('[data-hub-plan-averages] > span').map((el) => [el.textContent, css(el.firstChild).match(/background: ([^;]+)/)[1]])).toEqual([[`20-day average${sma20.text}`, INK.average20], [`50-day average${sma50.text}`, INK.gold]]);
    // The prices are the last day's: kept a place, and not shown before it is on.
    const prices = () => all('[data-hub-plan-average]').map((el) => el.style.visibility);
    expect(prices()).toEqual(['hidden', 'hidden']);
    pass(playOf(ANSWERS.naturalPullback).end);
    expect([shown(), prices()]).toEqual([60, ['', '']]);
  });

  it('a number is filled when its step has lit and holds, and only then', () => {
    draw('naturalPullback');
    press('[data-hub-plan-play]');
    expect(filled()).toEqual([false, false, false, false, false, false]);
    press('[data-hub-plan-play]');
    press('[data-hub-plan-go="2"]');
    expect(filled()).toEqual([true, true, false, false, false, false]);
    f.reduced = true;
    // One that fails, and one that is not known.
    draw('T4');
    press('[data-hub-plan-play]');
    expect([filled(), numbers()[2].includes(INK.no)]).toEqual([[true, true, false], true]);
    draw('coverNotKnown');
    press('[data-hub-plan-play]');
    expect([filled(), numbers()[3].includes('dashed'), numbers()[3].includes(INK.no)]).toEqual([[true, true, true, false], true, false]);
  });

  it('the large heading is gold for a step that holds and for no other; one that fails says so', () => {
    f.reduced = true;
    const heading = () => { const el = q('[data-hub-plan-lit]'); return [css(el.querySelector('p')).includes(`color: ${INK.gold}`), el.textContent.includes(WORDS.doesNotHold)]; };
    draw('naturalPullback');
    press('[data-hub-plan-go="3"]');
    expect(heading()).toEqual([true, false]);
    draw('T4');
    press('[data-hub-plan-go="3"]');
    expect(heading()).toEqual([false, true]);
    draw('coverNotKnown');
    press('[data-hub-plan-go="4"]');
    expect(heading()).toEqual([false, false]);
    // On the phone the step's own sentence stands there, and says it.
    draw('T4', 'phone');
    press('[data-hub-plan-go="3"]');
    expect(text('[data-hub-plan-lit]')).toBe(`3${ANSWERS.T4.steps[2].heading}${ANSWERS.T4.steps[2].line}`);
  });

  it('in the play a step says whether it holds from the moment it lights, and not before', () => {
    draw('naturalTurn');
    press('[data-hub-plan-play]');
    expect(steps().map((s) => s.holds)).toEqual([null, null, null, null, null]);
    press('[data-hub-plan-go="2"]');
    expect(steps().map((s) => s.holds)).toEqual([WORDS.holds, WORDS.holds, null, null, null]);
    // Paused, the same.
    press('[data-hub-plan-play]');
    expect([button()[0], steps().map((s) => s.holds)]).toEqual([WORDS.resume, [WORDS.holds, WORDS.holds, null, null, null]]);
  });

  it('a step that was not judged adds nothing to the chart: no bracket, no brighter average', () => {
    f.reduced = true;
    const widths = (n) => { press(`[data-hub-plan-go="${n}"]`); return ['2', '3.4'].map((width) => all(`[data-hub-plan-price-chart] path[stroke-width="${width}"]`).length); };
    draw('naturalTurn');
    expect([widths(2), widths(3)]).toEqual([[1, 0], [0, 1]]);
    // The same two checks where step 1 failed: the fund's days are there, and neither step was judged.
    expect([ANSWERS.D4a.steps.slice(1, 3).map((s) => [s.check, s.holds]), Boolean(ANSWERS.D4a.fund.moves.from)]).toEqual([ANSWERS.naturalTurn.steps.slice(1, 3).map((s) => [s.check, null]), true]);
    draw('D4a');
    expect([widths(2), widths(3)]).toEqual([[0, 0], [0, 0]]);
  });

  it.each(PLAYS)('%s: each ring stands on the candle of its step\'s day', (name) => {
    f.reduced = true;
    for (const layout of LAYOUTS) {
      const chart = model(name, layout);
      draw(name, layout);
      for (const n of goes()) {
        press(`[data-hub-plan-go="${n}"]`);
        const own = ANSWERS[name].candles.days.findIndex((d) => d.date === ANSWERS[name].steps[n - 1].day);
        const parts = all('[data-hub-plan-mark] > span');
        expect(parts).toHaveLength(own < 0 ? 0 : 2);
        for (const el of parts) expect(leftOf(el)).toBeCloseTo(chart.candles[own].x / 10, 6);
      }
    }
  });

  it('the stop, the target and the way to it are at their own heights', () => {
    f.reduced = true;
    for (const name of ['naturalPullback', 'naturalTurn', 'T1', 'D1']) {
      const chart = model(name);
      draw(name);
      press('[data-hub-plan-play]');
      press(`[data-hub-plan-go="${ANSWERS[name].steps.length}"]`);
      const box = (level) => q(`[data-hub-plan-level="${level}"]`);
      expect([topOf(box('target')), css(box('target')).includes(`2px solid ${INK.yes}`)]).toEqual([chart.target, true]);
      expect([topOf(box('stop')) + Number(css(box('stop')).match(/height: ([\d.]+)px/)[1]), css(box('stop')).includes(`2px solid ${INK.no}`)]).toEqual([expect.closeTo(chart.stop, 6), true]);
      const way = q('[data-hub-plan-price-chart] path[stroke-dasharray="6 5"]').getAttribute('d');
      expect(way).toBe(`M${chart.peak.x} ${chart.peak.y}L${chart.close.x} ${chart.target}`);
    }
  });

  it('a Contrarian\'s target is its 20-day average: its last step draws the stop and the target, and no way to it from the 20-session high', () => {
    f.reduced = true;
    for (const layout of LAYOUTS) {
      for (const name of ['naturalDip', 'R1', 'R1split']) {
        const chart = model(name, layout);
        draw(name, layout);
        press('[data-hub-plan-play]');
        press('[data-hub-plan-go="4"]');
        expect(levels().sort()).toEqual(['stop', 'target']);
        expect(topOf(q('[data-hub-plan-level="target"]'))).toBe(chart.target);
        expect([q('[data-hub-plan-price-chart] path[stroke-dasharray="6 5"]'), q('[data-hub-plan-peak]'), q('[data-hub-plan-peak-name]')]).toEqual([null, null, null]);
        expect(q('[data-hub-plan-price-chart]').textContent).not.toContain(WORDS.high(20));
      }
    }
  });

  it('the stock and its fund: each line in its own colour, and each name at the end of its line', () => {
    f.reduced = true;
    const { stock, fund } = ANSWERS.naturalTurn.fund.moves;
    expect(stock.value > fund.value).toBe(true);
    draw('naturalTurn', 'desktop', { row: { symbol: 'HLDN' } });
    press('[data-hub-plan-go="2"]');
    const end = (color) => Number(drawn('[data-hub-plan-beside]', color)[0].split(' ').at(-1));
    expect(end(INK.stock)).toBeLessThan(end(INK.fund));
    const [one, other] = q('[data-hub-plan-beside]').querySelectorAll('span');
    expect([one.textContent, css(one).includes(`color: ${INK.stock}`), other.textContent, topOf(one) < topOf(other)]).toEqual(['HLDN', true, 'XLK', true]);
  });
});

describe('for a screen reader and a keyboard', () => {
  it.each(PLAYS)('%s: the steps are a list that can be read before anything has played, each with its sentence and whether it holds', (name) => {
    draw(name);
    expect(q('[data-hub-plan-steps]').tagName).toBe('OL');
    expect(steps().map((s) => [s.number, s.holds])).toEqual(ANSWERS[name].steps.map((s, i) => [s.number, holdsOf(name)[i]]));
    for (const [i, step] of ANSWERS[name].steps.entries()) { expect(steps()[i].words).toContain(step.heading); if (step.line) expect(steps()[i].words).toContain(step.line); }
    // Nothing in it takes the focus while it is not on screen, and nothing is said until it plays.
    expect([all('[data-hub-plan-steps] button, [data-hub-plan-steps] a, [data-hub-plan-steps] [tabindex]').length, text('[data-hub-plan-said]')]).toEqual([0, '']);
  });
  it('each step\'s button says which step it is; a step the play cannot reach is no button', () => {
    draw('T4');
    expect(all('[data-hub-plan-go]').map((el) => el.getAttribute('aria-label'))).toEqual(ANSWERS.T4.steps.slice(0, 3).map((s) => WORDS.step(s.number, s.heading)));
    expect(all('[data-hub-plan-not-reached]').map((el) => [el.tagName, el.getAttribute('aria-hidden')])).toEqual([['SPAN', 'true'], ['SPAN', 'true'], ['SPAN', 'true']]);
  });
});

describe('look only', () => {
  it.each(DRAWN)('%s: the server\'s labels are on the page at rest, in the play and after it; and "Nothing has been bought"', (name) => {
    const own = ANSWERS[name].labels;
    expect(own[0]).toBe('Look only');
    for (const layout of LAYOUTS) {
      draw(name, layout);
      const both = () => { expect(labels()).toEqual(own); expect(text('[data-hub-plans-nothing-bought]')).toBe('Nothing has been bought'); };
      both();
      if (!ANSWERS[name].pattern) continue;
      press('[data-hub-plan-play]');
      both();
      act(() => clock.frame(0));
      pass(playOf(ANSWERS[name]).end + 40);
      both();
    }
  });
  it('no line of the chart\'s table promises, scores or sells anything', () => {
    const lines = JSON.stringify(PLANS.chart, (_, v) => (typeof v === 'function' ? v('X', 'Y', 'Z') : v));
    expect(lines).not.toMatch(/\b(?:make|lose|gain|profit|buy|sell|strong|score|sure|win|likely|will)\b|\$|%/i);
  });
  it('a level the server sends with no percent keeps its row, and says nothing in it', () => {
    show({ status: 'ready', picture: { ...ANSWERS.T1, tiles: { stop: null, target: null, ratio: null } } });
    for (const el of all('[data-hub-plan-tile]')) expect([el.lastChild.dataset.hubPlanTileUnder, el.lastChild.textContent, el.lastChild.style.minHeight]).toEqual(['', '', '17px']);
    expect(q('[data-hub-plan-ratio]')).toBeNull();
  });
});

describe('the picture is one plan\'s, and is only ever drawn as it was sent', () => {
  it('another picture comes for the plan: the play of the first is over', () => {
    draw('naturalTurn');
    press('[data-hub-plan-play]');
    view.rerender(element(ready('naturalPullback'), 'desktop'));
    expect([stage(), clock.due.size, goes().length]).toEqual(['rest', 0, 6]);
  });
  it('the next report always says whose it is; without a date or a name it is not there', () => {
    draw('naturalTurn', 'desktop', { row: { symbol: 'HLDN' } });
    expect(text('[data-hub-plan-report]')).toBe('CPVL reports next on Thu Jan 28.');
    for (const over of [{ date: null }, { symbol: null }]) {
      const { plan } = ANSWERS.naturalTurn;
      show({ status: 'ready', picture: { ...ANSWERS.naturalTurn, plan: { ...plan, nextReport: { ...plan.nextReport, ...over } } } });
      expect(q('[data-hub-plan-report]')).toBeNull();
    }
  });
  it('what the player and the research wrote is text, never markup', () => {
    draw('T1', 'desktop', { row: { name: '<img src=x>', symbol: '<b>' }, page: { facts: { ...PAGE.facts, saved: { ...SAVED, wrongIf: '<script>x</script> falls' } } } });
    expect([q('img'), q('script'), q('[data-hub-plan-stage] b'), text('[data-hub-plan-part="wrongIf"]').includes('<script>x</script> falls')]).toEqual([null, null, null, true]);
  });
  it('a stock without a name is called by its symbol', () => {
    draw('T1', 'desktop', { row: { name: null } });
    expect([q('[data-hub-plan-price-chart]').getAttribute('aria-label').includes('chart of NRTL,'), /null|undefined/.test(view.host.textContent)]).toEqual([true, false]);
  });
});

// ── In the app ──────────────────────────────────────────────────────────────

describe('the app asks for the picture in one place', () => {
  const SRC = path.resolve(process.cwd(), 'src');
  const code = readdirSync(SRC, { recursive: true }).map((name) => name.split(path.sep).join('/')).filter((name) => /\.jsx?$/.test(name) && !/\.test\.jsx?$|__fixtures__|__testsupport__/.test(name));
  const read = (name) => readFileSync(path.join(SRC, name), 'utf8');
  // One walk of the app's code, which takes a few seconds on a busy machine.
  // The onboarding guide (the go of Dec 24, 2026) draws it once more, in the tab's place while its switch is on (sections/GuidedPage.jsx).
  it('the tab draws the page, and the guide in its place; each once, handed the hook\'s chart and no clock; one file names the picture\'s read, and no code reaches the examples', () => {
    const [drawers, readers, examples] = [[], [], []];
    for (const name of code) {
      const source = read(name);
      if (/<PlanPage\b/.test(source)) drawers.push(name);
      if (/[?&]picture=/.test(source)) readers.push(name);
      if (/planPageAnswers/.test(source)) examples.push(name);
    }
    expect([code.length > 500, drawers.sort(), readers, examples]).toEqual([true, ['components/CommandCenter/sections/GuidedPage.jsx', 'components/CommandCenter/sections/PlansTab.jsx'], ['services/directionPlansService.js'], []]);
    for (const name of drawers) {
      const uses = read(name).match(/<PlanPage\b[^]*?\/>/g);
      expect(uses, name).toHaveLength(1);
      expect(uses[0], name).toContain('chart={page.chart} onRetryChart={plans.retryChart}');
      expect(uses[0], name).not.toMatch(/\bclock=|\{\.\.\./);
    }
  }, 60_000);
});
