// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.plansRun.jsdom.test.jsx
//
// The Plans tab, session 2, in the connected hub at both sites: THE RUN (the go of 23 Dec 2026, section 4). A row for every state of the
// accepted table it owns (its states 15 to 24, 39 to 41 and 44), the server's own example answers drawn, and the ticks: never ahead of the
// server, one after another, together with reduced motion. The loop's timing (one advance at once, the five-second waits, nothing while
// hidden) is held where it lives: src/hooks/hubPlansRun.test.js and useHubPlans.jsdom.test.jsx.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => f.reads.identity }));
vi.mock('../../hooks/useAgent', () => ({ default: () => f.reads.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => f.reads.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => f.reads.market }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] }) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: (url, opts) => f.route.answer(url, opts) }));
// The real figure, with what it was given written beside it: a mark of our own says nothing about whether it really stands still.
vi.mock('../AgentForm/AgentForm', async (importOriginal) => {
  const { default: Real } = await importOriginal();
  const { createElement } = await import('react');
  return { ...(await importOriginal()), default: (props) => createElement('span', { 'data-given-paused': String(props.paused === true) }, createElement(Real, props)) };
});

import CommandCenterHub from './CommandCenterHub';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import useRunTicks from './hub/useRunTicks';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A } from './__fixtures__/plansFixtures';
import SERVER from './__fixtures__/plansRunAnswers.json';
import { NEVER, NOW, SITES, all, boxes, eachLeftOut, good, held, holesIn, openHub, plansRoute, q, readsOf, rowIds, settle, tap, textOf, refused } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reduced: true, reads: readsOf() });
  f.route.reset();
  mounted = null;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read|same key/.test(m));
  mounted?.unmount();
  removeNav();
  layout.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
const field = () => q('[data-hub-plans-words]');
const stage = () => textOf('[data-hub-plans-stage]');
const result = () => textOf('[data-hub-plans-run-result]');
/** Whether the agent's figure moves: its mark and what the figure was given, which must say the same. */
function moves() {
  const el = q('[data-hub-plans-figure="agent"]');
  if (!el) return null;
  const said = [el.hasAttribute('data-hub-plans-figure-moves'), el.querySelector('[data-given-paused]').dataset.givenPaused === 'false'];
  return said[0] === said[1] ? said[0] : said;
}
const DIRECTION = 'Power for data centers';

/** A fixture's parts, as `boxes()` reads them. */
const drawnOf = (run) => Object.fromEntries(run.forms.map((x) => [x.sessionId, x.parts.map((p) => (p.state === 'filled' ? 'x' : x.state === 'not_finished' ? '!' : '.')).join('')]));

describe.each(SITES)('the run, %s', (site) => {
  it.each([['state 15, reading', A.runRead, PLANS.run.stages.reading], ['state 16, looking for companies', A.runFind, PLANS.run.stages.finding]])('%s: the two figures, one line, the player\'s words, and no box', async (_what, view, line) => {
    await open(site, view);
    expect([stage(), textOf('[data-hub-plans-run-direction]'), boxes()]).toEqual([line, `"${DIRECTION}"`, {}]);
    expect(all('[data-hub-plans-figure]').map((el) => el.dataset.hubPlansFigure)).toEqual(['agent', 'archetype']);
    expect(textOf('[data-hub-plans-run-wait]')).toBe('This can take a few minutes. Keep this page open while your agents work. If you leave, they pick up where they stopped when you come back.');
  });

  it.each([['17', 'one plan', A.runOne], ['18', 'two plans', A.runTwo], ['19', 'three plans', A.runThree]])('state %s, %s, from no part to all five: each box exactly as the server says, on every step', async (_n, _what, steps) => {
    for (const view of steps) {
      forgetHubPlansForTests();
      forgetRunLoopForTests();
      await open(site, view);
      expect([stage(), boxes()]).toEqual([PLANS.run.stages.filling, drawnOf(view.run)]);
      expect(all('[data-hub-plans-run-box] strong').map((el) => el.textContent)).toEqual(view.run.forms.map((x) => x.symbol));
      mounted.unmount();
      mounted = null;
    }
  });

  it('state 20, at different points: each box at its own, its parts read aloud as done or not yet', async () => {
    await open(site, A.runUneven);
    expect(boxes()).toEqual({ 'run-form-1': 'xxxx.', 'run-form-2': 'x....', 'run-form-3': 'xx...' });
    expect(all('[data-hub-plans-run-box="run-form-2"] [data-hub-plans-tick]').map((el) => el.textContent)).toEqual([`The question: ${PLANS.run.marks.done}`, ...['A dated fact', 'What could go wrong', 'Related companies', 'The next check'].map((x) => `${x}: ${PLANS.run.marks.open}`)]);
    // No percent, countdown or bar: no run's length is known.
    expect(q('[data-hub-plans-run]').textContent).not.toMatch(/%|\bof\b|minutes left/);
    expect(q('[data-hub-plans-run] [role="progressbar"]')).toBeNull();
  });

  it('a run that finishes by itself: the player is told they can leave', async () => {
    await open(site, A.runFinishesAlone);
    expect(textOf('[data-hub-plans-run-wait]')).toBe('This can take a few minutes. You can leave. It will be here when you come back.');
  });

  it('state 21, one ends not finished: its box stays with the server\'s reason, and only the finished one is on the board', async () => {
    await open(site, A.runOneFails);
    expect([boxes(), textOf('[data-hub-plans-run-box-line]'), rowIds()]).toEqual([{ 'run-form-2': 'xx!!!' }, 'Not finishedNo dated fact was found for it.', ['run-form-1']]);
    expect(result()).toBe('1 of 2 plans is finished. The other could not be finished.');
  });

  it('one plan alone, finished: the count line, said of one', async () => {
    const [form] = A.runDone.run.forms;
    await open(site, { ...A.runDone, run: { ...A.runDone.run, forms: [form], finished: 1 }, rows: [A.runDone.rows[0]] });
    expect(result()).toBe('1 plan is ready from "Power for data centers".');
  });

  it('a sheet over the tab stops the figure; closed, it moves again', async () => {
    f.reduced = false;
    await open(site, A.runTwo[1]);
    expect(moves()).toBe(true);
    await tap('[data-hub-band-open="agent"]');
    expect([q('[role="dialog"]') !== null, moves()]).toEqual([true, false]);
    await tap('[data-hub-sheet-close]');
    expect(moves()).toBe(true);
  });

  it('come upon paused, before anything has answered: the line, a figure at rest, and never "Keep this page open"', async () => {
    f.reduced = false;
    await open(site, A.runPaused);
    expect([f.route.named('advance').length, textOf('[data-hub-plans-run-message]'), moves(), q('[data-hub-plans-run-wait]')]).toEqual([1, A.runPaused.run.message, false, null]);
  });

  it('a part not filled is only "not yet" while its plan is running: it is never drawn failed before the plan has ended', async () => {
    const forms = [{ ...A.runTwo[2].run.forms[0] }, { ...A.runTwo[2].run.forms[1], state: 'not_finished', line: 'No dated fact was found for it.' }];
    await open(site, { ...A.runTwo[2], run: { ...A.runTwo[2].run, forms } });
    expect(boxes()).toEqual({ 'run-form-1': 'xx...', 'run-form-2': 'xx!!!' });
  });

  it('state 22, none finished: the server\'s line for it, and the box with its reason', async () => {
    await open(site, A.runNoneFinished);
    expect([result(), boxes(), q('[data-hub-plans-board]')]).toEqual([A.runNoneFinished.run.message, { 'run-form-1': 'x!!!!' }, null]);
  });

  it('state 23, no company found: the server\'s line alone', async () => {
    await open(site, A.runNoneFound);
    expect([q('[data-hub-plans-run]').textContent, boxes()]).toEqual([A.runNoneFound.run.message, {}]);
  });

  it('state 24, companies left out: each by name, with the server\'s reason as sent', async () => {
    await open(site, A.runLeftOut);
    expect(all('[data-hub-plans-left-out] li').map((el) => el.textContent)).toEqual(['Halden Cooling · Left out: it is already on your list.']);
    expect([result(), rowIds()]).toEqual(['2 plans are ready from "Power for data centers".', ['run-form-1', 'run-form-2']]);
  });

  it('stopped: the server\'s line, what finished is on the board, and what did not has its reason', async () => {
    await open(site, A.runStopped);
    expect([result(), boxes(), rowIds(), field().disabled]).toEqual([A.runStopped.run.message, { 'run-form-2': 'xx!!!' }, ['run-form-1'], false]);
  });

  it('paused: the server\'s line wherever it comes; once nothing moves the run, the figure rests and "keep this page open" is not said', async () => {
    f.route.on.advance = good({ run: A.runPaused.run });
    await open(site, A.runPaused);
    expect([textOf('[data-hub-plans-run-message]'), boxes(), moves(), q('[data-hub-plans-run-wait]')]).toEqual([A.runPaused.run.message, { 'run-form-1': 'x....' }, false, null]);
    expect(field().disabled).toBe(true);
  });

  it('state 39, the connection cut during a run: the last true state, still, with one line and "Try again"', async () => {
    f.reduced = false;
    const ask = held(null);
    f.route.on.advance = async () => { await ask(); throw new TypeError('Failed to fetch'); };
    await open(site, A.runUneven);
    expect(moves()).toBe(true);
    await ask.land();
    expect([textOf('[data-hub-plans-error] span'), moves(), boxes(), q('[data-hub-plans-run-wait]')]).toEqual([PLANS.dropped, false, { 'run-form-1': 'xxxx.', 'run-form-2': 'x....', 'run-form-3': 'xx...' }, null]);
    f.route.on.advance = NEVER;
    f.route.on.readRun = good({ run: A.runUneven.run });
    await tap(q('[data-hub-plans-error] button'));
    expect([q('[data-hub-plans-error]'), moves()]).toEqual([null, true]);
  });

  it('state 40, coming back to a run in flight: drawn where it is now at once, with nothing played', async () => {
    f.reduced = false;
    await open(site, A.runThree[3]);
    expect(boxes()).toEqual({ 'run-form-1': 'xxx..', 'run-form-2': 'xxx..', 'run-form-3': 'xxx..' });
    expect(f.route.named('advance')).toHaveLength(1);
  });

  it('state 41, coming back to a finished run: the board with its new rows marked, and one line', async () => {
    await open(site, A.runDone);
    expect([result(), boxes(), rowIds()]).toEqual(['3 plans are ready from "Power for data centers".', {}, ['run-form-1', 'run-form-2', 'run-form-3']]);
    expect(all('[data-hub-plan-row]').every((row) => row.textContent.includes(PLANS.board.isNew))).toBe(true);
    expect(f.route.named('advance')).toHaveLength(0);
  });

  it('a run that is over with a line from the server: the server\'s line, alone, even when every plan of it is here to count', async () => {
    const message = 'One of the three was already on your list.';
    await open(site, { ...A.runDone, run: { ...A.runDone.run, message } });
    expect([result(), rowIds().length]).toEqual([message, 3]);
    expect(q('[data-hub-plans-run]').textContent).not.toContain('are ready');
  });

  it.each([['in flight', () => A.runLeftOut.run], ['left out', () => ({ ...A.runLeftOut.run, state: 'filling' })], ['one failed', () => A.runOneFails.run], ['done', () => A.runDone.run]])('a run, %s: any fact the server did not send is not drawn, and nothing is left in its place', async (_what, runOf) => {
    const cases = eachLeftOut(runOf(), ['runId', 'state', 'forms', 'leftOut']);
    const forms = runOf().forms.flatMap((form, i) => eachLeftOut(form, ['sessionId', 'symbol', 'state', 'parts']).map(([path, x]) => [`forms.${i}.${path}`, { ...runOf(), forms: runOf().forms.map((y, k) => (k === i ? x : y)) }]));
    const out = runOf().leftOut.flatMap((left, i) => ['name', 'symbol', 'line'].map((key) => [`leftOut.${i}.${key}`, { ...runOf(), leftOut: [{ ...left, [key]: null }] }]));
    for (const [path, run] of [...cases, ...forms, ...out]) {
      forgetHubPlansForTests();
      forgetRunLoopForTests();
      await open(site, { ...A.runDone, run });
      expect([path, holesIn(q('[data-hub-book-panel]'))]).toEqual([path, []]);
      mounted.unmount();
      mounted = null;
    }
  }, 30000);

  it('the count line is not said once it would be untrue: a plan of the run was followed, or left the list', async () => {
    const [first, ...rest] = A.runDone.rows;
    await open(site, { ...A.runDone, rows: [...rest, { ...first, kind: 'followed', planId: first.sessionId, rev: 1, health: null }], counts: { toChoose: 2, following: 1, max: 5 } });
    expect([result(), rowIds().length]).toEqual([null, 2]);
    expect(q('[data-hub-plans-run]')).toBeNull();
  });

  it('no archetype equipped: the agent\'s figure alone', async () => {
    f.reads.agent.agent.archetype = undefined;
    await open(site, A.runFind);
    expect(all('[data-hub-plans-figure]').map((el) => el.dataset.hubPlansFigure)).toEqual(['agent']);
  });

  it.each(SERVER.filter((x) => x.body.run).map((x) => [x.n, x.title, x.body.run]))('the server\'s own answer %i drawn (%s): its words, its line, its boxes and what it left out, and nothing else of it', async (_n, _title, run) => {
    await open(site, { ...A.empty, runs: { usedToday: 1, perDay: 2 }, run });
    const drawn = q('[data-hub-plans-run]');
    const text = drawn?.textContent ?? '';
    const over = run.state === 'done' || run.state === 'stopped';
    expect(over ? result() ?? '' : stage()).toBe(over ? run.message ?? '' : PLANS.run.stages[run.state]);
    if (run.message) expect(text.split(run.message)).toHaveLength(2);
    // The tab's read holds no row of it, and it was read since a run that is over ended: what finished is not here again.
    const here = run.forms.filter((x) => !(over && x.state === 'finished'));
    expect(boxes()).toEqual(drawnOf({ forms: here }));
    for (const x of here) if (x.line) expect(text).toContain(x.line);
    for (const x of run.leftOut) expect(text).toContain(`${x.name} · ${x.line}`);
    for (const secret of [run.runId, ...run.forms.map((x) => x.sessionId), run.startedAt, run.movedAt]) expect(text).not.toContain(secret);
  });
});

describe.each(SITES)('the ticks, %s', (site) => {
  const step = (n, over = {}) => ({ ...A.runThree[0].run, movedAt: `2026-12-22T15:02:0${n}.000Z`, ...over });
  const part = (form, filled) => ({ ...form, state: filled === 5 ? 'finished' : 'running', parts: form.parts.map((p, i) => ({ ...p, state: i < filled ? 'filled' : 'not_verified' })) });
  const at = (...filled) => A.runThree[0].run.forms.map((form, i) => part(form, filled[i]));
  const lit = () => all('[data-hub-plans-tick$=":done"]').length;
  /** Frame by frame in real time until `done`, keeping every drawing that differs from the one before. */
  async function watch(done) {
    const seen = [JSON.stringify(boxes())];
    for (let i = 0; i < 260 && !done(); i += 1) {
      await act(async () => { await new Promise((r) => { setTimeout(r, 10); }); });
      const now = JSON.stringify(boxes());
      if (now !== seen.at(-1)) seen.push(now);
    }
    return seen.map((x) => JSON.parse(x));
  }

  it('several parts in one answer: one after another, in the contract\'s order, never before the server said so', async () => {
    f.reduced = false;
    const ask = held(good({ run: step(1, { forms: at(3, 1, 0) }) }));
    f.route.on.advance = ask;
    await open(site, A.runThree[0]);
    expect(lit()).toBe(0);
    f.route.on.advance = NEVER;
    await ask.land();
    expect(boxes()).toEqual({ 'run-form-1': 'x....', 'run-form-2': '.....', 'run-form-3': '.....' });
    const started = performance.now();
    const seen = await watch(() => lit() === 4);
    expect(seen.map((x) => Object.values(x).join(' '))).toEqual(['x.... ..... .....', 'xx... ..... .....', 'xxx.. ..... .....', 'xxx.. x.... .....']);
    // About a quarter of a second each: three waits.
    expect(performance.now() - started).toBeGreaterThan(450);
    await watch(() => false).then((more) => expect(more).toHaveLength(1));
  }, 15000);

  it('reduced motion: the same answer lights them together', async () => {
    const ask = held(good({ run: step(1, { forms: at(3, 1, 0) }) }));
    f.route.on.advance = ask;
    await open(site, A.runThree[0]);
    f.route.on.advance = NEVER;
    await ask.land();
    expect(boxes()).toEqual({ 'run-form-1': 'xxx..', 'run-form-2': 'x....', 'run-form-3': '.....' });
    expect(moves()).toBe(false);
  });

  it('a run that ended while the app was hidden: on the return, how it ended at once, with nothing played', async () => {
    f.reduced = false;
    let hidden = false;
    const spy = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => (hidden ? 'hidden' : 'visible'));
    const show = (on) => { hidden = !on; act(() => { document.dispatchEvent(new Event('visibilitychange')); }); };
    const run = step(6, { state: 'done', endedAt: '2026-12-22T15:03:00.000Z', forms: at(5, 5, 5), finished: 3 });
    const ask = held(good({ run }));
    f.route.on.advance = ask;
    await open(site, A.runThree[1]);
    show(false);
    await ask.land();
    f.route.on.list = good({ ...A.runDone, run });
    show(true);
    await settle();
    expect([boxes(), rowIds().length, result()]).toEqual([{}, 3, '3 plans are ready from "Power for data centers".']);
    spy.mockRestore();
  });

  it('the run ends: a box that stays is the same one, not one that comes in again, and its last line is said in a region that was there before', async () => {
    const forms = [{ ...at(5)[0] }, { ...at(0, 2)[1], state: 'not_finished', line: 'No dated fact was found for it.' }];
    const ask = held(good({ run: { ...A.runOneFails.run, forms } }));
    f.route.on.advance = ask;
    await open(site, { ...A.runTwo[2], run: { ...A.runTwo[2].run, forms: [at(4)[0], forms[1]] } });
    const kept = () => [q('[data-hub-plans-run-box="run-form-2"]'), q('[data-hub-plans-run] > [role="status"]')];
    const before = kept();
    f.route.on.list = good({ ...A.runOneFails, run: { ...A.runOneFails.run, forms } });
    await ask.land();
    expect([result(), before.every(Boolean), kept().map((el, i) => el === before[i])]).toEqual([A.runOneFails.run.message, true, [true, true]]);
  });

  it('a tick that is lighting never goes dark again: a part filled since, that comes before it, waits', () => {
    const seen = [];
    const Probe = ({ run }) => { seen.push(useRunTicks(run).queue); return null; };
    const root = createRoot(document.createElement('div'));
    for (const run of [step(0, { forms: at(1, 0, 0) }), step(1, { forms: at(1, 1, 0) }), step(2, { forms: at(2, 1, 0) })]) act(() => root.render(<Probe run={run} />));
    act(() => root.unmount());
    const [lighting] = seen.find((queue) => queue.length === 1);
    expect([seen.at(-1).length, seen.at(-1)[0]]).toEqual([2, lighting]);
  });

  it('with reduced motion no part ever waits its turn, not for a single drawing', () => {
    const [before, after] = [step(0), step(1, { forms: at(3, 1, 0) })];
    const waits = (reducedMotion) => {
      const seen = [];
      const Probe = ({ run }) => { seen.push(useRunTicks(run, { reducedMotion }).queue.length); return null; };
      const node = document.createElement('div');
      const root = createRoot(node);
      act(() => root.render(<Probe run={before} />));
      act(() => root.render(<Probe run={after} />));
      act(() => root.unmount());
      return Math.max(...seen);
    };
    expect([waits(true), waits(false)]).toEqual([0, 4]);
  });

  it('a finished box waits for its last tick, then it is on the board: never in both, never in neither; the result waits too', async () => {
    f.reduced = false;
    const ask = held(good({ run: step(1, { state: 'done', endedAt: '2026-12-22T15:03:00.000Z', forms: at(5, 5, 5), finished: 3 }) }));
    f.route.on.advance = ask;
    await open(site, { ...A.runThree[4] });
    expect(lit()).toBe(12);
    f.route.on.list = good({ ...A.runDone, run: step(1, { state: 'done', endedAt: '2026-12-22T15:03:00.000Z', forms: at(5, 5, 5), finished: 3 }) });
    await ask.land();
    const places = [];
    for (let i = 0; i < 260 && rowIds().length < 3; i += 1) {
      const [inBox, onBoard] = [Object.keys(boxes()), rowIds()];
      expect([...inBox, ...onBoard].sort()).toEqual(['run-form-1', 'run-form-2', 'run-form-3']);
      for (const id of onBoard) expect(inBox).not.toContain(id);
      if (inBox.length) expect(result()).toBeNull();
      // The server already counts them: the board never says there are none.
      expect(q('[data-hub-plans-board-empty]')).toBeNull();
      if (places.at(-1) !== onBoard.length) places.push(onBoard.length);
      await act(async () => { await new Promise((r) => { setTimeout(r, 10); }); });
    }
    expect(places).toEqual([0, 1, 2]);
    await settle();
    expect([boxes(), rowIds().length, result()]).toEqual([{}, 3, '3 plans are ready from "Power for data centers".']);
  }, 15000);

  it('one plan finishes first: once its last tick is lit it is on the board, while the others go on; in one place on every drawing', async () => {
    f.reduced = false;
    const now = step(1, { forms: at(5, 3, 2) });
    const ask = held(good({ run: now }));
    f.route.on.advance = ask;
    await open(site, { ...A.runThree[0], run: step(0, { forms: at(3, 3, 2) }) });
    f.route.on.advance = NEVER;
    f.route.on.list = good({ ...A.runThree[0], run: now, rows: [A.runDone.rows[0]], counts: { toChoose: 1, following: 0, max: 5 } });
    await ask.land();
    const places = [];
    for (let i = 0; i < 200 && rowIds().length === 0; i += 1) {
      expect(Object.keys(boxes())).toEqual(['run-form-1', 'run-form-2', 'run-form-3']);
      places.push(boxes()['run-form-1']);
      await act(async () => { await new Promise((r) => { setTimeout(r, 10); }); });
    }
    expect([places[0], new Set(places).size, boxes(), rowIds()]).toEqual(['xxxx.', 2, { 'run-form-2': 'xxx..', 'run-form-3': 'xx...' }, ['run-form-1']]);
    // The run is still one in flight: its line, its figure, and no result yet.
    expect([stage(), moves(), result(), f.route.named('list').length]).toEqual([PLANS.run.stages.filling, true, null, 2]);
  }, 15000);

  it('waiting for the minute\'s limit: the figure rests, and the line to keep the page open stays', async () => {
    f.reduced = false;
    f.route.on.advance = refused(429, { error: 'rate_limited', retryAfter: 40 });
    await open(site, A.runTwo[1]);
    expect([moves(), textOf('[data-hub-plans-run-wait]')]).toEqual([false, `${PLANS.run.minutes} ${PLANS.run.stay}`]);
  });

  it('only plans followed until now: the board says there is none to choose from, until the first plan of the run lands; while its last ticks light it does not say it', async () => {
    f.reduced = false;
    const followed = A.boardFollowing.rows;
    const now = step(1, { forms: at(5, 3, 2) });
    const ask = held(good({ run: now }));
    f.route.on.advance = ask;
    await open(site, { ...A.runThree[0], run: step(0, { forms: at(4, 3, 2) }), rows: followed, counts: { toChoose: 0, following: followed.length, max: 5 } });
    const board = () => [textOf('[data-hub-plans-board-title]'), textOf('[data-hub-plans-board-empty]'), rowIds()];
    expect(board()).toEqual(['To choose from · 0', PLANS.board.noneToChoose, []]);
    f.route.on.advance = NEVER;
    f.route.on.list = good({ ...A.runThree[0], run: now, rows: [...followed, A.runDone.rows[0]], counts: { toChoose: 1, following: followed.length, max: 5 } });
    await ask.land();
    const drawn = [];
    for (let i = 0; i < 200 && !rowIds().includes('run-form-1'); i += 1) {
      drawn.push(JSON.stringify([board(), 'run-form-1' in boxes()]));
      await act(async () => { await new Promise((r) => { setTimeout(r, 10); }); });
    }
    expect([[...new Set(drawn)], board()]).toEqual([[JSON.stringify([['To choose from · 1', null, []], true])], ['To choose from · 1', null, ['run-form-1']]]);
  }, 15000);

  it('the tab\'s read is ahead of the run: the row of a plan still in its box is held back until the run says so too', async () => {
    const view = (run) => ({ ...A.runThree[0], run, rows: A.runDone.rows.slice(0, 2), counts: { toChoose: 2, following: 0, max: 5 } });
    const [one, two] = [held(good({ run: step(1, { forms: at(5, 3, 2) }) })), held(good({ run: step(2, { forms: at(5, 4, 2) }) }))];
    f.route.on.advance = one;
    await open(site, { ...A.runThree[0], run: step(0, { forms: at(4, 3, 2) }) });
    const tab = held(good(view(step(3, { forms: at(5, 5, 2) }))));
    f.route.on.list = tab;
    f.route.on.advance = two;
    await one.land();
    f.route.on.advance = held(good({ run: step(3, { forms: at(5, 5, 2) }) }));
    // The next step lands before the read asked for ahead of it, which already holds the second plan's row.
    await two.land();
    await tab.land();
    expect([boxes(), rowIds()]).toEqual([{ 'run-form-2': 'xxxx.', 'run-form-3': 'xx...' }, ['run-form-1']]);
    await f.route.on.advance.land();
    expect([boxes(), rowIds()]).toEqual([{ 'run-form-3': 'xx...' }, ['run-form-1', 'run-form-2']]);
  });

  it('the last plan finishes while the server reads the tab: "done", with no row for it yet. It stays in its box until its row is there', async () => {
    const view = (run, n) => good({ ...A.runThree[0], run, rows: A.runDone.rows.slice(0, n), counts: { toChoose: n, following: 0, max: 5 } });
    const done = step(3, { ...A.runDone.run, forms: at(5, 5, 5) });
    f.route.on.advance = held(good({ run: step(1, { forms: at(5, 5, 4) }) }));
    await open(site, { ...A.runThree[0], run: step(0, { forms: at(5, 4, 4) }), rows: A.runDone.rows.slice(0, 1), counts: { toChoose: 1, following: 0, max: 5 } });
    const early = held(view(done, 2));
    f.route.on.list = early;
    const first = f.route.on.advance;
    f.route.on.advance = NEVER;
    await first.land();
    const later = held(view(done, 3));
    f.route.on.list = later;
    await early.land();
    expect([boxes(), rowIds()]).toEqual([{ 'run-form-3': 'xxxxx' }, ['run-form-1', 'run-form-2']]);
    await later.land();
    expect([boxes(), rowIds()]).toEqual([{}, ['run-form-1', 'run-form-2', 'run-form-3']]);
  });

  it('a return to the app in the middle of a run: where it is now, at once', async () => {
    f.reduced = false;
    let hidden = false;
    const spy = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => (hidden ? 'hidden' : 'visible'));
    await open(site, A.runThree[1]);
    hidden = true;
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    f.route.on.readRun = good({ run: step(4, { forms: at(4, 3, 2) }) });
    f.route.on.list = good({ ...A.runThree[1], run: step(4, { forms: at(4, 3, 2) }) });
    hidden = false;
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(boxes()).toEqual({ 'run-form-1': 'xxxx.', 'run-form-2': 'xxx..', 'run-form-3': 'xx...' });
    spy.mockRestore();
  });
});
