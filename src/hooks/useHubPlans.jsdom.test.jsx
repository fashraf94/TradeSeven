// @vitest-environment jsdom
//
// src/hooks/useHubPlans.jsdom.test.jsx
//
// The Plans tab's one read: when it asks and when it does not, what it keeps when a read fails, who it never asks again, and the
// notice's acceptance (one at a time, applied at once, never undone by an older read). Session 2: a start, the run as the hub follows it,
// and one plan's page. The service is the one stand-in; the loop that moves a run has its own rows (hubPlansRun.test.js).

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ identity: null, reads: [], accepts: [], asks: [], charts: [] }));
/** Every other request, held until it is answered by hand. */
const held = vi.hoisted(() => (what) => (args) => new Promise((resolve) => { r.asks.push({ what, args, resolve }); }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => r.identity }));
vi.mock('../services/directionPlansService', async (importOriginal) => ({
  ...(await importOriginal()),
  readDirectionPlans: () => new Promise((resolve) => { r.reads.push(resolve); }),
  acceptPlansNotice: (args) => new Promise((resolve) => { r.accepts.push({ args, resolve }); }),
  startPlansRun: held('start'),
  advancePlansRun: held('advance'),
  readPlansRun: held('run'),
  readPlanToChoose: held('session'),
  // Kept apart from the others: the page's own rows are about the plan.
  readPlanChart: (args) => new Promise((resolve) => { r.charts.push({ args, resolve }); }),
  readFollowedPlan: held('plan'),
  followPlan: held('follow'),
  stopFollowingPlan: held('stop'),
}));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import useHubPlans, { PLANS_REFOCUS_QUIET_MS, forgetHubPlansForTests } from './useHubPlans';
import { plansViewOf } from '../services/directionPlansService';
import RUN_ANSWERS from '../components/CommandCenter/__fixtures__/plansRunAnswers.json';
import { PLANS_ANSWERS, PLANS_REQUESTS } from '../components/CommandCenter/__fixtures__/plansFixtures';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const ok = (body) => ({ ok: true, view: plansViewOf(body) });
const who = (uid, authEpoch = 1) => ({ resolved: true, uid, authEpoch });

let seen;
let roots;
let hidden;
let frames;
let noBook;
function Probe() { seen = useHubPlans({ noBook }); frames.push([r.identity?.uid ?? null, seen.read.status, seen.read.view]); return null; }
function mountProbe() {
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => { root.render(<Probe />); });
  const x = { rerender: () => act(() => { root.render(<Probe />); }), unmount: () => act(() => { root.unmount(); }) };
  roots.push(x);
  return x;
}
const land = async (i, out) => { await act(async () => { r.reads[i](out); await Promise.resolve(); }); };
const comeBack = () => act(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
const later = (ms) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(Date.UTC(2026, 11, 22, 15, 0));
  forgetHubPlansForTests();
  Object.assign(r, { identity: who('uid-A'), reads: [], accepts: [], asks: [], charts: [] });
  roots = [];
  hidden = false;
  frames = [];
  noBook = null;
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => (hidden ? 'hidden' : 'visible'));
});
afterEach(() => { for (const x of roots) x.unmount(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('when it asks', () => {
  it('once on mount; then only on a return to the app, once for the two events together; never on a clock', async () => {
    mountProbe();
    expect([seen.read.status, r.reads.length]).toEqual(['loading', 1]);
    await land(0, ok(PLANS_ANSWERS.empty));
    expect(seen.read.status).toBe('ready');
    act(() => { vi.advanceTimersByTime(3600_000); });
    expect(r.reads).toHaveLength(1);
    comeBack();
    expect(r.reads).toHaveLength(2);
    comeBack();
    expect(r.reads).toHaveLength(2);
    later(PLANS_REFOCUS_QUIET_MS);
    comeBack();
    expect(r.reads).toHaveLength(3);
  });

  it('nothing while the app is hidden, and one read on the return', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    later(60_000);
    hidden = true;
    comeBack();
    expect(r.reads).toHaveLength(1);
    hidden = false;
    comeBack();
    expect(r.reads).toHaveLength(2);
  });

  it('opened while the app is hidden: nothing until the return, then one read at once', async () => {
    hidden = true;
    mountProbe();
    expect([seen.read.status, r.reads.length]).toEqual(['loading', 0]);
    act(() => { seen.refresh(); });
    expect(r.reads).toHaveLength(0);
    hidden = false;
    comeBack();
    expect(r.reads).toHaveLength(1);
    await land(0, ok(PLANS_ANSWERS.empty));
    expect(seen.read.status).toBe('ready');
  });

  it('a read that falls due while hidden (the note taken just as the player looks away) is made on the return, however soon that is', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(2); });
    hidden = true;
    await act(async () => { r.accepts[0].resolve({ ok: true, notice: { version: 2 } }); await Promise.resolve(); await Promise.resolve(); });
    expect([seen.read.view.notice.accepted, r.reads.length]).toEqual([true, 1]);
    hidden = false;
    comeBack();
    expect(r.reads).toHaveLength(2);
  });

  it('nobody signed in, or a sign-in still being worked out: no read', () => {
    for (const identity of [null, { resolved: false, uid: 'uid-A', authEpoch: 1 }, { resolved: true, uid: null, authEpoch: 1 }]) {
      r.identity = identity;
      mountProbe();
      expect(seen.read.status).toBe('idle');
    }
    comeBack();
    expect(r.reads).toHaveLength(0);
  });

  it('its listeners go with it', async () => {
    const x = mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    x.unmount();
    later(60_000);
    comeBack();
    expect(r.reads).toHaveLength(1);
  });
});

describe('a 404 is settled: not asked again until the app is loaded again', () => {
  it('not on a return, not on Try again, not when the hub is opened again; a fresh load asks', async () => {
    const x = mountProbe();
    await land(0, PLANS_REQUESTS.notAdmitted);
    expect(seen.read).toEqual({ key: 'uid-A:1', status: 'off', view: null, error: null, endOf: null, landed: [] });
    later(60_000);
    comeBack();
    await act(async () => { await seen.refresh(); });
    x.unmount();
    mountProbe();
    expect(seen.read.status).toBe('off');
    r.identity = who('uid-A', 2);
    mountProbe();
    expect(seen.read.status).toBe('off');
    expect(r.reads).toHaveLength(1);
    // Another player on the same device is asked, and is not told no in the first one's place.
    r.identity = who('uid-B');
    mountProbe();
    expect([seen.read.status, r.reads.length]).toEqual(['loading', 2]);
    forgetHubPlansForTests();
    r.identity = who('uid-A');
    mountProbe();
    expect(r.reads).toHaveLength(3);
  });
});

describe('a 404, wherever it lands, is remembered', () => {
  it('to an older read while a newer one is out: settled, and the newer answer changes nothing', async () => {
    mountProbe();
    later(60_000);
    comeBack();
    await land(0, PLANS_REQUESTS.notAdmitted);
    expect(seen.read.status).toBe('off');
    await land(1, PLANS_REQUESTS.cut);
    expect(seen.read.status).toBe('off');
    later(60_000);
    comeBack();
    expect(r.reads).toHaveLength(2);
  });

  it('to a hub that has gone: the next one does not ask', async () => {
    mountProbe().unmount();
    await land(0, PLANS_REQUESTS.notAdmitted);
    mountProbe();
    expect([seen.read.status, r.reads.length]).toEqual(['off', 1]);
  });

  it.each([
    ['a return to the app', () => { later(60_000); comeBack(); }],
    ['Try again', () => act(() => { seen.refresh(); })],
    ['accepting', () => act(() => { seen.accept(2); })],
  ])('to a hub that has gone while a newer one is open: the open one takes it at its next step (%s), and nothing is sent', async (_what, step) => {
    mountProbe().unmount();
    mountProbe();
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    await land(0, PLANS_REQUESTS.notAdmitted);
    expect(seen.read.status).toBe('ready');
    step();
    expect([seen.read.status, seen.accepting.busy, r.reads.length, r.accepts.length]).toEqual(['off', false, 2, 0]);
    const { read } = seen;
    later(60_000);
    comeBack();
    expect(seen.read).toBe(read);
  });

  it('to the acceptance: the tab goes, and nothing is asked again', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(2); });
    await act(async () => { r.accepts[0].resolve({ ok: false, off: true }); await Promise.resolve(); await Promise.resolve(); });
    expect([seen.read.status, seen.accepting.busy, seen.accepting.error]).toEqual(['off', false, null]);
    later(60_000);
    comeBack();
    expect(r.reads).toHaveLength(1);
  });
});

describe('a read that fails', () => {
  it('the first: an error with no view, and the next return asks again', async () => {
    mountProbe();
    await land(0, PLANS_REQUESTS.cut);
    expect([seen.read.status, seen.read.view, seen.read.error]).toEqual(['error', null, { network: true, message: null }]);
    later(60_000);
    comeBack();
    await land(1, ok(PLANS_ANSWERS.empty));
    expect([seen.read.status, seen.read.error]).toEqual(['ready', null]);
  });

  it('a later one keeps the last good answer and says so; the next good one clears the line', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.boardFollowing));
    act(() => { seen.refresh(); });
    await land(1, PLANS_REQUESTS.error);
    expect([seen.read.status, seen.read.view.counts.following, seen.read.error]).toEqual(['ready', 2, { network: false, message: PLANS_REQUESTS.error.message }]);
    act(() => { seen.refresh(); });
    await land(2, ok(PLANS_ANSWERS.empty));
    expect([seen.read.view.counts.following, seen.read.error]).toEqual([0, null]);
  });

  it('Try again takes the line away while it asks, so a second failure is seen again', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    act(() => { seen.refresh(); });
    await land(1, PLANS_REQUESTS.error);
    expect(seen.read.error).not.toBeNull();
    act(() => { seen.refresh(); });
    expect([seen.read.status, seen.read.error]).toEqual(['ready', null]);
    await land(2, PLANS_REQUESTS.error);
    expect(seen.read.error).toEqual({ network: false, message: PLANS_REQUESTS.error.message });
  });

  it('a good answer counts though a newer read is out, and stays when that one is cut', async () => {
    mountProbe();
    later(60_000);
    comeBack();
    await land(0, ok(PLANS_ANSWERS.boardFollowing));
    expect([seen.read.status, seen.read.view.counts.following]).toEqual(['ready', 2]);
    await land(1, PLANS_REQUESTS.cut);
    expect([seen.read.status, seen.read.view.counts.following, seen.read.error.network]).toEqual(['ready', 2, true]);
  });

  it('an older failure says nothing while a newer read is out', async () => {
    mountProbe();
    later(60_000);
    comeBack();
    await land(0, PLANS_REQUESTS.cut);
    expect(seen.read.status).toBe('loading');
    await land(1, ok(PLANS_ANSWERS.empty));
    expect([seen.read.status, seen.read.error]).toEqual(['ready', null]);
  });

  it('an older answer never replaces a newer one', async () => {
    mountProbe();
    act(() => { seen.refresh(); });
    await land(1, ok(PLANS_ANSWERS.boardFollowing));
    await land(0, ok(PLANS_ANSWERS.empty));
    expect(seen.read.view.counts.following).toBe(2);
  });
});

describe('one owner\'s answer is never another\'s', () => {
  it('a change of owner drops the view at once, an answer still out for the last one is dropped, and the hub opened again draws its own at once', async () => {
    const x = mountProbe();
    await land(0, ok(PLANS_ANSWERS.boardFollowing));
    x.unmount();
    mountProbe();
    // The same owner: drawn at once from what is kept, and read again behind it.
    expect([seen.read.status, seen.read.view.counts.following, r.reads.length]).toEqual(['ready', 2, 2]);
    r.identity = who('uid-B');
    roots[1].rerender();
    expect([seen.read.status, seen.read.view, r.reads.length]).toEqual(['loading', null, 3]);
    await land(1, ok(PLANS_ANSWERS.boardFollowing));
    expect(seen.read.status).toBe('loading');
    await land(2, ok(PLANS_ANSWERS.noticeDue));
    expect(seen.read.view.notice.accepted).toBe(false);
  });
});

it('no frame, not even the first after a change of owner, holds the last one\'s answer', async () => {
  mountProbe();
  await land(0, ok(PLANS_ANSWERS.boardFollowing));
  frames = [];
  r.identity = who('uid-B');
  roots[0].rerender();
  expect(frames.length).toBeGreaterThan(0);
  expect(frames.filter(([, status, view]) => status !== 'loading' || view !== null)).toEqual([]);
});

it('a hub that has gone: its late answer neither replaces what a newer hub holds nor empties the next owner\'s', async () => {
  const x = mountProbe();
  await land(0, ok(PLANS_ANSWERS.noticeDue));
  act(() => { seen.refresh(); });
  x.unmount();
  const y = mountProbe();
  await land(2, ok(PLANS_ANSWERS.boardFollowing));
  await land(1, ok(PLANS_ANSWERS.noticeDue));
  y.unmount();
  const z = mountProbe();
  expect([seen.read.status, seen.read.view.counts.following]).toEqual(['ready', 2]);
  // The same with the owner changed in between.
  z.unmount();
  r.identity = who('uid-B');
  const b = mountProbe();
  await land(4, ok(PLANS_ANSWERS.boardFollowing));
  await land(3, ok(PLANS_ANSWERS.noticeDue));
  b.unmount();
  mountProbe();
  expect([seen.read.status, seen.read.view.counts.following]).toEqual(['ready', 2]);
});

it('"no book" is kept for this owner while the app is loaded: a hub opened again knows it at once; a book, or another owner, ends it', () => {
  noBook = true;
  mountProbe().unmount();
  noBook = null;
  mountProbe().unmount();
  expect(seen.hadNoBook).toBe(true);
  r.identity = who('uid-B');
  mountProbe().unmount();
  expect(seen.hadNoBook).toBe(false);
  r.identity = who('uid-A');
  noBook = false;
  mountProbe().unmount();
  noBook = null;
  mountProbe();
  expect(seen.hadNoBook).toBe(false);
  // Nobody signed in has none to keep.
  r.identity = null;
  noBook = true;
  mountProbe();
  expect(seen.hadNoBook).toBe(false);
});

it('an answer that lands after its owner signed out is not kept for anyone', async () => {
  mountProbe();
  r.identity = null;
  roots[0].rerender();
  expect(seen.read.status).toBe('idle');
  await land(0, ok(PLANS_ANSWERS.boardFollowing));
  expect(seen.read.status).toBe('idle');
  r.identity = who('uid-A');
  roots[0].rerender();
  expect([seen.read.status, seen.read.view]).toEqual(['loading', null]);
});

describe('accepting the notice', () => {
  const due = async () => { mountProbe(); await land(0, ok(PLANS_ANSWERS.noticeDue)); };
  const settle = async (i, out) => { await act(async () => { r.accepts[i].resolve(out); await Promise.resolve(); await Promise.resolve(); }); };

  it('sends the version shown, once; on the server\'s yes the note is accepted at once and the tab is read again', async () => {
    await due();
    act(() => { seen.accept(2); seen.accept(2); });
    expect(r.accepts.map((a) => a.args)).toEqual([{ version: 2 }]);
    expect(seen.accepting.busy).toBe(true);
    expect(seen.read.view.notice.accepted).toBe(false);
    await settle(0, { ok: true, notice: { version: 2 } });
    expect([seen.read.view.notice.accepted, seen.accepting, r.reads.length]).toEqual([true, { key: null, busy: false, error: null }, 2]);
    // The read behind it fails: the note stays accepted.
    await land(1, PLANS_REQUESTS.cut);
    expect([seen.read.status, seen.read.view.notice.accepted]).toEqual(['ready', true]);
  });

  it('a read asked for before the acceptance, answering after it, does not bring the note back', async () => {
    await due();
    act(() => { seen.refresh(); });
    act(() => { seen.accept(2); });
    await settle(0, { ok: true, notice: { version: 2 } });
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    expect(seen.read.view.notice.accepted).toBe(true);
  });

  it('a refusal says why, accepts nothing and reads again (a new note may be the reason); a cut connection only says so', async () => {
    await due();
    act(() => { seen.accept(2); });
    await settle(0, { ok: false, message: 'The note changed.' });
    expect([seen.accepting.busy, seen.accepting.error, seen.read.view.notice.accepted, r.reads.length]).toEqual([false, { network: false, message: 'The note changed.' }, false, 2]);
    act(() => { seen.accept(2); });
    expect(seen.accepting.error).toBeNull();
    await settle(1, { ok: false, network: true });
    expect([seen.accepting.error, seen.read.view.notice.accepted, r.reads.length]).toEqual([{ network: true, message: null }, false, 2]);
  });

  it('a hub opened again while it is out follows the same request: never a second one, and the yes is drawn there', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(2); });
    roots[0].unmount();
    mountProbe();
    expect([seen.accepting.busy, seen.read.view.notice.accepted]).toEqual([true, false]);
    act(() => { seen.accept(2); });
    expect(r.accepts).toHaveLength(1);
    await settle(0, { ok: true, notice: { version: 2 } });
    expect([seen.read.view.notice.accepted, seen.accepting.busy]).toEqual([true, false]);
    // The reads: the first hub's, the second's as it opened, and the second's after the yes. The hub that had gone asks for nothing.
    expect(r.reads).toHaveLength(3);
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    expect(seen.read.view.notice.accepted).toBe(true);
  });

  it('answered with no hub open: the next one starts with it accepted, and nothing was asked meanwhile', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(2); });
    roots[0].unmount();
    await settle(0, { ok: true, notice: { version: 2 } });
    expect(r.reads).toHaveLength(1);
    mountProbe();
    expect([seen.read.view.notice.accepted, seen.accepting.busy]).toEqual([true, false]);
  });

  it('a yes to one version never accepts another that came meanwhile', async () => {
    await due();
    act(() => { seen.accept(2); });
    act(() => { seen.refresh(); });
    await land(1, ok({ ...PLANS_ANSWERS.noticeDue, notice: { ...PLANS_ANSWERS.noticeDue.notice, version: 3 } }));
    await settle(0, { ok: true, notice: { version: 2 } });
    expect(seen.read.view.notice).toMatchObject({ version: 3, accepted: false });
  });

  it('an acceptance answered after the owner changed touches nothing of the next one', async () => {
    await due();
    act(() => { seen.accept(2); });
    r.identity = who('uid-B');
    roots[0].rerender();
    expect(seen.accepting).toEqual({ key: null, busy: false, error: null });
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    // The next owner is accepting their own as the first one's answer lands: theirs stays in flight, and nothing is read for the first.
    act(() => { seen.accept(2); });
    expect(r.accepts).toHaveLength(2);
    await settle(0, { ok: true, notice: { version: 2 } });
    expect([seen.read.view.notice.accepted, seen.accepting.busy, r.reads.length]).toEqual([false, true, 2]);
  });
});

// ── session 2 ────────────────────────────────────────────────────────────────

const asked = (what) => r.asks.filter((x) => x.what === what);
const names = () => r.asks.map((x) => x.what);
const settle = async () => { await act(async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); }); };
const answerTo = async (what, out, i = -1) => { asked(what).at(i).resolve(out); await settle(); };
const tick = async (ms) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const hide = (on) => { hidden = on; act(() => { document.dispatchEvent(new Event('visibilitychange')); if (!on) window.dispatchEvent(new Event('focus')); }); };
const RUN = PLANS_ANSWERS.runTwo[0].run;
const step = (over) => ({ ok: true, run: { ...RUN, ...over } });
const press = async (p = { text: 'Power for data centers' }) => { const out = {}; act(() => { out.done = seen.start(p); }); await settle(); return out; };
const REFUSED = RUN_ANSWERS.filter((x) => x.status !== 200 && x.n !== 25);
const refusal = ({ body }) => ({ ok: false, message: body.message, code: body.error, ...(body.run ? { run: body.run } : {}) });

describe('a start', () => {
  beforeEach(async () => { mountProbe(); await land(0, ok(PLANS_ANSWERS.empty)); });

  it('sends the words with an id of its own; its run is followed at once, and the whole tab is read once (the day\'s count changed)', async () => {
    seen.draft.current = { text: 'Power for data centers', offer: null };
    const out = await press();
    expect(asked('start').map((x) => x.args)).toEqual([{ requestId: expect.stringMatching(/^[\w-]{8,}$/), text: 'Power for data centers', offerId: null }]);
    expect(seen.starting).toMatchObject({ busy: true, error: null });
    // A second press while it is out sends nothing.
    await press();
    expect(asked('start')).toHaveLength(1);
    await answerTo('start', step({ state: 'reading', forms: [] }));
    expect(await out.done).toBe(true);
    expect([seen.starting.busy, seen.read.view.run.state, seen.draft.current, seen.cleared, r.reads.length, names()]).toEqual([false, 'reading', { text: '', offer: null }, 1, 2, ['start', 'advance']]);
    expect(asked('advance')[0].args).toEqual({ runId: RUN.runId });
    // Nor does one while the run is in flight.
    await press();
    expect(asked('start')).toHaveLength(1);
  });

  it.each([['the connection cut', PLANS_REQUESTS.cut], ['the server failing part way', { ok: false, message: 'x', code: 'server_error', unsure: true }]])('%s: the same words sent again are the same press, with its id; other words are another', async (_what, cut) => {
    seen.draft.current = { text: 'Power for data centers', offer: null };
    const out = await press();
    await answerTo('start', cut);
    expect(await out.done).toBe(false);
    expect([seen.starting.busy, seen.starting.error.unanswered, seen.draft.current.text, seen.cleared]).toEqual([false, true, 'Power for data centers', 0]);
    await press();
    await answerTo('start', cut);
    await press({ text: 'Clean water' });
    await answerTo('start', cut);
    await press({ text: 'Clean water', offerId: 'offer-water' });
    const ids = asked('start').map((x) => x.args.requestId);
    expect(ids[1]).toBe(ids[0]);
    expect(new Set(ids).size).toBe(3);
  });

  it('a retry that the server had taken after all is answered with that run, and followed', async () => {
    await press();
    await answerTo('start', PLANS_REQUESTS.cut);
    await press();
    await answerTo('start', { ...step({}), replay: true });
    expect([seen.read.view.run.runId, seen.starting.error, asked('advance').length]).toEqual([RUN.runId, null, 1]);
  });

  it('a cut start whose run the next read of the tab finds: the line goes, the run is followed', async () => {
    await press();
    await answerTo('start', PLANS_REQUESTS.cut);
    act(() => { seen.refresh(); });
    await land(1, ok(PLANS_ANSWERS.runTwo[0]));
    expect([seen.starting.error, asked('advance').length]).toEqual([null, 1]);
  });

  // The words are the draft's here, as the box keeps them.
  const typed = async (text = 'Power for data centers') => { seen.draft.current = { text, offer: null }; await press({ text }); await answerTo('start', PLANS_REQUESTS.cut); };
  const ids = () => asked('start').map((x) => x.args.requestId);
  const found = async (view, i = 1) => { act(() => { seen.refresh(); }); await land(i, ok(view)); };

  it.each([['in flight', PLANS_ANSWERS.runTwo[0]], ['over already', PLANS_ANSWERS.runDone]])('a cut start the server had taken, its run found %s: the words are gone, and the next press is a new one', async (_what, view) => {
    await typed();
    await found(view);
    expect([seen.starting.error, seen.draft.current.text, seen.cleared]).toEqual([null, '', 1]);
    if (asked('advance').length) await answerTo('advance', { ok: true, run: PLANS_ANSWERS.runDone.run });
    await press();
    expect(new Set(ids()).size).toBe(2);
  });

  it('words changed since the press are the player\'s own, and stay', async () => {
    await typed();
    seen.draft.current = { text: 'Busier ports', offer: null };
    await found(PLANS_ANSWERS.runTwo[0]);
    expect([seen.draft.current.text, seen.cleared]).toEqual(['Busier ports', 0]);
  });

  it.each([
    ['another run, from other words', { ...PLANS_ANSWERS.runDone, run: { ...PLANS_ANSWERS.runDone.run, direction: 'Busier ports' } }, 1],
    ['no run at all', PLANS_ANSWERS.empty, 1],
  ])('a cut start, and the tab holds %s: it was not taken as far as anyone can tell, so its words and its id stay', async (_what, view) => {
    await typed();
    await found(view);
    expect([seen.draft.current.text, seen.cleared]).toEqual(['Power for data centers', 0]);
    await press();
    expect(new Set(ids()).size).toBe(1);
  });

  it('the same words as a run that was there before the press prove nothing', async () => {
    await found(PLANS_ANSWERS.runDone);
    await typed();
    await found(PLANS_ANSWERS.runDone, 2);
    await press();
    expect([seen.draft.current.text, new Set(ids()).size]).toEqual(['Power for data centers', 1]);
  });

  it('too many requests, on the retry of a cut press: the id is kept, since the first may have been taken', async () => {
    await typed();
    await press();
    await answerTo('start', { ok: false, message: 'Wait a moment.', code: 'rate_limited', waitMs: 5000 });
    await press();
    expect([ids().length, new Set(ids()).size]).toEqual([3, 1]);
  });

  it('"still working on your last direction" goes too when the tab\'s own read finds that run over', async () => {
    await press();
    await answerTo('start', refusal(RUN_ANSWERS[2]));
    expect(seen.starting.error.inFlight).toBe(true);
    await land(1, ok({ ...PLANS_ANSWERS.runDone, run: { ...PLANS_ANSWERS.runDone.run, runId: RUN_ANSWERS[2].body.run.runId, movedAt: 'z' } }));
    expect([seen.read.view.run.state, seen.starting.error]).toEqual(['done', null]);
  });

  it.each(REFUSED.map((x) => [x.n, x.title, x]))('refused, answer %i (%s): its line; the next press is a new one', async (n, _title, x) => {
    await press();
    await answerTo('start', refusal(x));
    expect([seen.starting.busy, seen.starting.error.message, seen.starting.error.unanswered]).toEqual([false, x.body.message, false]);
    // A second start in flight names the run to follow.
    expect([seen.read.view.run?.runId ?? null, asked('advance').length]).toEqual(n === 3 ? [x.body.run.runId, 1] : [null, 0]);
    // The numbers may have changed for all but words the server could not use.
    expect(r.reads).toHaveLength(['invalid_request'].includes(x.body.error) ? 1 : 2);
    if (n === 3) return;
    await press();
    const ids = asked('start').map((y) => y.args.requestId);
    expect(ids[1]).not.toBe(ids[0]);
  });

  it('"still working on your last direction" goes when that run ends', async () => {
    const three = RUN_ANSWERS[2];
    await press();
    await answerTo('start', refusal(three));
    expect(seen.starting.error.inFlight).toBe(true);
    await answerTo('advance', { ok: true, run: { ...three.body.run, state: 'done', movedAt: 'later' } });
    expect(seen.starting.error).toBeNull();
  });

  it('a hub opened again while it is out follows the same request, and draws its run', async () => {
    await press();
    roots[0].unmount();
    mountProbe();
    expect([seen.starting.busy, asked('start').length]).toEqual([true, 1]);
    await press();
    expect(asked('start')).toHaveLength(1);
    await answerTo('start', step({}));
    expect([seen.starting.busy, seen.read.view.run.runId, asked('advance').length]).toEqual([false, RUN.runId, 1]);
  });

  it('the gate\'s 404 closes the tab for good', async () => {
    await press();
    await answerTo('start', PLANS_REQUESTS.notAdmitted);
    expect(seen.read.status).toBe('off');
    await press();
    expect(asked('start')).toHaveLength(1);
  });
});

describe('the run, as the hub follows it', () => {
  const openPlan = async () => {
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[0]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
  };

  it('is moved from the first read that holds one, and each answer is drawn', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    expect([names(), seen.run.working]).toEqual([['advance'], true]);
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    expect(seen.read.view.run).toEqual({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' });
    expect([names(), r.reads.length]).toEqual([['advance', 'advance'], 1]);
  });

  it('when it ends the whole tab is read once, and only that read says its plans are on the board', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runThree[4]));
    await answerTo('advance', { ok: true, run: PLANS_ANSWERS.runDone.run });
    expect([seen.read.view.run.state, seen.read.endOf, seen.run.working, r.reads.length]).toEqual(['done', null, false, 2]);
    await land(1, ok(PLANS_ANSWERS.runDone));
    await tick(120_000);
    expect([seen.read.endOf, seen.read.view.rows.length, names(), r.reads.length]).toEqual([RUN.runId, 3, ['advance'], 2]);
  });

  it('while an advance is out it is read every five seconds; nothing while the app is hidden; on the return one read of the run, never of the tab', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await tick(5_000);
    expect(names()).toEqual(['advance', 'run']);
    await answerTo('run', step(PLANS_ANSWERS.runTwo[2].run));
    expect([seen.read.view.run.forms[0].parts.filter((p) => p.state === 'filled').length, seen.run.jump]).toEqual([2, 0]);
    hide(true);
    await tick(300_000);
    expect(names()).toEqual(['advance', 'run']);
    hide(false);
    await settle();
    expect([names(), r.reads.length]).toEqual([['advance', 'run', 'run'], 1]);
    await answerTo('run', step(PLANS_ANSWERS.runTwo[4].run));
    // The return is counted, as it comes and as its read lands, so the screen draws the run where it is and plays nothing back.
    expect([seen.run.jump, names()]).toEqual([2, ['advance', 'run', 'run']]);
  });

  it('come back, and the advance that was out lands before the read of the return: still nothing is played back', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    hide(true);
    hide(false);
    await settle();
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    expect([seen.read.view.run.movedAt, seen.run.jump]).toEqual(['m3', 2]);
  });

  it('what a read of the whole tab brings on the return is drawn at once too', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    await press();
    hide(true);
    await answerTo('start', step({}));
    hide(false);
    await settle();
    // One read, though the browser says twice that the app is back; it is the one that moves the run.
    expect([names(), r.reads.length]).toEqual([['start'], 2]);
    const { jump } = seen.run;
    await land(1, ok({ ...PLANS_ANSWERS.runTwo[3], run: { ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'z' } }));
    expect([seen.read.view.run.movedAt, seen.run.jump, names()]).toEqual(['z', jump + 1, ['start', 'advance']]);
  });

  it('cut, and then a read of the tab finds the run over: its line goes with it', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', PLANS_REQUESTS.cut);
    expect(seen.run.error.network).toBe(true);
    // As after a Follow: the whole tab, not the run alone.
    later(60_000);
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[0]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    await land(1, ok(PLANS_ANSWERS.runDone));
    expect([seen.read.view.run.state, seen.run.error]).toEqual(['done', null]);
  });

  it('the tab\'s first read lands while the app is hidden: on the return the run is read once, and moved from there', async () => {
    mountProbe();
    hide(true);
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await tick(60_000);
    expect([seen.read.view.run.state, names()]).toEqual(['filling', []]);
    hide(false);
    await settle();
    expect([names(), r.reads.length]).toEqual([['run'], 1]);
    await answerTo('run', step(PLANS_ANSWERS.runTwo[2].run));
    expect([names(), seen.run.working]).toEqual([['run', 'advance'], true]);
  });

  it('a start answered while the app was hidden, and the read owed on the return fails: the run is moved all the same', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    await press();
    hide(true);
    await answerTo('start', step({}));
    hide(false);
    await settle();
    await land(1, PLANS_REQUESTS.cut);
    expect(names()).toEqual(['start', 'run']);
    const { jump } = seen.run;
    await answerTo('run', step({}));
    // It is the read of the return now: nothing of it is played.
    expect([names(), seen.run.jump]).toEqual([['start', 'run', 'advance'], jump + 1]);
  });

  it('the read owed on the return fails while an advance is still out: the run is read then, and every five seconds again', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await openPlan();
    act(() => { seen.follow(); });
    hide(true);
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    hide(false);
    await settle();
    expect([names().filter((x) => x === 'run').length, r.reads.length]).toEqual([0, 2]);
    await land(1, { ok: false, message: 'Something went wrong with the research.' });
    expect(names().filter((x) => x === 'run')).toHaveLength(1);
    await answerTo('run', step({}));
    await tick(5_000);
    expect([names().filter((x) => x === 'run').length, asked('advance').length]).toEqual([2, 1]);
  });

  it('back in the app, the run\'s own requests are cut before the tab\'s read lands: the run stays stopped, and says so', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await openPlan();
    act(() => { seen.follow(); });
    hide(true);
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    hide(false);
    await settle();
    await answerTo('advance', PLANS_REQUESTS.cut);
    await answerTo('run', PLANS_REQUESTS.cut);
    expect(seen.run.error?.network).toBe(true);
    await land(1, ok(PLANS_ANSWERS.runTwo[1]));
    const before = names().length;
    await tick(60_000);
    expect([seen.run.error?.network, names().length - before]).toEqual([true, 0]);
  });

  it('the run stopped by a failure keeps its line when the tab is read; the line goes when the tab holds no run any more', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', PLANS_REQUESTS.cut);
    for (const [i, view, kept] of [[1, PLANS_ANSWERS.runTwo[1], true], [2, PLANS_ANSWERS.empty, false]]) {
      await openPlan();
      act(() => { seen.follow(); });
      await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
      await land(i, ok(view));
      expect([seen.run.error?.network ?? null, names().filter((x) => x === 'advance').length]).toEqual([kept ? true : null, 1]);
    }
  });

  it('a focus while the newest read of the tab is still out asks nothing, though an older one has come back', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', { ...step(PLANS_ANSWERS.runTwo[1].run), busy: true });
    roots[0].unmount();
    mountProbe();
    await openPlan();
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    expect(r.reads).toHaveLength(3);
    await land(1, PLANS_REQUESTS.cut);
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(names().filter((x) => x === 'run')).toHaveLength(0);
  });

  it('the hub opened again between two advances, and its own read fails: the run is moved all the same', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', { ...step(PLANS_ANSWERS.runTwo[1].run), busy: true });
    roots[0].unmount();
    mountProbe();
    await land(1, PLANS_REQUESTS.cut);
    expect(names()).toEqual(['advance', 'run']);
    await answerTo('run', step(PLANS_ANSWERS.runTwo[1].run));
    await tick(4_900);
    expect(names()).toEqual(['advance', 'run']);
    await tick(200);
    expect(names()).toEqual(['advance', 'run', 'advance']);
  });

  it('signed out and in again while an advance is out: it is followed, never doubled', async () => {
    const x = mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    r.identity = { ...who('uid-A'), authEpoch: 9 };
    x.rerender();
    await land(1, ok(PLANS_ANSWERS.runTwo[1]));
    expect(names()).toEqual(['advance']);
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    expect([seen.read.view.run.movedAt, names()]).toEqual(['m3', ['advance', 'advance']]);
  });

  it('a late advance of the run before never takes the place of the new one in what is kept', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await tick(5_000);
    await answerTo('run', { ok: true, run: PLANS_ANSWERS.runDone.run });
    await press();
    await answerTo('start', step({ runId: 'run-new' }));
    await answerTo('advance', { ok: true, run: PLANS_ANSWERS.runDone.run }, 0);
    roots[0].unmount();
    mountProbe();
    expect(seen.read.view.run.runId).toBe('run-new');
  });

  it('a focus alone, with the app in view all along, asks nothing: nothing was missed', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    later(60_000);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([names(), r.reads.length]).toEqual([['advance'], 1]);
  });

  it('cut: the last state stays with a line; Try again reads the run, and goes on', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', PLANS_REQUESTS.cut);
    await tick(300_000);
    // as the server sent it: the contract's run names neither where it started nor how it ended, and the reader says none of both
    const asSent = { ...PLANS_ANSWERS.runTwo[1].run, startedFrom: null, ending: null };
    expect([seen.run, seen.read.view.run, names(), r.reads.length]).toEqual([expect.objectContaining({ working: false, error: { network: true, message: null } }), asSent, ['advance'], 1]);
    act(() => { seen.refresh(); });
    await settle();
    expect([seen.run.error, names(), r.reads.length]).toEqual([null, ['advance', 'run'], 1]);
    await answerTo('run', step(PLANS_ANSWERS.runTwo[2].run));
    expect(names()).toEqual(['advance', 'run', 'advance']);
  });

  it.each(['run_not_found', 'notice_needed'])('%s: its line, and one read of the tab to explain it', async (code) => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    await answerTo('advance', { ok: false, message: 'That is not possible right now.', code });
    expect([seen.run.error.message, r.reads.length]).toEqual(['That is not possible right now.', 2]);
    await land(1, ok(PLANS_ANSWERS.empty));
    await tick(60_000);
    expect([seen.read.view.run, names()]).toEqual([null, ['advance']]);
  });

  it('it goes on when the hub is opened again: the advance still out is followed, never doubled, and its answer drawn', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    roots[0].unmount();
    mountProbe();
    await land(1, ok(PLANS_ANSWERS.runTwo[1]));
    expect(names()).toEqual(['advance']);
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    expect([seen.read.view.run.movedAt, names()]).toEqual(['m3', ['advance', 'advance']]);
  });

  it('answered with no hub open: the next one starts from it, before its own read', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    roots[0].unmount();
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    await tick(60_000);
    expect(names()).toEqual(['advance']);
    mountProbe();
    expect(seen.read.view.run.movedAt).toBe('m3');
  });

  it('another owner finds neither the words nor what was picked on the board', async () => {
    const x = mountProbe();
    await land(0, ok(PLANS_ANSWERS.boardBoth));
    seen.draft.current = { text: 'Clean water', offer: null };
    seen.board.current = { half: 'followed', sort: 'risk' };
    r.identity = who('uid-B');
    x.rerender();
    expect([seen.draft.current, seen.board.current]).toEqual([{ text: '', offer: null }, null]);
  });

  it('another owner never sees it, and their hub moves nothing of it', async () => {
    const x = mountProbe();
    await land(0, ok(PLANS_ANSWERS.runTwo[1]));
    r.identity = who('uid-B');
    x.rerender();
    await answerTo('advance', step({ ...PLANS_ANSWERS.runTwo[3].run, movedAt: 'm3' }));
    expect([seen.read.view, seen.run, names()]).toEqual([null, { key: null, working: false, waits: false, error: null, jump: 0 }, ['advance']]);
  });

  it('a read of the tab already out when a run is started never puts the old run back', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    act(() => { seen.refresh(); });
    await press();
    await answerTo('start', step({ runId: 'run-new' }));
    await land(1, ok(PLANS_ANSWERS.runDone));
    expect([seen.read.view.run.runId, asked('advance').at(-1).args.runId]).toEqual(['run-new', 'run-new']);
  });
});

describe('a plan that finishes goes to the board at once', () => {
  const [first] = PLANS_ANSWERS.runThree;
  /** The run with so many parts filled in each of its three plans; and a read of the tab that holds it, with the rows of those finished. */
  const at = (movedAt, ...filled) => ({
    ...first.run,
    movedAt,
    forms: first.run.forms.map((form, i) => ({ ...form, state: filled[i] === 5 ? 'finished' : 'running', parts: form.parts.map((p, k) => ({ ...p, state: k < filled[i] ? 'filled' : 'not_verified' })) })),
  });
  const tab = (run, rows = run.forms.filter((form) => form.state === 'finished').map((form) => form.sessionId)) => ok({
    ...first, run, rows: PLANS_ANSWERS.runDone.rows.filter((row) => rows.includes(row.sessionId)), counts: { toChoose: rows.length, following: 0, max: 5 },
  });
  const rows = () => seen.read.view.rows.map((row) => row.sessionId);
  const openOn = async (run) => { mountProbe(); await land(0, tab(run)); };

  it('one read of the whole tab as each finishes, whatever the others do; none for a step that finishes nothing; and the end has its own', async () => {
    await openOn(at('m1', 4, 1, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 2, 0) });
    expect([r.reads.length, seen.read.view.run.state, rows()]).toEqual([2, 'filling', []]);
    await land(1, tab(at('m2', 5, 2, 0)));
    expect([rows(), seen.read.landed]).toEqual([['run-form-1'], ['run-form-1']]);
    await answerTo('advance', { ok: true, run: at('m3', 5, 4, 2) });
    expect(r.reads).toHaveLength(2);
    await answerTo('advance', { ok: true, run: at('m4', 5, 5, 4) });
    expect(r.reads).toHaveLength(3);
    await land(2, tab(at('m4', 5, 5, 4)));
    // The last one finishes with the run: one read for the two.
    await answerTo('advance', { ok: true, run: { ...PLANS_ANSWERS.runDone.run, movedAt: 'm5' } });
    expect([rows(), r.reads.length]).toEqual([['run-form-1', 'run-form-2'], 4]);
    await land(3, ok(PLANS_ANSWERS.runDone));
    await tick(120_000);
    expect([rows().length, r.reads.length, names()]).toEqual([3, 4, ['advance', 'advance', 'advance', 'advance']]);
  });

  it('also when a light read says so, while the slowest is still out; the same state read again asks for nothing more', async () => {
    await openOn(at('m1', 4, 1, 0));
    await tick(5_000);
    await answerTo('run', { ok: true, run: at('m2', 5, 1, 0) });
    expect([names(), r.reads.length]).toEqual([['advance', 'run'], 2]);
    for (let i = 0; i < 3; i += 1) {
      await tick(5_000);
      await answerTo('run', { ok: true, run: at('m2', 5, 1, 0) });
    }
    expect([names().filter((x) => x === 'run').length, r.reads.length]).toEqual([4, 2]);
    // Two that finish while that read is out: it was not asked with the second, so there is one more.
    await tick(5_000);
    await answerTo('run', { ok: true, run: at('m3', 5, 5, 0) });
    expect(r.reads).toHaveLength(3);
  });

  it('a row the server never sends is asked for once, not on every answer, and its plan stays in the run', async () => {
    await openOn(at('m1', 4, 1, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 1, 0) });
    await land(1, tab(at('m2', 5, 1, 0), []));
    for (const [movedAt, n] of [['m3', 2], ['m4', 3], ['m5', 4]]) await answerTo('advance', { ok: true, run: at(movedAt, 5, n, 0) });
    expect([r.reads.length, seen.read.landed]).toEqual([2, []]);
  });

  it('that read fails: the line, the run goes on, and it is asked for again at the run\'s next move, not before', async () => {
    await openOn(at('m1', 4, 1, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 1, 0) });
    await land(1, { ok: false, message: 'Something went wrong with the research.' });
    expect([seen.read.error.message, rows(), asked('advance').length]).toEqual(['Something went wrong with the research.', [], 2]);
    // The run is moving, so nothing more is asked for it.
    expect(names().filter((x) => x === 'run')).toHaveLength(0);
    await tick(5_000);
    await answerTo('run', { ok: true, run: at('m2', 5, 1, 0) });
    expect(r.reads).toHaveLength(2);
    await answerTo('advance', { ok: true, run: at('m3', 5, 2, 0) });
    expect(r.reads).toHaveLength(3);
    await land(2, tab(at('m3', 5, 2, 0)));
    expect([seen.read.error, rows()]).toEqual([null, ['run-form-1']]);
  });

  it('while the app is hidden nothing is asked; on the return the whole tab once, and not the run as well', async () => {
    await openOn(at('m1', 4, 1, 0));
    hide(true);
    await answerTo('advance', { ok: true, run: at('m2', 5, 1, 0) });
    await tick(300_000);
    expect([names(), r.reads.length]).toEqual([['advance'], 1]);
    hide(false);
    await settle();
    expect([names(), r.reads.length]).toEqual([['advance'], 2]);
    await land(1, tab(at('m2', 5, 1, 0)));
    expect([rows(), names(), r.reads.length]).toEqual([['run-form-1'], ['advance', 'advance'], 2]);
  });

  it('a plan that finished as the player looked away, with an advance still out: what comes after the return is played, not taken as missed', async () => {
    await openOn(at('m1', 4, 1, 0));
    await tick(5_000);
    hide(true);
    await answerTo('run', { ok: true, run: at('m2', 5, 1, 0) });
    hide(false);
    await settle();
    await land(1, tab(at('m2', 5, 1, 0)));
    const { jump } = seen.run;
    await answerTo('advance', { ok: true, run: at('m3', 5, 3, 0) });
    expect([seen.read.view.run.movedAt, seen.run.jump]).toEqual(['m3', jump]);
  });

  it('a refused start that names a run with a finished plan: one read, not two', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.empty));
    await press();
    await answerTo('start', { ok: false, message: 'Your agents are still working on your last direction.', code: 'run_in_flight', run: at('m2', 5, 1, 0) });
    expect([r.reads.length, seen.starting.error.inFlight]).toEqual([2, true]);
  });

  it('once on the board it is off the run for good: also when its row leaves the list, and when the hub is opened again; another owner starts with none', async () => {
    await openOn(at('m1', 5, 1, 0));
    expect(seen.read.landed).toEqual(['run-form-1']);
    // Away for a while, and its row has gone by then.
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[0]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [] } });
    await land(1, tab(at('m1', 5, 1, 0), []));
    expect([rows(), seen.read.landed]).toEqual([[], ['run-form-1']]);
    roots[0].unmount();
    mountProbe();
    expect(seen.read.landed).toEqual(['run-form-1']);
    r.identity = who('uid-B');
    roots[1].rerender();
    await land(3, ok(PLANS_ANSWERS.empty));
    expect(seen.read.landed).toEqual([]);
  });

  it('two reads of the tab served in the other order: the one that was served before the first plan landed changes nothing', async () => {
    await openOn(at('m1', 4, 4, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 4, 0) });
    await answerTo('advance', { ok: true, run: at('m3', 5, 5, 0) });
    expect(r.reads).toHaveLength(3);
    await land(1, tab(at('m3', 5, 5, 0)));
    await land(2, tab(at('m2', 5, 4, 0)));
    expect([rows(), seen.read.view.run.movedAt, seen.read.landed]).toEqual([['run-form-1', 'run-form-2'], 'm3', ['run-form-1', 'run-form-2']]);
    // A later one counts again, with one plan fewer on the list.
    await answerTo('advance', { ok: true, run: at('m4', 5, 5, 5) });
    await land(3, tab(at('m4', 5, 5, 5), ['run-form-2', 'run-form-3']));
    expect(rows()).toEqual(['run-form-2', 'run-form-3']);
  });

  it('the last plan finishes while the server reads the tab, which reads the rows before the run: "done", and no row for it yet. It stays in the run, and the tab is read once more', async () => {
    await openOn(at('m1', 5, 4, 4));
    await tick(5_000);
    await answerTo('run', { ok: true, run: at('m2', 5, 5, 4) });
    expect(r.reads).toHaveLength(2);
    const done = { ...at('m3', 5, 5, 5), state: 'done', finished: 3 };
    await land(1, tab(done, ['run-form-1', 'run-form-2']));
    expect([seen.read.view.run.state, seen.read.endOf, rows(), r.reads.length]).toEqual(['done', null, ['run-form-1', 'run-form-2'], 3]);
    // The step answers too, and says nothing new.
    await answerTo('advance', { ok: true, run: done });
    expect(r.reads).toHaveLength(3);
    await land(2, tab(done));
    expect([seen.read.endOf, rows(), r.reads.length]).toEqual([done.runId, ['run-form-1', 'run-form-2', 'run-form-3'], 3]);
  });

  it('two such reads out at once: the first asks for nothing more, because the second is on its way; the second does', async () => {
    await openOn(at('m1', 5, 4, 4));
    await tick(5_000);
    await answerTo('run', { ok: true, run: at('m2', 5, 5, 4) });
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    const done = { ...at('m3', 5, 5, 5), state: 'done', finished: 3 };
    await land(1, tab(done, ['run-form-1', 'run-form-2']));
    expect([seen.read.endOf, r.reads.length]).toEqual([null, 3]);
    await land(2, tab(done, ['run-form-1', 'run-form-2']));
    expect([seen.read.endOf, r.reads.length]).toEqual([null, 4]);
    await land(3, tab(done));
    expect([seen.read.endOf, rows().length, r.reads.length]).toEqual([done.runId, 3, 4]);
  });

  it('a run that ended before this hub was opened, with a plan that has left the list since: read once, and its box does not come back', async () => {
    const done = { ...at('m3', 5, 5, 5), state: 'done', finished: 3 };
    mountProbe();
    await land(0, tab(done, ['run-form-1', 'run-form-2']));
    expect([seen.read.endOf, r.reads.length]).toEqual([done.runId, 1]);
  });

  it('a finished plan that never gets a row: the tab is read once more, not again and again', async () => {
    await openOn(at('m1', 5, 5, 4));
    const done = { ...at('m3', 5, 5, 5), state: 'done', finished: 3 };
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    await land(1, tab(done, ['run-form-1', 'run-form-2']));
    await land(2, tab(done, ['run-form-1', 'run-form-2']));
    await tick(60_000);
    expect([seen.read.endOf, r.reads.length]).toEqual([done.runId, 3]);
  });

  it('a run that keeps moving while the tab is read, and each read says it is over with a plan that has no row: one more read for the one answer, then the hook waits for the next ordinary read', async () => {
    await openOn(at('m1', 5, 4, 4));
    await answerTo('advance', { ok: true, run: at('m2', 5, 5, 4) });
    const done = { ...at('m9', 5, 5, 5), state: 'done', finished: 3 };
    // The run moves on under each of the reads, so each answer is about a run this tab still holds as going.
    await answerTo('advance', { ok: true, run: at('m3', 5, 5, 4) });
    expect(r.reads).toHaveLength(2);
    await land(1, tab(done, ['run-form-1', 'run-form-2']));
    expect([seen.read.view.run.state, seen.read.endOf, r.reads.length]).toEqual(['filling', null, 3]);
    await answerTo('advance', { ok: true, run: at('m4', 5, 5, 4) });
    await land(2, tab(done, ['run-form-1', 'run-form-2']));
    await settle();
    expect([seen.read.view.run.state, seen.read.endOf, r.reads.length]).toEqual(['filling', null, 3]);
    // The next ordinary read: the run's own word that its last plan is ready. It brings the row.
    await answerTo('advance', { ok: true, run: done });
    expect(r.reads).toHaveLength(4);
    await land(3, tab(done));
    expect([seen.read.endOf, rows(), r.reads.length]).toEqual([done.runId, ['run-form-1', 'run-form-2', 'run-form-3'], 4]);
  });

  it('three reads of the tab out at once: the last is dropped as older, and the one before it still counts', async () => {
    await openOn(at('m1', 4, 4, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 4, 0) });
    await answerTo('advance', { ok: true, run: at('m3', 5, 5, 0) });
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    expect(r.reads).toHaveLength(4);
    await land(1, tab(at('m2', 5, 4, 0)));
    await land(3, tab(at('m1', 4, 4, 0)));
    expect(rows()).toEqual(['run-form-1']);
    await land(2, tab(at('m3', 5, 5, 0)));
    expect(rows()).toEqual(['run-form-1', 'run-form-2']);
  });

  it('a read that holds a plan\'s row is never older for calling the plan unfinished: the second such read counts too', async () => {
    await openOn(at('m1', 4, 4, 0));
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    await land(1, tab(at('m1', 4, 4, 0), ['run-form-1']));
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    await land(2, tab(at('m1', 4, 4, 0), ['run-form-1', 'run-form-2']));
    expect(rows()).toEqual(['run-form-1', 'run-form-2']);
  });

  it('the run stopped by a failure: a read of the tab that fails does not start it again', async () => {
    await openOn(at('m1', 4, 4, 0));
    await answerTo('advance', PLANS_REQUESTS.cut);
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    const before = names().length;
    await land(1, PLANS_REQUESTS.cut);
    await tick(60_000);
    expect([seen.run.error?.network, names().length - before]).toEqual([true, 0]);
  });

  it('a read on the return that is older than the board is dropped, and the run goes on all the same', async () => {
    await openOn(at('m1', 4, 4, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 4, 0) });
    await land(1, tab(at('m2', 5, 4, 0)));
    await answerTo('advance', { ok: true, run: at('m3', 5, 4, 1), busy: true });
    act(() => { seen.openPage(PLANS_ANSWERS.boardChoose.rows[1]); });
    await answerTo('session', { ok: true, page: { kind: 'choose', id: 'x', rev: null, following: false, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    act(() => { seen.follow(); });
    hide(true);
    await answerTo('follow', { ok: true, page: { kind: 'followed', id: 'x', rev: 1, following: true, symbol: 'CPVL', name: 'Coppervale Cable', saved: {}, story: [] } });
    hide(false);
    await settle();
    const before = names().filter((x) => x === 'run' || x === 'advance').length;
    await land(2, tab(at('m1', 4, 4, 0), []));
    await tick(60_000);
    expect([rows(), names().filter((x) => x === 'run' || x === 'advance').length > before]).toEqual([['run-form-1'], true]);
  });

  it('a read that already holds more than it was asked for: when the run says so too, nothing more is asked; a row already followed counts as well', async () => {
    await openOn(at('m1', 4, 4, 0));
    await answerTo('advance', { ok: true, run: at('m2', 5, 4, 0) });
    const both = tab(at('m3', 5, 5, 0));
    both.view.rows = [both.view.rows[0], { ...both.view.rows[1], kind: 'followed', sessionId: null, planId: 'run-form-2' }];
    await land(1, both);
    expect(seen.read.landed).toEqual(['run-form-1', 'run-form-2']);
    await answerTo('advance', { ok: true, run: at('m4', 5, 5, 1) });
    expect(r.reads).toHaveLength(2);
  });
});

describe('one plan\'s page', () => {
  const [CHOOSE] = PLANS_ANSWERS.boardChoose.rows;
  const [FOLLOWED] = PLANS_ANSWERS.boardFollowing.rows;
  const facts = (over = {}) => ({ kind: 'choose', id: CHOOSE.sessionId, rev: null, following: false, symbol: 'NRTL', name: 'Northline Grid', saved: {}, story: [], ...over });
  const plan = (over = {}) => facts({ kind: 'followed', rev: 1, following: true, ...over });
  const open = async (row) => { act(() => { seen.openPage(row); }); await settle(); };
  beforeEach(async () => { mountProbe(); await land(0, ok(PLANS_ANSWERS.boardBoth)); });

  it('opening reads that plan, and follows nothing', async () => {
    await open(CHOOSE);
    expect([seen.page.status, seen.page.row, asked('session')[0].args]).toEqual(['loading', CHOOSE, { sessionId: CHOOSE.sessionId }]);
    await answerTo('session', { ok: true, page: facts() });
    expect([seen.page.status, seen.page.facts, names()]).toEqual(['ready', facts(), ['session']]);
    await open(FOLLOWED);
    expect(asked('plan')[0].args).toEqual({ planId: FOLLOWED.planId });
    act(() => { seen.closePage(); });
    expect(seen.page).toBeNull();
    // An answer for a page that was closed opens nothing.
    await answerTo('plan', { ok: true, page: plan() });
    expect(seen.page).toBeNull();
  });

  it('an answer for the page before never fills the one that is open', async () => {
    await open(CHOOSE);
    await open(FOLLOWED);
    await answerTo('session', { ok: true, page: facts() });
    expect([seen.page.id, seen.page.status]).toEqual([FOLLOWED.planId, 'loading']);
  });

  it('a read that fails says so; opening it again asks again', async () => {
    await open(CHOOSE);
    await answerTo('session', PLANS_REQUESTS.cut);
    expect(seen.page).toMatchObject({ status: 'error', facts: null, error: { network: true, message: null } });
    await open(CHOOSE);
    await answerTo('session', { ok: true, page: facts() });
    expect(seen.page).toMatchObject({ status: 'ready', error: null });
  });

  it('Follow: one request for one tap; the page is then the followed plan, and the tab is read again (the counts are the server\'s)', async () => {
    await open(CHOOSE);
    // Not before the plan is here.
    act(() => { seen.follow(); });
    expect(asked('follow')).toHaveLength(0);
    await answerTo('session', { ok: true, page: facts() });
    act(() => { seen.follow(); seen.follow(); });
    expect([seen.page.busy, asked('follow').map((x) => x.args)]).toEqual(['follow', [{ sessionId: CHOOSE.sessionId }]]);
    await answerTo('follow', { ok: true, page: plan() });
    expect([seen.page.kind, seen.page.facts.following, seen.page.busy, r.reads.length]).toEqual(['followed', true, null, 2]);
  });

  it('Follow at the most: the server\'s line, the plan as it was, and nothing is read again', async () => {
    await open(CHOOSE);
    await answerTo('session', { ok: true, page: facts() });
    act(() => { seen.follow(); });
    await answerTo('follow', { ok: false, message: 'You are following 5 plans.', code: 'plan_limit' });
    expect([seen.page.kind, seen.page.error.message, r.reads.length]).toEqual(['choose', 'You are following 5 plans.', 1]);
  });

  it('Stop reads the plan just before and stops that revision', async () => {
    await open(FOLLOWED);
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId }) });
    act(() => { seen.stopFollowing(); });
    await settle();
    expect([names(), seen.page.busy]).toEqual([['plan', 'plan'], 'stop']);
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId, rev: 4 }) });
    expect(asked('stop').map((x) => x.args)).toEqual([{ planId: FOLLOWED.planId, rev: 4 }]);
    await answerTo('stop', { ok: true, page: plan({ id: FOLLOWED.planId, rev: 5, following: false }) });
    expect([seen.page.facts.following, seen.page.busy, r.reads.length]).toEqual([false, null, 2]);
  });

  it('Stop refused as out of date: the server\'s line, and the plan as it is now', async () => {
    await open(FOLLOWED);
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId }) });
    act(() => { seen.stopFollowing(); });
    await settle();
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId, rev: 4 }) });
    await answerTo('stop', { ok: false, message: 'This plan changed.', code: 'plan_stale', page: plan({ id: FOLLOWED.planId, rev: 6 }) });
    expect([seen.page.error.message, seen.page.facts.rev, seen.page.facts.following]).toEqual(['This plan changed.', 6, true]);
  });

  it('Stop on a plan that had already ended elsewhere stops nothing: it shows it as it is', async () => {
    await open(FOLLOWED);
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId }) });
    act(() => { seen.stopFollowing(); });
    await settle();
    await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId, rev: 7, following: false }) });
    expect([asked('stop').length, seen.page.facts.following]).toEqual([0, false]);
  });

  it('a page closed while Follow is out stays closed; the tab is still read again', async () => {
    await open(CHOOSE);
    await answerTo('session', { ok: true, page: facts() });
    act(() => { seen.follow(); });
    act(() => { seen.closePage(); });
    await answerTo('follow', { ok: true, page: plan() });
    expect([seen.page, r.reads.length]).toEqual([null, 2]);
  });

  describe('the list that is held as a plan is followed', () => {
    const follows = async (answer = { ok: true, page: plan() }) => {
      await open(CHOOSE);
      await answerTo('session', { ok: true, page: facts() });
      act(() => { seen.follow(); });
      await answerTo('follow', answer);
    };
    const [NOT_YET, WITH_IT] = [ok(PLANS_ANSWERS.boardChoose), ok(PLANS_ANSWERS.boardBoth)];

    it('says that it is older than that, also when the read after it fails, until one brings the plan\'s row', async () => {
      expect(seen.read.followedSince).toBeUndefined();
      const { view } = seen.read;
      await follows();
      expect([seen.read.followedSince, seen.read.view === view, r.reads.length]).toEqual([true, true, 2]);
      await land(1, PLANS_REQUESTS.error);
      expect([seen.read.followedSince, seen.read.error === null]).toEqual([true, false]);
      act(() => { seen.refresh(); });
      await land(2, WITH_IT);
      expect([seen.read.followedSince, seen.read.error]).toEqual([undefined, null]);
    });

    it('a read that was on its way then still counts, and says the same of itself', async () => {
      later(60_000);
      comeBack();
      await follows();
      expect(r.reads).toHaveLength(3);
      await land(1, NOT_YET);
      expect([seen.read.view.counts.following, seen.read.followedSince]).toEqual([0, true]);
      await land(2, WITH_IT);
      expect([seen.read.view.counts.following > 0, seen.read.followedSince]).toEqual([true, undefined]);
      // Asked for after it: nothing of it is left.
      later(60_000);
      comeBack();
      await land(3, NOT_YET);
      expect(seen.read.followedSince).toBeUndefined();
    });

    it('a hub that is opened again before the row came knows it too', async () => {
      await follows();
      roots[0].unmount();
      mountProbe();
      expect([seen.read.status, seen.read.followedSince, r.reads.length]).toEqual(['ready', true, 3]);
      await land(2, WITH_IT);
      expect(seen.read.followedSince).toBeUndefined();
    });

    it('also when its page was closed before the answer came', async () => {
      await open(CHOOSE);
      await answerTo('session', { ok: true, page: facts() });
      act(() => { seen.follow(); });
      act(() => { seen.closePage(); });
      await answerTo('follow', { ok: true, page: plan() });
      expect([seen.page, seen.read.followedSince]).toEqual([null, true]);
    });

    it('also when the hub was closed before the answer came: the next one knows it, and asks as every hub does', async () => {
      await open(CHOOSE);
      await answerTo('session', { ok: true, page: facts() });
      act(() => { seen.follow(); });
      roots[0].unmount();
      await answerTo('follow', { ok: true, page: plan() });
      expect(r.reads).toHaveLength(1);
      mountProbe();
      expect([seen.read.status, seen.read.followedSince, r.reads.length]).toEqual(['ready', true, 2]);
      await land(1, WITH_IT);
      expect(seen.read.followedSince).toBeUndefined();
    });

    it('nothing of that for the next owner, whose read was out as the answer came', async () => {
      await open(CHOOSE);
      await answerTo('session', { ok: true, page: facts() });
      act(() => { seen.follow(); });
      r.identity = who('uid-B');
      roots[0].rerender();
      await answerTo('follow', { ok: true, page: plan() });
      expect(r.reads).toHaveLength(2);
      await land(1, NOT_YET);
      expect([seen.read.status, seen.read.followedSince]).toEqual(['ready', undefined]);
    });

    it('nothing of that after a follow of a plan that was stopped in the meantime: it is not among those followed', async () => {
      await follows({ ok: true, page: plan({ following: false }) });
      expect([seen.page.facts.following, seen.read.followedSince, r.reads.length]).toEqual([false, undefined, 2]);
    });

    it('nothing of that after a follow that was refused, nor after a stop, taken or not', async () => {
      await follows({ ok: false, message: 'You are following 5 plans.', code: 'plan_limit' });
      expect(seen.read.followedSince).toBeUndefined();
      for (const [answer, reads] of [[{ ok: true, page: plan({ id: FOLLOWED.planId, rev: 5, following: false }) }, 2], [{ ok: false, message: 'This plan changed.', code: 'plan_stale', page: plan({ id: FOLLOWED.planId, rev: 6 }) }, 3]]) {
        await open(FOLLOWED);
        await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId }) });
        act(() => { seen.stopFollowing(); });
        await settle();
        await answerTo('plan', { ok: true, page: plan({ id: FOLLOWED.planId, rev: 4 }) });
        await answerTo('stop', answer);
        expect([seen.read.followedSince, r.reads.length]).toEqual([undefined, reads]);
        act(() => { seen.closePage(); });
      }
    });
  });

  it('another owner has no page open', async () => {
    await open(CHOOSE);
    r.identity = who('uid-B');
    roots[0].rerender();
    expect(seen.page).toBeNull();
  });

  describe('its chart', () => {
    const PICTURE = { state: 'found', candles: { days: [] } };
    const ready = { ok: true, picture: PICTURE, code: null };
    const refusedAs = (code) => ({ ok: true, picture: null, code });
    const chart = async (i, out) => { await act(async () => { r.charts[i].resolve(out); await Promise.resolve(); }); };

    it('one request as the page opens, by the plan\'s id, beside the plan\'s own read; neither waits for the other', async () => {
      await open(CHOOSE);
      expect([r.charts.map((c) => c.args), names(), seen.page.chart]).toEqual([[{ id: CHOOSE.sessionId }], ['session'], { status: 'loading' }]);
      await chart(0, ready);
      expect([seen.page.status, seen.page.chart]).toEqual(['loading', { status: 'ready', picture: PICTURE }]);
      await answerTo('session', { ok: true, page: facts() });
      expect([seen.page.status, seen.page.chart.picture]).toEqual(['ready', PICTURE]);
      await open(FOLLOWED);
      expect([r.charts.at(-1).args, seen.page.chart]).toEqual([{ id: FOLLOWED.planId }, { status: 'loading' }]);
      // The plan first, and the chart after it.
      await answerTo('plan', { ok: true, page: plan() });
      expect([seen.page.status, seen.page.chart]).toEqual(['ready', { status: 'loading' }]);
    });

    it('not again after Follow or Stop, nor on a return to the app, nor on a clock', async () => {
      await open(CHOOSE);
      await chart(0, ready);
      await answerTo('session', { ok: true, page: facts() });
      act(() => { seen.follow(); });
      await answerTo('follow', { ok: true, page: plan({ id: CHOOSE.sessionId }) });
      expect([seen.page.kind, seen.page.chart.picture]).toEqual(['followed', PICTURE]);
      act(() => { seen.stopFollowing(); });
      await settle();
      await answerTo('plan', { ok: true, page: plan({ id: CHOOSE.sessionId }) });
      await answerTo('stop', { ok: true, page: plan({ id: CHOOSE.sessionId, following: false }) });
      act(() => { vi.advanceTimersByTime(3600_000); });
      comeBack();
      await settle();
      expect([r.charts.length, seen.page.chart.picture]).toEqual([1, PICTURE]);
    });

    it('it holds nothing back: a chart that is refused or fails leaves the plan, Follow and the page as they are', async () => {
      for (const [i, out, is] of [[0, refusedAs('plan_unreadable'), { status: 'refused', code: 'plan_unreadable' }], [1, PLANS_REQUESTS.cut, { status: 'error' }], [2, { ok: false, message: 'x', code: 'server_error', unsure: true }, { status: 'error' }]]) {
        await open(CHOOSE);
        await answerTo('session', { ok: true, page: facts() });
        await chart(i, out);
        expect([seen.page.chart, seen.page.status, seen.page.error, seen.page.busy]).toEqual([is, 'ready', null, null]);
      }
    });

    it('Try again asks for the chart alone, once, and only when it failed', async () => {
      await open(CHOOSE);
      act(() => { seen.retryChart(); });
      expect(r.charts).toHaveLength(1);
      await chart(0, PLANS_REQUESTS.cut);
      act(() => { seen.retryChart(); seen.retryChart(); });
      expect([r.charts.length, r.charts[1].args, seen.page.chart, names()]).toEqual([2, { id: CHOOSE.sessionId }, { status: 'loading' }, ['session']]);
      await chart(1, ready);
      act(() => { seen.retryChart(); });
      expect([r.charts.length, seen.page.chart.status]).toEqual([2, 'ready']);
      act(() => { seen.closePage(); });
      act(() => { seen.retryChart(); });
      expect([r.charts.length, seen.page]).toEqual([2, null]);
    });

    it('the plan\'s own "Try again" leaves the chart as it is: here already, still on its way, or failed; one request for one opening', async () => {
      const failed = async () => { await answerTo('session', PLANS_REQUESTS.cut); expect(seen.page.status).toBe('error'); };
      await open(CHOOSE);
      await chart(0, ready);
      await failed();
      await open(CHOOSE);
      expect([seen.page.status, seen.page.chart.picture, r.charts.length]).toEqual(['loading', PICTURE, 1]);
      await answerTo('session', { ok: true, page: facts() });
      expect([seen.page.status, seen.page.chart.picture]).toEqual(['ready', PICTURE]);
      // Still on its way: its answer lands on the page it was asked for.
      act(() => { seen.closePage(); });
      await open(CHOOSE);
      await failed();
      await open(CHOOSE);
      expect([seen.page.chart, r.charts.length]).toEqual([{ status: 'loading' }, 2]);
      await chart(1, PLANS_REQUESTS.cut);
      expect([seen.page.status, seen.page.chart]).toEqual(['loading', { status: 'error' }]);
      await failed();
      await open(CHOOSE);
      expect([seen.page.chart, r.charts.length]).toEqual([{ status: 'error' }, 2]);
      // Another plan's page is another opening, though the one before had failed.
      await failed();
      await open(FOLLOWED);
      expect([seen.page.chart, r.charts.length]).toEqual([{ status: 'loading' }, 3]);
    });

    it('a chart that failed is not asked for again once the plan is stopped, or once the server has said off', async () => {
      await open(FOLLOWED);
      await answerTo('plan', { ok: true, page: plan() });
      await chart(0, PLANS_REQUESTS.cut);
      act(() => { seen.stopFollowing(); });
      await settle();
      await answerTo('plan', { ok: true, page: plan() });
      await answerTo('stop', { ok: true, page: plan({ following: false }) });
      act(() => { seen.retryChart(); });
      expect([r.charts.length, seen.page.chart]).toEqual([1, null]);
      // Two pages, one after the other: the first one's "off" comes last.
      await open(CHOOSE);
      act(() => { seen.closePage(); });
      await open(CHOOSE);
      await chart(2, PLANS_REQUESTS.cut);
      await chart(1, refusedAs('off'));
      act(() => { seen.retryChart(); });
      expect([r.charts.length, seen.page.chart]).toEqual([3, null]);
    });

    it('an answer for a page that was closed, or for the one before, fills nothing', async () => {
      await open(CHOOSE);
      await open(FOLLOWED);
      await chart(0, ready);
      expect([seen.page.id, seen.page.chart]).toEqual([FOLLOWED.planId, { status: 'loading' }]);
      // The same plan opened again is another opening.
      await open(FOLLOWED);
      await chart(1, refusedAs('not_found'));
      expect(seen.page.chart).toEqual({ status: 'loading' });
      act(() => { seen.closePage(); });
      await chart(2, ready);
      expect(seen.page).toBeNull();
    });

    it('"off" is no chart, remembered until the app is loaded again: no page asks after it, in this hub or the next, for this player alone', async () => {
      await open(CHOOSE);
      await chart(0, refusedAs('off'));
      expect(seen.page.chart).toBeNull();
      await open(FOLLOWED);
      expect([r.charts.length, seen.page.chart]).toEqual([1, null]);
      roots[0].unmount();
      mountProbe();
      await settle();
      await open(CHOOSE);
      expect([r.charts.length, seen.page.chart]).toEqual([1, null]);
      r.identity = who('uid-B');
      roots[1].rerender();
      await settle();
      await open(CHOOSE);
      expect([r.charts.length, seen.page.chart]).toEqual([2, { status: 'loading' }]);
      // A fresh load of the app asks again.
      forgetHubPlansForTests();
      r.identity = who('uid-A');
      roots[1].rerender();
      await settle();
      await open(CHOOSE);
      expect(r.charts).toHaveLength(3);
    });

    it('it counts also when the page that asked has closed; any other refusal is asked about again', async () => {
      await open(CHOOSE);
      await chart(0, refusedAs('form_not_finished'));
      await open(CHOOSE);
      expect(r.charts).toHaveLength(2);
      act(() => { seen.closePage(); });
      await chart(1, refusedAs('off'));
      await open(CHOOSE);
      expect(r.charts).toHaveLength(2);
    });

    it('the gate\'s 404 is this player\'s for the whole tab, as every other request\'s is', async () => {
      await open(CHOOSE);
      await chart(0, { ok: false, off: true });
      expect(seen.read.status).toBe('off');
    });

    it('a plan that has ended has no picture: none is asked for', async () => {
      await open({ ...FOLLOWED, ended: 'You stopped following it on Dec 20' });
      expect([r.charts.length, seen.page.chart, names()]).toEqual([0, null, ['plan']]);
    });
  });
});
