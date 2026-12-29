// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.replay.jsdom.test.jsx
//
// Monitoring in tabs — THE REPLAY OF A PATTERN (sections/MonitorReplay.jsx) behind the third answer, drawn from the server's own answers through
// the real service and the real models: its door, what it shows while it is asked for and when that fails, its three views in each of its three
// cases (a whole pattern, a part of one, nothing kept), the play with its one button, and the way back. What each sentence is, is
// hub/replayModel.test.js's; where a thing stands is hub/replayDrawings.test.js's; whether letters fit is measured in a browser.

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, net: { next: null } }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => f.net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: () => null }));

import * as service from '../../services/directionPlansService';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { button, focusAsBrowsers, go, here, openRow, press, said, sizedButtons, slide } from './__fixtures__/monitoringKit';
import { all, holesIn, q, textOf } from './__fixtures__/plansHubKit';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { MONITOR_COPY as M } from './hub/monitorCopy';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Each row draws a whole open row several times over: more than five seconds on a machine that is busy with other tests.
vi.setConfig({ testTimeout: 20_000 });
const { worlds: W } = await readWorlds(service, f.net);
const row = openRow();
const DOOR = '[data-hub-replay-door]';
const PLAY = '[data-hub-replay-play]';
const BACK = '[data-hub-replay-back]';
const TITLE = '[data-hub-monitor-slide="check"] [data-hub-monitor-title]';

/** An example with a part of its replay changed, for what none of them has. */
const changed = (name, change) => { const world = structuredClone(W[name]); change(world.replay); return world; };
/** Open the row, press the door, and let the hook's answer come. */
function open(name, more = {}) {
  const world = typeof name === 'string' ? W[name] : name;
  row.show(world, more);
  go('check');
  press(DOOR);
  row.again(world, { ...more, monitor: { ...more.monitor, replay: { status: 'ready', replay: world.replay } } });
  return world;
}
/** The same, with an answer of the hook's that is not a replay. */
const failed = (replay, width) => { row.show(W.quiet, { width }); go('check'); press(DOOR); row.again(W.quiet, { width, monitor: { replay } }); };
const view = (id) => press(`[data-hub-replay-view="${id}"]`);
const views = () => all('[data-hub-replay-view]').map((el) => [el.dataset.hubReplayView, el.getAttribute('aria-pressed')]);
const steps = () => all('[data-hub-replay-step]').map((el) => el.getAttribute('aria-label'));
const words = () => all('[data-hub-replay-word]').map((el) => el.textContent);
const levels = () => all('[data-hub-replay-level], [data-hub-replay-now]').map((el) => el.textContent);
const table = () => all('[data-hub-replay-table] tr').map((line) => [...line.children].map((cell) => cell.querySelector('[role="img"]')?.getAttribute('aria-label') ?? cell.textContent));
const word = () => q(PLAY)?.getAttribute('aria-label');
const lit = () => q('[data-hub-replay-step][aria-pressed="true"]')?.dataset.hubReplayStep ?? null;
const chosen = () => q('[data-hub-replay-level][aria-pressed="true"]')?.dataset.hubReplayLevel ?? null;

/** The clock of the play, held: `run(ms)` lets so much time go by, drawn once at its end. */
function holdFrames() {
  let [now, last] = [0, 0];
  const due = new Map();
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((next) => { last += 1; due.set(last, next); return last; });
  vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) => { due.delete(id); });
  const run = (ms) => act(() => {
    for (let gone = 0; gone < ms; gone += 80) { now += 80; const waiting = [...due.values()]; due.clear(); waiting.forEach((next) => next(now)); }
  });
  return { run, due };
}

let errors;
beforeEach(() => {
  f.reduced = true;
  row.reset();
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const sized = sizedButtons();
  row.close();
  expect(sized).toEqual([]);
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

// ── its door ────────────────────────────────────────────────────────────────

describe('the door', () => {
  it('stands on the third answer only where the server has a replay; its word is short on a phone and whole for a screen reader', () => {
    const doorOf = (name, width) => { row.show(W[name], { width }); const el = q(DOOR); return el && [el.textContent, el.getAttribute('aria-label'), el.closest('[data-hub-answer]').dataset.hubAnswer]; };
    expect([doorOf('quiet', 932), doorOf('quiet', 292), doorOf('before_off', 932)]).toEqual([['Replay the pattern', null, 'worth'], ['Replay', 'Replay the pattern', 'worth'], null]);
  });
  it('a press asks for it once and stays on the answers until the hook has it in hand; then it stands in their place', () => {
    row.show(W.quiet);
    go('check');
    expect(row.did.replayed).toBe(0);
    press(DOOR);
    expect([row.did.replayed, q('[data-hub-answers]') !== null, q('[data-hub-answer-press="worth"]').getAttribute('aria-pressed')]).toEqual([1, true, 'true']);
    row.again(W.quiet, { monitor: { replay: { status: 'loading' } } });
    expect([row.did.replayed, q('[data-hub-answers]'), textOf(TITLE), textOf('[data-hub-replay]'), here()]).toEqual([1, null, 'Replay the pattern', PLANS.chart.loading, ['check']]);
    // Until there is a play button the focus is on the way back.
    expect(document.activeElement).toBe(q(BACK));
    row.again(W.quiet, { monitor: { replay: { status: 'ready', replay: W.quiet.replay } } });
    expect([textOf(TITLE), document.activeElement === q(PLAY)]).toEqual(['The Trend Follower\'s pattern', true]);
  });
  it('one that was read before a row was opened again is not open by itself', () => {
    row.show(W.quiet, { monitor: { replay: { status: 'ready', replay: W.quiet.replay } } });
    go('check');
    expect([q('[data-hub-replay]'), q(DOOR) !== null]).toEqual([null, true]);
  });
  it('the way back has its name, shows the third answer again and gives the focus to the door', () => {
    open('quiet');
    expect(q(BACK).getAttribute('aria-label')).toBe('Back to the three answers');
    press(BACK);
    expect([q('[data-hub-replay]'), document.activeElement === q(DOOR), q('[data-hub-answer-press="worth"]').getAttribute('aria-pressed')]).toEqual([null, true, 'true']);
    expect(said('check')).toContain(W.quiet.panel.scan.line);
  });
  it('a panel that was read again has no replay yet: the answers are back, and nothing asks by itself', () => {
    const world = open('quiet');
    row.again(world, { monitor: { replay: null } });
    expect([q('[data-hub-replay]'), q('[data-hub-answers]') !== null, row.did.replayed]).toEqual([null, true, 1]);
  });
  it('a word of the agent that leads to one of the three answers closes it', () => {
    open('quiet');
    press('[data-hub-monitor-word="headlines"]');
    expect([q('[data-hub-replay]'), q('[data-hub-answer-press="wrong"]').getAttribute('aria-pressed')]).toEqual([null, 'true']);
  });
});

describe('when it does not come', () => {
  it('the draft for one that cannot be shown, whatever the reason, with the way back and nothing to press again', () => {
    failed({ status: 'refused', code: 'archetype_has_no_family' });
    expect([textOf('[data-hub-replay="refused"]'), q('[data-hub-monitor-act="retry"]'), q(BACK) !== null, q(PLAY)]).toEqual([M.replay.notShown, null, true, null]);
    expect(q('[data-hub-replay="refused"]').getAttribute('role')).toBe('alert');
  });
  it('the draft for one that was not loaded, with a button that asks again', () => {
    for (const width of [292, 932]) {
      row.reset();
      failed({ status: 'error' }, width);
      expect(textOf('[data-hub-replay="error"]')).toBe(`${M.notLoaded}${PLANS.retry}`);
      press(button('retry'));
      expect(row.did.replayed).toBe(2);
    }
  });
  it('that button goes with its line: the focus is on the way back first, which stays, and on the play button once the replay is there', () => {
    failed({ status: 'error' });
    act(() => button('retry').focus());
    press(button('retry'));
    expect([document.activeElement === q(BACK), row.did.replayed]).toEqual([true, 2]);
    row.again(W.quiet, { monitor: { replay: { status: 'loading' } } });
    expect([button('retry'), document.activeElement === q(BACK)]).toEqual([null, true]);
    row.again(W.quiet, { monitor: { replay: { status: 'ready', replay: W.quiet.replay } } });
    expect(document.activeElement).toBe(q(PLAY));
  });
});

it.each([
  ['shut again', () => { open('quiet'); press(BACK); }, DOOR], ['open', () => open('quiet'), PLAY],
  ['asked for', () => failed({ status: 'loading' }), BACK], ['not loaded', () => failed({ status: 'error' }), BACK], ['not to be shown', () => failed({ status: 'refused', code: 'archetype_has_no_family' }), BACK],
])('%s, then another tab and back: the focus stays on the tab the player pressed', (_, stands, had) => {
  vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(focusAsBrowsers);
  stands();
  expect(document.activeElement).toBe(q(had));
  for (const id of ['calendar', 'plan']) {
    const tab = q(`[data-hub-monitor-tab="${id}"]`);
    act(() => tab.focus());
    press(tab);
    expect(document.activeElement, id).toBe(tab);
  }
  // The tab stands where it was left, and what had the focus is there again.
  expect([here(), q(had) !== null]).toEqual([['check'], true]);
});

it('on a phone its small buttons are pressed past their edge too, on a wide row not', () => {
  const buttons = () => [...q('[data-hub-replay]').querySelectorAll('button')].map((el) => [el.querySelector('[data-hub-monitor-reach]') !== null, el.style.position]);
  for (const width of [362, 292]) { open('quiet', { width }); expect(buttons(), `${width}`).toEqual(Array(5).fill([true, 'relative'])); }
  open('quiet');
  expect(buttons().map(([reaches]) => reaches)).toEqual(Array(5).fill(false));
});

// ── the three views ─────────────────────────────────────────────────────────

describe('a whole pattern', () => {
  it('when you followed: every step with whether it holds, the last one said, the stop and the target of that night, and a ring on each day a step was read on', () => {
    const { replay } = open('quiet');
    const { picture } = replay.then;
    expect(views()).toEqual([['then', 'true'], ['now', 'false'], ['next', 'false']]);
    expect(steps()).toEqual(picture.steps.map((step) => `Step ${step.number}. ${step.heading}. Holds`));
    expect([lit(), said('check')]).toEqual(['6', `${picture.steps[5].heading}. ${picture.steps[5].line}`]);
    expect([words(), all('[data-hub-replay-ring]').map((el) => el.dataset.hubReplayRing)]).toEqual([['Target $450.84', 'Stop $416.96'], ['3', '4']]);
    expect(q('[data-hub-replay-chart]').getAttribute('aria-label')).toBe(PLANS.chart.label('Quanta Services Inc', 46, 'Tue Dec 22'));
    expect(textOf('[data-hub-replay-follow]')).toContain('You followed');
  });
  it('a step that is pressed says its own line, as the server wrote it, and the steps after it wait', () => {
    const { replay } = open('quiet');
    for (const [i, step] of replay.then.picture.steps.entries()) {
      press(`[data-hub-replay-step="${step.number}"]`);
      expect([lit(), said('check')]).toEqual([String(step.number), `${step.heading}. ${step.line}`]);
      expect(all('[data-hub-replay-holds]')).toHaveLength(i + 1);
      // The two levels are there from the step that sets them.
      expect(words()).toHaveLength(i === 5 ? 2 : 0);
    }
  });
  it('where it is now: the days since, tonight\'s price and averages by name, and then and now side by side', () => {
    open('quiet');
    view('now');
    expect([q('[data-hub-replay-chart]').getAttribute('aria-label'), said('check')]).toEqual([PLANS.chart.label('Quanta Services Inc', 51, 'Wed Dec 30'), 'Up 1.7% since you followed. Still in an uptrend, 2.2% under the plan\'s target.']);
    expect(words()).toEqual(['Target $450.84', 'Now', '20-day', 'Stop $416.96', '50-day']);
    expect(table()).toEqual([
      ['', 'Dec 22', 'Dec 30'], ['Price', '$434.00', '$441.30'], ['Above its 20-day average', 'Holds', 'Holds'], ['20-day above its 50-day', 'Holds', 'Holds'], ['50-day rising', 'Holds', 'Holds'],
      ['Down to the stop', '3.9% below the close', '5.5%'], ['Up to the target', '3.9% above the close', '2.2%'],
    ]);
  });
  it('on a phone the two nights are the table\'s rows, and the ways to the stop and the target are left to the next view', () => {
    open('quiet', { width: 292 });
    view('now');
    expect(table()).toEqual([['', 'Price', 'Over 20-day', '20 over 50', '50 rising'], ['Dec 22', '$434.00', 'Holds', 'Holds', 'Holds'], ['Dec 30', '$441.30', 'Holds', 'Holds', 'Holds']]);
    // The first view's button has the day; a screen reader hears what it is.
    expect(all('[data-hub-replay-view]').map((el) => el.textContent)).toEqual(['When you followed Dec 22', 'Now', 'Next hurdles']);
  });
  it('next hurdles: the levels from the highest to the lowest with tonight\'s price among them, the first hurdle said, the report last', () => {
    open('quiet');
    view('next');
    expect(levels()).toEqual(['1Target$450.84', 'Now$441.30', '20-day average$435.34', 'Stop$416.96', '50-day average$404.59', '2Quanta Services\' reportFeb 19']);
    expect([chosen(), said('check'), words()]).toEqual(['target', 'The plan\'s target, $450.84. 2.2% above the last close. It came within 1.6% on Tue Dec 29.', []]);
    press('[data-hub-replay-level="report"]');
    expect([chosen(), said('check')]).toEqual(['report', 'Quanta Services\' report, expected Fri Feb 19. The one hurdle that is about the idea, not the price.']);
  });
  it('a level the price has passed has its mark, its price struck through, and says so to a screen reader; it is no hurdle any more', () => {
    const markOf = (code) => q(`[data-hub-replay-level="${code}"] path`)?.getAttribute('d') ?? null;
    open('replay_reached');
    view('next');
    expect(levels()).toEqual(['Now$458.90', '20-session highPassed.$457.30', 'TargetReached.$450.84', '20-day average$437.80', 'Stop$416.96', '1Quanta Services\' reportFeb 19']);
    const struck = all('[data-hub-replay-level]').filter((el) => el.lastElementChild.style.textDecoration === 'line-through').map((el) => el.dataset.hubReplayLevel);
    expect(struck).toEqual(['high20', 'target']);
    const reached = markOf('target');
    expect([markOf('high20') === reached, markOf('stop')]).toEqual([true, null]);
    open('replay_broken');
    view('next');
    expect(levels().find((one) => one.startsWith('Stop'))).toBe('StopBroken.$416.96');
    // A broken stop is no good news: its mark is not the one of a target that was reached.
    expect([markOf('stop') === null, markOf('stop') === reached]).toEqual([false, false]);
    view('now');
    expect(table().at(-2)).toEqual(['Down to the stop', '3.9% below the close', 'Broken']);
  });
  it('every label that was sent stands by the heading, whichever they are', () => {
    for (const name of ['quiet', 'diversifier']) for (const width of [292, 932]) {
      const { replay } = open(name, { width });
      expect([...slide('check').querySelectorAll('[data-hub-monitor-label]')].map((el) => el.textContent)).toEqual(replay.labels);
    }
    const labels = ['Look only', 'A label no one has yet'];
    open(changed('quiet', (replay) => { replay.labels = labels; }));
    expect([...slide('check').querySelectorAll('[data-hub-monitor-label]')].map((el) => el.textContent)).toEqual(labels);
  });
  it('the archetype is the one the plan was followed with, by the name in that night\'s title; its sector\'s mark is not among then and now', () => {
    open('diversifier');
    expect([textOf(TITLE), steps().some((one) => one.includes('sector'))]).toEqual(['The Diversifier\'s pattern', true]);
    view('now');
    expect(table().map((line) => line[0])).toEqual(['', 'Price', 'Above its 50-day average', 'Down to the stop', 'Up to the target']);
    expect(said('check')).toBe('Up 3.6% since you followed, and 9.1% above the plan\'s stop.');
    // A name no one has yet is drawn as it came.
    open(changed('quiet', ({ then }) => { then.picture.title = 'Night Owl, Something New'; }));
    expect(textOf(TITLE)).toBe('The Night Owl\'s pattern');
  });
  it('a number of tonight that is not there: its mark says so, and it has no word on the chart', () => {
    open(changed('quiet', ({ now }) => { now.sma50_5ago = { value: null, text: null, why: 'not_read' }; now.sma20 = { value: null, text: null, why: 'not_read' }; }));
    view('now');
    expect(table().slice(2, 5).map((line) => line[2])).toEqual([M.replay.notKnownTonight, M.replay.notKnownTonight, M.replay.notKnownTonight]);
    expect(words()).toEqual(['Target $450.84', 'Now', 'Stop $416.96', '50-day']);
    expect(holesIn(document.body)).toEqual([]);
  });
});

describe('a part of a pattern', () => {
  it('the steps up to the first that does not hold, which is the one that is said; the ones after it wait, and there is no stop and no target', () => {
    const { replay } = open('replay_part');
    const [, , third, fourth] = replay.then.picture.steps;
    expect(steps().map((one) => one.replace(/^.*\. /, ''))).toEqual(['Holds', 'Holds', 'Does not hold', `Step 4. ${fourth.heading}.`, steps()[4], steps()[5]].map((one) => one.replace(/^.*\. /, '')));
    expect([lit(), said('check'), words(), all('[data-hub-replay-ring]').length]).toEqual(['3', `${third.heading}. ${third.line}`, [], 1]);
    expect(q('[data-hub-replay-ring]').style.border).toContain('dashed');
    view('now');
    expect([said('check'), table().map((line) => line[0])]).toEqual(['Up 2.4% since you followed. Still in an uptrend, and still no dip to its 20-day average.', ['', 'Price', 'Above its 20-day average', '20-day above its 50-day', '50-day rising']]);
  });
  it('the 20-session high is a hurdle where no target is ahead, and is not named beside one', () => {
    open('replay_part');
    view('next');
    expect(levels()[0]).toBe('120-session high$447.80');
    open('quiet');
    view('next');
    expect(levels().filter((one) => one.includes('20-session high'))).toEqual([]);
  });
});

describe('nothing kept from the first night', () => {
  it('the days since alone: two views, no steps, no table, the chart\'s mark, and the sentence says why', () => {
    open('replay_not_kept');
    expect([views(), steps(), table(), textOf(TITLE), textOf('[data-hub-replay-follow]')]).toEqual([[['now', 'true'], ['next', 'false']], [], [], 'Replay the pattern', 'You followed']);
    expect([said('check'), words()]).toEqual(['Up 1.7% since you followed. The pattern from that day was not kept, so there is nothing to compare it with.', ['Now', '20-day', '50-day']]);
    expect(q('[data-hub-replay-chart]').getAttribute('aria-label')).toBe(PLANS.chart.label('Quanta Services Inc', 6, 'Wed Dec 30'));
  });
  it('a split: the days since, no number of tonight, and only the report ahead', () => {
    open('price_split_since');
    expect([said('check'), words()]).toEqual([M.replay.split, []]);
    view('next');
    expect([levels(), chosen()]).toEqual([['1Quanta Services\' reportFeb 19'], 'report']);
  });
  it('without one day to draw there is the day of the follow alone, and the ladder has the room', () => {
    open('replay_too_long_ago', { width: 292 });
    expect([q('[data-hub-replay-chart]'), said('check')]).toEqual([null, 'Up 1.7% since you followed. That day is too far back to draw, so there is nothing to compare it with.']);
    expect(slide('check').textContent).toContain('Tue Dec 22');
    view('next');
    expect(levels()[0]).toBe('120-session high$450.84');
  });
});

// ── the play ────────────────────────────────────────────────────────────────

describe('the play', () => {
  it('it plays as it opens, once: the days, each step, the days since, then the levels; it ends on the first hurdle', () => {
    f.reduced = false;
    const { run, due } = holdFrames();
    open('quiet');
    expect([word(), q('[data-hub-replay]').dataset.hubReplay, lit(), said('check')]).toEqual(['Pause', 'plays', null, 'The Trend Follower\'s pattern, as it looked at the close of Tue Dec 22.']);
    const seen = [];
    // Each step, view and level has the screen for two seconds or more, so a look every 1.2 seconds meets them all.
    for (let i = 0; i < 30 && word() === 'Pause'; i += 1) {
      run(1200);
      const at = [views().find(([, is]) => is === 'true')[0], lit(), chosen()].filter(Boolean).join(' ');
      if (seen.at(-1) !== at) seen.push(at);
    }
    expect(seen).toEqual(['then', 'then 1', 'then 2', 'then 3', 'then 4', 'then 5', 'then 6', 'now', 'next target', 'next report', 'next target']);
    // The words around the agent have their own clock; the replay's is over.
    expect([word(), q('[data-hub-replay]').dataset.hubReplay]).toEqual(['Play it again', 'rests']);
    press(PLAY);
    expect([word(), views()[0], lit()]).toEqual(['Pause', ['then', 'true'], null]);
    expect(due.size).toBeGreaterThan(0);
  });
  it('a pause keeps its place, and the next press goes on from there; while it plays the sentences are not read aloud one after another', () => {
    f.reduced = false;
    const { run } = holdFrames();
    open('quiet');
    const live = () => slide('check').querySelector('[data-hub-monitor-said]').getAttribute('aria-live');
    run(4000);
    expect([lit(), live()]).toEqual(['2', 'off']);
    press(PLAY);
    const shown = q('[data-hub-replay-chart]').dataset.hubReplayShown;
    run(9000);
    expect([word(), lit(), q('[data-hub-replay-chart]').dataset.hubReplayShown, live()]).toEqual(['Keep playing', '2', shown, 'polite']);
    press(PLAY);
    run(3200);
    expect([word(), lit()]).toEqual(['Pause', '3']);
  });
  it('a step, a view or a level the player picks stops it and is shown finished; the button then plays from the start', () => {
    f.reduced = false;
    const { run } = holdFrames();
    for (const pick of ['[data-hub-replay-step="2"]', '[data-hub-replay-view="now"]', '[data-hub-replay-view="next"]']) {
      open('quiet');
      run(1600);
      press(pick);
      const at = [views(), lit(), chosen(), said('check'), q('[data-hub-replay-chart]').dataset.hubReplayShown];
      run(6000);
      expect([word(), [views(), lit(), chosen(), said('check'), q('[data-hub-replay-chart]').dataset.hubReplayShown]]).toEqual(['Play it again', at]);
      press(PLAY);
      expect([word(), views()[0], lit()]).toEqual(['Pause', ['then', 'true'], null]);
    }
  });
  it.each([
    ['the arrow', () => press('[data-hub-monitor-arrow="on"]')],
    ['a name', () => go('built')],
    ['a word of the agent', () => press('[data-hub-monitor-word="test"]')],
    // jsdom has no layout: the track gets a width. It arrives on the slide that was asked for, then a finger takes it on.
    ['a swipe', () => {
      const el = q('[data-hub-monitor-track]');
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function widthOf() { return this === el ? 400 : 0; });
      for (const left of [400, 800]) act(() => { el.scrollLeft = left; el.dispatchEvent(new Event('scroll')); });
    }],
  ])('leaving the slide by %s pauses it, and coming back it is where it was', (_name, leaves) => {
    f.reduced = false;
    const { run } = holdFrames();
    open('quiet');
    run(4000);
    leaves();
    expect(here()).not.toEqual(['check']);
    run(8000);
    go('check');
    expect([word(), lit()]).toEqual(['Keep playing', '2']);
  });
  it('closing it stops it, and opening it again plays it from the start without asking for it again', () => {
    f.reduced = false;
    const { run } = holdFrames();
    const world = open('quiet');
    run(4000);
    press(BACK);
    run(4000);
    press(DOOR);
    row.again(world, { monitor: { replay: { status: 'ready', replay: world.replay } } });
    expect([word(), lit()]).toEqual(['Pause', null]);
  });
  it('with reduced motion it opens finished on its first view, and each press goes on by one step, to the end and round again', () => {
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame');
    open('quiet');
    expect([word(), lit(), q('[data-hub-replay-chart]').dataset.hubReplayShown]).toEqual([PLANS.chart.play, '6', '60']);
    const seen = [];
    for (let i = 0; i < 11; i += 1) { press(PLAY); seen.push([views().find(([, is]) => is === 'true')[0], lit(), chosen(), word()].filter(Boolean).join(' ')); }
    expect(seen).toEqual([
      ...[1, 2, 3, 4, 5, 6].map((step) => `then ${step} Keep playing`), 'now Keep playing', 'next target Keep playing', 'next report Keep playing', 'next target Play it again', 'then 1 Keep playing',
    ]);
    expect(frames.mock.calls.length).toBe(0);
  });
});
