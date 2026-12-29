// @vitest-environment jsdom
//
// src/hooks/useHubPlans.monitoring.jsdom.test.jsx
//
// Monitoring in tabs, the screens — THE ONE FOLLOWED ROW THAT IS OPEN: when its panel is asked for and when it is not, what an answer
// brings back, how often a press can reach the server, and when the replay is asked for. The real service runs on the route's stand-in
// (plansHubKit.jsx) with the server's own answers (monitoringAnswers.json).

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ identity: null, route: null }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => r.identity }));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: (...args) => r.route.answer(...args) }));

import useHubPlans, { PLANS_REFOCUS_QUIET_MS, forgetHubPlansForTests } from './useHubPlans';
import { CUT, good, held, plansRoute, refused, settle } from '../components/CommandCenter/__fixtures__/plansHubKit';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { answers as ANSWERS, refusals as REFUSALS, worlds as WORLDS } from '../components/CommandCenter/__fixtures__/monitoringAnswers.json';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const route = plansRoute();
r.route = route;
const PRESS_ID = /^[\w-]{8,}$/;

/** The tab with one followed row, or with two. */
const tabOf = (name, over = {}) => good({ ...PLANS_ANSWERS.empty, rows: [{ ...WORLDS[name].row, ...over }], counts: { toChoose: 0, following: 1, max: 5 } });
const panelOf = (name) => good({ panel: WORLDS[name].panel });
const ROW = WORLDS.quiet.row;

let seen;
let roots;
function Probe() { seen = useHubPlans(); return null; }
async function open(on = {}) {
  route.reset({ list: tabOf('quiet'), readPanel: panelOf('quiet'), readReplay: good(WORLDS.quiet.replay), ...on });
  const root = createRoot(document.createElement('div'));
  act(() => { root.render(<Probe />); });
  roots.push(root);
  await settle();
  return { rerender: async () => { act(() => { root.render(<Probe />); }); await settle(); }, unmount: () => act(() => { root.unmount(); }) };
}
const press = async (what, ...args) => { act(() => { seen.monitoring[what](...args); }); await settle(); };
const openRow = (row = ROW) => press('open', row);
/** What the press came to: true or false, or 'out' while its answer is. */
const answer = async (op, more = {}) => { let out = 'out'; act(() => { seen.monitoring.answer({ op, ...more }).then((v) => { out = v; }); }); await settle(); return out; };
const bodies = () => route.named('panel').map((c) => c.body);
const comeBack = async () => { vi.setSystemTime(Date.now() + PLANS_REFOCUS_QUIET_MS); act(() => { window.dispatchEvent(new Event('focus')); }); await settle(); };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 31, 15, 0));
  forgetHubPlansForTests();
  r.identity = { resolved: true, uid: 'uid-A', authEpoch: 1 };
  roots = [];
});
afterEach(() => { for (const root of roots) act(() => { root.unmount(); }); vi.useRealTimers(); });

describe('opening a row', () => {
  it('nothing is asked for until a row is opened; then its panel, once, and nothing else', async () => {
    await open();
    expect([seen.monitor, route.calls.map((c) => c.name)]).toEqual([null, ['list']]);
    const wait = held(panelOf('quiet'));
    route.on.readPanel = wait;
    await openRow();
    expect([seen.monitor.id, seen.monitor.status, seen.monitor.panel]).toEqual(['plan-1', 'loading', null]);
    await wait.land();
    expect([seen.monitor.status, seen.monitor.panel.planId, seen.monitor.panel.check, seen.monitor.replay, seen.monitor.busy]).toEqual(['ready', 'plan-1', ROW.check, null, null]);
    expect(route.calls.map((c) => c.name)).toEqual(['list', 'readPanel']);
    // coming back to the app reads the tab, and the panel stands: the plan is in the same revision
    await comeBack();
    expect(route.calls.map((c) => c.name)).toEqual(['list', 'readPanel', 'list']);
  });
  // The list calls it as it is drawn (sections/MonitoringSection.jsx), and again with every read of the tab.
  it('as the player arrives a row opens by itself: not over one that is open, not once the player has closed one, and for the next player again', async () => {
    const view = await open();
    const ids = ['plan-1', 'plan-2'];
    await press('arrive', ROW, ids);
    expect([seen.monitor.id, seen.monitor.status, route.named('readPanel').length]).toEqual(['plan-1', 'ready', 1]);
    await press('arrive', { ...ROW, planId: 'plan-2' }, ids);
    expect([seen.monitor.id, route.named('readPanel').length]).toEqual(['plan-1', 1]);
    await press('close');
    await press('arrive', ROW, ids);
    expect([seen.monitor, route.named('readPanel').length]).toEqual([null, 1]);
    // What the player opens is theirs all the same.
    await openRow();
    expect(seen.monitor.id).toBe('plan-1');
    r.identity = { resolved: true, uid: 'uid-B', authEpoch: 1 };
    await view.rerender();
    expect(seen.monitor).toBeNull();
    await press('arrive', ROW, ids);
    expect([seen.monitor.id, route.named('readPanel').length]).toEqual(['plan-1', 3]);
  });
  it('the open plan left the list: as the player arrives it is let go and another opens in its place; once the player has closed one, it is let go and none does', async () => {
    const other = { ...ROW, planId: 'plan-2' };
    await open();
    await press('arrive', ROW, ['plan-1', 'plan-2']);
    route.on.readPanel = good({ panel: { ...WORLDS.quiet.panel, planId: 'plan-2' } });
    await press('arrive', other, ['plan-2']);
    expect([seen.monitor.id, seen.monitor.status]).toEqual(['plan-2', 'ready']);
    await press('close');
    await openRow(other);
    await press('arrive', ROW, ['plan-1']);
    expect(seen.monitor).toBeNull();
  });
  it('one row at a time, and an older answer is dropped: the row that was closed, and the one another took the place of', async () => {
    await open();
    const [first, second] = [held(panelOf('quiet')), held(good({ panel: { ...WORLDS.weeks.panel, planId: 'plan-2' } }))];
    route.on.readPanel = first;
    await openRow();
    route.on.readPanel = second;
    await openRow({ ...ROW, planId: 'plan-2' });
    await first.land();
    expect([seen.monitor.id, seen.monitor.status]).toEqual(['plan-2', 'loading']);
    await press('close');
    await second.land();
    expect(seen.monitor).toBeNull();
  });
  it('a plan to choose has none', async () => {
    await open();
    await openRow({ kind: 'choose', sessionId: 'form-1', symbol: 'PWR' });
    expect([seen.monitor, route.named('readPanel').length]).toEqual([null, 0]);
  });
  it('a read that fails says so, with the server\'s line, and Try again asks once more', async () => {
    await open({ readPanel: refused(500, { error: 'server_error', message: 'Something went wrong.' }) });
    await openRow();
    expect([seen.monitor.status, seen.monitor.error]).toEqual(['error', { network: false, message: 'Something went wrong.' }]);
    route.on.readPanel = CUT;
    await press('retry');
    expect([seen.monitor.status, seen.monitor.error]).toEqual(['error', { network: true, message: null }]);
    route.on.readPanel = panelOf('quiet');
    await press('retry');
    expect([seen.monitor.status, seen.monitor.error, route.named('readPanel').length]).toEqual(['ready', null, 3]);
    // with nothing wrong there is nothing to try again
    await press('retry');
    expect(route.named('readPanel')).toHaveLength(3);
  });
  it('a refusal that says the tab is not what it was has it read again; another does not', async () => {
    for (const [code, reads] of [['notice_needed', 2], ['plan_not_found', 2], ['rate_limited', 1]]) {
      forgetHubPlansForTests();
      await open({ readPanel: refused(code === 'plan_not_found' ? 404 : 403, { error: code, message: 'A line.' }) });
      await openRow();
      expect([code, route.named('list').length, seen.read.status]).toEqual([code, reads, 'ready']);
    }
  });
  it('the gate\'s own 404 takes the tab away, for good', async () => {
    const hub = await open({ readPanel: refused(404, { error: 'disabled' }) });
    await openRow();
    expect(seen.read.status).toBe('off');
    hub.unmount();
    await open();
    expect([seen.read.status, route.calls.length]).toEqual(['off', 0]);
  });
  it('another sign-in has no row open, not for one frame, and an answer asked for by the first changes nothing', async () => {
    const hub = await open();
    await openRow();
    const wait = held(good(ANSWERS.kept));
    route.on.panel = wait;
    await answer('keep');
    r.identity = { resolved: true, uid: 'uid-B', authEpoch: 1 };
    await hub.rerender();
    expect(seen.monitor).toBeNull();
    await wait.land();
    expect(seen.monitor).toBeNull();
  });
});

describe('the plan changed meanwhile', () => {
  it('a read of the tab with a newer revision has the panel read again, in place: what was open stays open', async () => {
    await open({ list: tabOf('before_due'), readPanel: panelOf('before_due') });
    await openRow(WORLDS.before_due.row);
    expect(seen.monitor.panel.check.code).toBe('not_checked');
    Object.assign(route.on, { list: tabOf('quiet'), readPanel: panelOf('quiet') });
    await comeBack();
    expect([seen.monitor.status, seen.monitor.panel.check.code, route.named('readPanel').length]).toEqual(['ready', 'quiet', 2]);
    // the same revision once more: nothing is asked for
    await comeBack();
    expect(route.named('readPanel')).toHaveLength(2);
  });
  it('when that read fails what was shown stands; and an older revision asks for nothing', async () => {
    await open({ list: tabOf('before_due'), readPanel: panelOf('before_due') });
    await openRow(WORLDS.before_due.row);
    Object.assign(route.on, { list: tabOf('quiet'), readPanel: CUT });
    await comeBack();
    expect([seen.monitor.status, seen.monitor.error, seen.monitor.panel.check.code]).toEqual(['ready', null, 'not_checked']);
    Object.assign(route.on, { list: tabOf('quiet', { rev: 0 }), readPanel: panelOf('quiet') });
    await comeBack();
    expect(route.named('readPanel')).toHaveLength(2);
  });
  it('a panel read on another market day is read again with the next read of the tab, in the same revision too: the server counts its days from the day it was asked', async () => {
    await open();
    await openRow();
    // Half past eleven that evening in New York, and an hour later.
    vi.setSystemTime(Date.UTC(2027, 0, 1, 4, 30));
    await comeBack();
    expect([seen.monitor.readOn, route.named('readPanel').length]).toEqual(['2026-12-31', 1]);
    vi.setSystemTime(Date.UTC(2027, 0, 1, 5, 30));
    await comeBack();
    expect([seen.monitor.readOn, seen.monitor.status, route.named('readPanel').length]).toEqual(['2027-01-01', 'ready', 2]);
    await comeBack();
    expect(route.named('readPanel')).toHaveLength(2);
    // The panel an answer brings is of the day it was sent.
    vi.setSystemTime(Date.UTC(2027, 0, 2, 15, 0));
    route.on.panel = good(ANSWERS.kept);
    await answer('keep');
    await comeBack();
    expect([seen.monitor.readOn, seen.monitor.done.op, route.named('readPanel').length]).toEqual(['2027-01-02', 'keep', 2]);
  });
  it('a read that was out when the player answered changes nothing, whether it lands before that answer or after it', async () => {
    const rev = ROW.rev + 1;
    for (const isFirst of [true, false]) {
      const hub = await open();
      await openRow();
      const [late, taken] = [held(good({ panel: { ...WORLDS.quiet.panel, rev } })), held(good({ ...ANSWERS.kept, panel: { ...ANSWERS.kept.panel, rev } }))];
      Object.assign(route.on, { list: tabOf('quiet', { rev }), readPanel: late, panel: taken });
      await comeBack();
      expect([route.named('readPanel').length, seen.monitor.panel.rev]).toEqual([2, ROW.rev]);
      await answer('keep');
      if (!isFirst) await taken.land();
      const was = seen.monitor;
      await late.land();
      expect([seen.monitor === was, was.busy], `${isFirst}`).toEqual([true, isFirst ? 'keep' : null]);
      if (isFirst) await taken.land();
      expect([seen.monitor.done.op, seen.monitor.panel.update.answers, seen.monitor.panel.rev], `${isFirst}`).toEqual(['keep', ['keep'], rev]);
      hub.unmount();
      forgetHubPlansForTests();
    }
  });
});

describe('a read that was out when the player pressed, and the press came to nothing', () => {
  it.each([
    ['refused', () => refused(400, { error: 'invalid_request', message: 'That did not work.' }), { network: false, message: 'That did not work.' }],
    ['cut', () => CUT, { network: true, message: null }],
  ])('%s: it takes neither that line away nor the panel the press was about', async (_, panel, line) => {
    const rev = ROW.rev + 1;
    await open({ panel: panel() });
    await openRow();
    const late = held(good({ panel: { ...WORLDS.quiet.panel, rev } }));
    Object.assign(route.on, { list: tabOf('quiet', { rev }), readPanel: late });
    await comeBack();
    await answer('keep');
    const was = seen.monitor;
    expect([route.named('readPanel').length, was.busy, was.error]).toEqual([2, null, line]);
    await late.land();
    expect(seen.monitor).toBe(was);
  });
});

describe('the player reads on', () => {
  it('what the last answer did, and why one was refused, is said no more; the panel stays, and with nothing to take away nothing changes', async () => {
    await open({ panel: good(ANSWERS.kept) });
    await openRow();
    const opened = seen.monitor;
    await press('heard');
    expect(seen.monitor).toBe(opened);
    await answer('keep');
    const { panel } = seen.monitor;
    await press('heard');
    expect([seen.monitor.done, seen.monitor.panel === panel, seen.monitor.status]).toEqual([null, true, 'ready']);
    route.on.panel = CUT;
    await answer('keep');
    expect(seen.monitor.error).toEqual({ network: true, message: null });
    await press('heard');
    expect([seen.monitor.error, seen.monitor.panel === panel]).toEqual([null, true]);
  });
  it('a refusal the player read on from does not come back with the plan as it is now; one that still stands does', async () => {
    const stale = { network: false, message: 'This plan changed since you opened it.' };
    for (const [refusal, line] of [[refused(404, { error: 'update_not_found' }), [true, null]], [refused(409, { error: 'plan_stale', message: stale.message }), [false, stale]]]) {
      for (const isHeard of [false, true]) {
        const hub = await open({ panel: refusal });
        await openRow();
        const now = held(panelOf('strained'));
        route.on.readPanel = now;
        await answer('keep');
        expect([seen.monitor.gone, seen.monitor.error]).toEqual(line);
        if (isHeard) await press('heard');
        await now.land();
        expect([seen.monitor.panel.check.code, seen.monitor.gone, seen.monitor.error], `${line[0]} ${isHeard}`).toEqual(['strained', ...(isHeard ? [false, null] : line)]);
        hub.unmount();
        forgetHubPlansForTests();
      }
    }
  });
});

describe('an answer', () => {
  it('Keep following: one request with the update it is about, and the panel as it is after it; the tab is not read again', async () => {
    await open({ panel: good(ANSWERS.kept) });
    await openRow();
    expect(await answer('keep')).toBe(true);
    expect(bodies()).toEqual([{ action: 'panel', op: 'keep', planId: 'plan-1', updateId: 'upd-2026-12-30' }]);
    expect([seen.monitor.done, seen.monitor.panel.update.answers, seen.monitor.busy, seen.monitor.error]).toEqual([{ op: 'keep', request: null, allowedFrom: null }, ['keep'], null, null]);
    expect(route.named('list')).toHaveLength(1);
  });
  it('one at a time: a second press while the first is out sends nothing', async () => {
    const wait = held(good(ANSWERS.marked));
    await open({ panel: wait });
    await openRow();
    expect(await answer('mark', { mark: 'useful' })).toBe('out');
    expect(seen.monitor.busy).toBe('mark');
    expect(await answer('keep')).toBe(false);
    await wait.land();
    expect([bodies().length, bodies()[0].mark, seen.monitor.busy, seen.monitor.panel.update.mark]).toEqual([1, 'useful', null, 'useful']);
  });
  it('Stop reads the revision just before and sends that one; then the tab is read again', async () => {
    await open({ panel: good(ANSWERS.stopped) });
    await openRow();
    route.on.readPanel = good({ panel: { ...WORLDS.quiet.panel, rev: 7 } });
    expect(await answer('stop')).toBe(true);
    expect(bodies()).toEqual([{ action: 'panel', op: 'stop', planId: 'plan-1', updateId: 'upd-2026-12-30', rev: 7 }]);
    expect([seen.monitor.panel.following, seen.monitor.done.op, route.calls.map((c) => c.name)]).toEqual([false, 'stop', ['list', 'readPanel', 'readPanel', 'panel', 'list']]);
  });
  it('Stop on a plan that has ended since sends nothing and shows it as it is', async () => {
    await open();
    await openRow();
    route.on.readPanel = panelOf('ended_test');
    expect(await answer('stop')).toBe(false);
    expect([bodies(), seen.monitor.panel.following, seen.monitor.done, route.named('list').length]).toEqual([[], false, null, 2]);
  });
  it('Stop whose read fails sends nothing and says so', async () => {
    await open();
    await openRow();
    route.on.readPanel = CUT;
    expect(await answer('stop')).toBe(false);
    expect([bodies(), seen.monitor.panel.following, seen.monitor.error]).toEqual([[], true, { network: true, message: null }]);
  });
  it('a plan that changed keeps the server\'s line, over the plan as it is now', async () => {
    await open({ panel: refused(409, { error: 'plan_stale', message: 'This plan changed since you opened it.' }) });
    await openRow();
    route.on.readPanel = panelOf('strained');
    expect(await answer('stop')).toBe(false);
    expect([seen.monitor.error, seen.monitor.panel.check.code, seen.monitor.done]).toEqual([{ network: false, message: 'This plan changed since you opened it.' }, 'strained', null]);
    expect(route.named('list')).toHaveLength(2);
  });
  // Both are read again after such a refusal: the plan for what it is now, the tab for its row. A row that comes first has the plan read once more.
  it.each([
    ['the plan, then the tab', ['plan', 'tab'], true],
    ['the tab, then the plan', ['tab', 'plan', 'more'], true],
    ['the tab, then the plan by the read it asked for', ['tab', 'more', 'plan'], true],
    ['the plan\'s read fails, then the tab', ['plan', 'tab', 'more'], false],
    ['the tab, then the plan\'s read fails', ['tab', 'plan', 'more'], false],
  ])('the line stands beside the plan as it is now, in whichever order those reads come: %s', async (_what, order, isRead) => {
    const rev = ROW.rev + 1;
    const line = { network: false, message: 'This plan changed since you opened it.' };
    const now = () => good({ panel: { ...WORLDS.strained.panel, rev } });
    await open({ panel: refused(409, { error: 'plan_stale', message: line.message }) });
    await openRow();
    const reads = { tab: held(tabOf('quiet', { rev })), plan: held(isRead ? now() : CUT), more: held(now()) };
    Object.assign(route.on, { list: reads.tab, readPanel: reads.plan });
    await answer('keep');
    expect([seen.monitor.error, route.named('list').length, route.named('readPanel').length]).toEqual([line, 2, 2]);
    route.on.readPanel = reads.more;
    for (const read of order) await reads[read].land();
    expect([seen.monitor.error, seen.monitor.panel.rev, route.named('readPanel').length]).toEqual([line, rev, order.length]);
    // A check after that is news again: the panel comes with it, and the line was of the one before.
    Object.assign(route.on, { list: tabOf('quiet', { rev: rev + 1 }), readPanel: good({ panel: { ...WORLDS.quiet.panel, rev: rev + 1 } }) });
    await comeBack();
    expect([seen.monitor.error, seen.monitor.panel.rev]).toEqual([null, rev + 1]);
  });
  // The row was left open over night, a check ran, and the player presses before the tab is read: the likeliest way to such a refusal.
  it('the panel is of the day before and the press of today: the line stands all the same', async () => {
    const rev = ROW.rev + 1;
    const line = { network: false, message: 'This plan changed since you opened it.' };
    await open({ panel: refused(409, { error: 'plan_stale', message: line.message }) });
    await openRow();
    vi.setSystemTime(Date.UTC(2027, 0, 4, 15, 0));
    const [tab, plan, more] = [tabOf('quiet', { rev }), ...['', ''].map(() => good({ panel: { ...WORLDS.strained.panel, rev } }))].map(held);
    Object.assign(route.on, { list: tab, readPanel: plan });
    await answer('keep');
    route.on.readPanel = more;
    for (const read of [tab, more, plan]) await read.land();
    expect([seen.monitor.error, seen.monitor.panel.rev, seen.monitor.readOn, route.named('readPanel').length]).toEqual([line, rev, '2027-01-04', 3]);
  });
  it.each([['the plan has changed', 409, 'plan_stale'], ['its update is gone', 404, 'update_not_found']])('%s, and it could not be read again: the panel of another day comes without that line', async (_what, status, error) => {
    const rev = ROW.rev + 5;
    await open({ panel: refused(status, { error, message: 'This plan changed since you opened it.' }) });
    await openRow();
    route.on.readPanel = CUT;
    await answer('keep');
    expect([seen.monitor.error !== null, seen.monitor.gone, seen.monitor.panel.rev]).toEqual([error === 'plan_stale', error === 'update_not_found', ROW.rev]);
    vi.setSystemTime(Date.UTC(2027, 0, 5, 15, 0));
    Object.assign(route.on, { list: tabOf('quiet', { rev }), readPanel: good({ panel: { ...WORLDS.quiet.panel, rev } }) });
    await comeBack();
    expect([seen.monitor.error, seen.monitor.gone, seen.monitor.panel.rev, seen.monitor.readOn]).toEqual([null, false, rev, '2027-01-05']);
  });
  it('another plan opened while the plan is read again after such a refusal is kept up to date as any other', async () => {
    const [other, rev] = [{ ...ROW, planId: 'plan-2' }, ROW.rev + 1];
    const both = (of) => good({ ...PLANS_ANSWERS.empty, rows: [ROW, { ...other, rev: of }], counts: { toChoose: 0, following: 2, max: 5 } });
    await open({ list: both(ROW.rev), panel: refused(404, { error: 'update_not_found' }) });
    await openRow();
    const wait = held(panelOf('quiet'));
    route.on.readPanel = wait;
    await answer('keep');
    route.on.readPanel = good({ panel: { ...WORLDS.quiet.panel, planId: 'plan-2' } });
    await openRow(other);
    Object.assign(route.on, { list: both(rev), readPanel: good({ panel: { ...WORLDS.quiet.panel, planId: 'plan-2', rev } }) });
    await comeBack();
    await wait.land();
    expect([seen.monitor.id, seen.monitor.panel.rev, seen.monitor.gone]).toEqual(['plan-2', rev, false]);
  });
  it('a check comes between the two reads of the plan: the newer one takes the older one\'s place, under the same line', async () => {
    const rev = ROW.rev + 1;
    const line = { network: false, message: 'This plan changed since you opened it.' };
    await open({ panel: refused(409, { error: 'plan_stale', message: line.message }) });
    await openRow();
    const [tab, older, newer] = [held(tabOf('quiet', { rev: rev + 1 })), held(good({ panel: { ...WORLDS.quiet.panel, rev } })), held(good({ panel: { ...WORLDS.strained.panel, rev: rev + 1 } }))];
    Object.assign(route.on, { list: tab, readPanel: older });
    await answer('keep');
    route.on.readPanel = newer;
    await tab.land();
    await older.land();
    expect([seen.monitor.panel.rev, seen.monitor.panel.check.code, seen.monitor.error]).toEqual([rev, 'quiet', line]);
    await newer.land();
    expect([seen.monitor.panel.rev, seen.monitor.panel.check.code, seen.monitor.error]).toEqual([rev + 1, 'strained', line]);
  });
  it('the same, and the newer one is here first: the older one changes nothing', async () => {
    const rev = ROW.rev + 1;
    const line = { network: false, message: 'This plan changed since you opened it.' };
    await open({ panel: refused(409, { error: 'plan_stale', message: line.message }) });
    await openRow();
    const [tab, older, newer] = [held(tabOf('quiet', { rev: rev + 1 })), held(good({ panel: { ...WORLDS.quiet.panel, rev } })), held(good({ panel: { ...WORLDS.strained.panel, rev: rev + 1 } }))];
    Object.assign(route.on, { list: tab, readPanel: older });
    await answer('keep');
    route.on.readPanel = newer;
    await tab.land();
    await newer.land();
    const was = seen.monitor;
    expect([was.panel.rev, was.panel.check.code, was.error]).toEqual([rev + 1, 'strained', line]);
    await older.land();
    expect(seen.monitor).toBe(was);
  });
  it('the second of the two reads brings the plan as it stands already: the replay the player opened in between stays open', async () => {
    const rev = ROW.rev + 1;
    const now = () => good({ panel: { ...WORLDS.quiet.panel, rev } });
    await open({ panel: refused(409, { error: 'plan_stale', message: 'This plan changed since you opened it.' }) });
    await openRow();
    const [tab, plan, more] = [held(tabOf('quiet', { rev })), held(now()), held(now())];
    Object.assign(route.on, { list: tab, readPanel: plan });
    await answer('keep');
    route.on.readPanel = more;
    await tab.land();
    await plan.land();
    await press('replay');
    const was = seen.monitor;
    expect([was.panel.rev, was.replay.status, route.named('readPanel').length]).toEqual([rev, 'ready', 3]);
    await more.land();
    expect(seen.monitor).toBe(was);
  });
  it('one of the two reads was asked for on the day before: the one of today counts, whichever comes first', async () => {
    const rev = ROW.rev + 1;
    const line = { network: false, message: 'This plan changed since you opened it.' };
    for (const isOldFirst of [true, false]) {
      vi.setSystemTime(Date.UTC(2026, 11, 31, 15, 0));
      const hub = await open({ panel: refused(409, { error: 'plan_stale', message: line.message }) });
      await openRow();
      const [older, newer] = [0, 1].map(() => held(good({ panel: { ...WORLDS.quiet.panel, rev } })));
      route.on.readPanel = older;
      await answer('keep');
      vi.setSystemTime(Date.UTC(2027, 0, 4, 15, 0));
      Object.assign(route.on, { list: tabOf('quiet', { rev }), readPanel: newer });
      await comeBack();
      expect([seen.monitor.panel.rev, seen.monitor.readOn, seen.monitor.error]).toEqual([ROW.rev, '2026-12-31', line]);
      for (const read of isOldFirst ? [older, newer] : [newer, older]) await read.land();
      expect([isOldFirst, seen.monitor.panel.rev, seen.monitor.readOn, seen.monitor.error]).toEqual([isOldFirst, rev, '2027-01-04', null]);
      hub.unmount();
      forgetHubPlansForTests();
    }
  });
  it('its update is gone and the plan is in the same revision: what is read again stands all the same', async () => {
    await open({ panel: refused(404, { error: 'update_not_found' }) });
    await openRow();
    route.on.readPanel = good({ panel: { ...WORLDS.strained.panel, rev: ROW.rev } });
    await answer('keep');
    expect([seen.monitor.gone, seen.monitor.panel.rev, seen.monitor.panel.check.code]).toEqual([true, ROW.rev, 'strained']);
  });
  it('pressed again before those reads come, and that press is cut: the first read is too old then, and the tab brings the plan up to date', async () => {
    const rev = ROW.rev + 1;
    await open({ panel: refused(409, { error: 'plan_stale', message: 'This plan changed since you opened it.' }) });
    await openRow();
    const [tab, plan] = [held(tabOf('quiet', { rev })), held(good({ panel: { ...WORLDS.strained.panel, rev } }))];
    Object.assign(route.on, { list: tab, readPanel: plan });
    await answer('keep');
    Object.assign(route.on, { panel: CUT, readPanel: good({ panel: { ...WORLDS.quiet.panel, rev } }) });
    await answer('keep');
    await tab.land();
    const was = seen.monitor;
    expect([was.panel.rev, was.panel.check.code, was.error]).toEqual([rev, 'quiet', null]);
    await plan.land();
    expect(seen.monitor).toBe(was);
  });
  it('an update that is gone says so, over the plan as it is now; the next answer takes that line away', async () => {
    await open({ panel: refused(404, { error: 'update_not_found' }) });
    await openRow();
    route.on.readPanel = panelOf('strained');
    expect(await answer('keep')).toBe(false);
    expect([seen.monitor.gone, seen.monitor.error, seen.monitor.panel.check.code, seen.read.status]).toEqual([true, null, 'strained', 'ready']);
    route.on.panel = good(ANSWERS.kept);
    await answer('keep');
    expect(seen.monitor.gone).toBe(false);
  });
  it('a refusal or a cut connection keeps the panel that was answered', async () => {
    await open({ panel: refused(400, { error: 'invalid_request', message: 'That did not work.' }) });
    await openRow();
    const was = seen.monitor.panel;
    await answer('keep');
    expect([seen.monitor.panel === was, seen.monitor.error, seen.monitor.busy]).toEqual([true, { network: false, message: 'That did not work.' }, null]);
    route.on.panel = CUT;
    await answer('keep');
    expect([seen.monitor.panel === was, seen.monitor.error]).toEqual([true, { network: true, message: null }]);
    expect(route.named('list')).toHaveLength(1);
  });
  it('the row closed while an answer is out: the answer opens nothing, and a plan that ended by it still has the tab read', async () => {
    const wait = held(good(ANSWERS.stopped));
    await open({ panel: wait });
    await openRow();
    await answer('stop');
    await press('close');
    await wait.land();
    expect([seen.monitor, route.named('list').length]).toEqual([null, 2]);
  });
});

describe('Check again: one press is one request', () => {
  it('the press has an id the server takes; once the update holds the answer, the next press is a new one', async () => {
    await open({ panel: good(ANSWERS.asked_already) });
    await openRow();
    await answer('again');
    await answer('again');
    const [one, two] = bodies();
    expect([PRESS_ID.test(one.requestId), one.requestId !== two.requestId, seen.monitor.done.request]).toEqual([true, true, 'open']);
    expect(one).toEqual({ action: 'panel', op: 'again', planId: 'plan-1', updateId: 'upd-2026-12-30', requestId: one.requestId });
  });
  it.each([
    ['no answer came', CUT],
    ['the server failed part way', refused(500, { error: 'server_error' })],
    ['a page nobody wrote', { status: 502, body: null }],
    ['taken, and the update does not hold it yet', good({ ...ANSWERS.asked, panel: { ...ANSWERS.asked.panel, update: { ...ANSWERS.asked.panel.update, answers: [] } } })],
    ['an answer that does not say what became of it', good({ panel: ANSWERS.asked.panel, done: { op: 'again' } })],
  ])('%s: the next press is that one again, with its id', async (_what, first) => {
    await open({ panel: first });
    await openRow();
    await answer('again');
    route.on.panel = good(ANSWERS.asked);
    await answer('again');
    await answer('again');
    const ids = bodies().map((b) => b.requestId);
    expect([ids[0] === ids[1], ids[1] === ids[2]]).toEqual([true, false]);
  });
  it('and the id outlives the row and the hub, but is never another update\'s, nor another player\'s', async () => {
    const hub = await open({ panel: CUT });
    await openRow();
    await answer('again');
    hub.unmount();
    await open({ panel: CUT });
    await openRow();
    await answer('again');
    const [again] = bodies();
    route.on.readPanel = panelOf('weeks');
    await openRow();
    await answer('again');
    expect(bodies()[1].requestId).not.toBe(again.requestId);
    expect(bodies()[1].updateId).toBe('upd-2027-01-25');
    r.identity = { resolved: true, uid: 'uid-B', authEpoch: 1 };
    await open({ panel: CUT });
    await openRow();
    await answer('again');
    expect(bodies()[0].requestId).not.toBe(again.requestId);
  });
  it('kept through the hub: the same id was sent the second time', async () => {
    const ids = [];
    for (let i = 0; i < 2; i += 1) {
      const hub = await open({ panel: CUT });
      await openRow();
      await answer('again');
      ids.push(bodies()[0].requestId);
      hub.unmount();
    }
    expect(ids[0]).toBe(ids[1]);
  });
  it('before any check there is no update to name, and a press that was taken is done with', async () => {
    await open({ list: tabOf('before_on'), readPanel: panelOf('before_on'), panel: good(ANSWERS.asked_before_any_check) });
    await openRow(WORLDS.before_on.row);
    await answer('again');
    await answer('again');
    const [one, two] = bodies();
    expect([Object.keys(one).sort(), one.requestId !== two.requestId]).toEqual([['action', 'op', 'planId', 'requestId'], true]);
  });
});

describe('the replay', () => {
  it('is asked for on its own button alone, once, and kept while the row is open', async () => {
    await open();
    await openRow();
    expect([seen.monitor.replay, route.named('readReplay').length]).toEqual([null, 0]);
    const wait = held(good(WORLDS.quiet.replay));
    route.on.readReplay = wait;
    await press('replay');
    await press('replay');
    expect(seen.monitor.replay).toEqual({ status: 'loading' });
    await wait.land();
    await press('replay');
    expect([seen.monitor.replay, route.named('readReplay').length]).toEqual([{ status: 'ready', replay: WORLDS.quiet.replay.patternReplay }, 1]);
    // an answer does not take it away
    route.on.panel = good(ANSWERS.kept);
    await answer('keep');
    expect(seen.monitor.replay.status).toBe('ready');
    await press('close');
    await openRow();
    expect(seen.monitor.replay).toBeNull();
  });
  it('only where the panel offers it', async () => {
    for (const name of ['before_off', 'no_family', 'ended_test', 'not_read']) {
      forgetHubPlansForTests();
      await open({ readPanel: panelOf(name) });
      await openRow();
      await press('replay');
      expect([name, seen.monitor.replay, route.named('readReplay').length]).toEqual([name, null, 0]);
    }
  });
  it('one that cannot be shown keeps its code and is not asked for again on its own; one that failed can be', async () => {
    await open({ readReplay: good(REFUSALS.not_computed_yet) });
    await openRow();
    await press('replay');
    expect(seen.monitor.replay).toEqual({ status: 'refused', code: 'not_computed_yet' });
    route.on.readReplay = CUT;
    await press('replay');
    expect(seen.monitor.replay).toEqual({ status: 'error' });
    route.on.readReplay = good(WORLDS.quiet.replay);
    await press('replay');
    expect(seen.monitor.replay.status).toBe('ready');
  });
  it('a panel read since is another night\'s: the replay asked for before it is dropped', async () => {
    await open({ list: tabOf('before_due'), readPanel: panelOf('before_due') });
    await openRow(WORLDS.before_due.row);
    const wait = held(good(WORLDS.quiet.replay));
    route.on.readReplay = wait;
    await press('replay');
    Object.assign(route.on, { list: tabOf('quiet'), readPanel: panelOf('quiet') });
    await comeBack();
    expect(seen.monitor.replay).toBeNull();
    await wait.land();
    expect(seen.monitor.replay).toBeNull();
  });
  it('the gate\'s 404 there takes the tab away too', async () => {
    await open({ readReplay: refused(404, { error: 'disabled' }) });
    await openRow();
    await press('replay');
    expect(seen.read.status).toBe('off');
  });
});
