// @vitest-environment jsdom
//
// src/hooks/useHubPlans.jsdom.test.jsx
//
// The Plans tab's one read: when it asks and when it does not, what it keeps when a read fails, who it never asks again, and the
// notice's acceptance (one at a time, applied at once, never undone by an older read). The service is the one stand-in.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ identity: null, reads: [], accepts: [] }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => r.identity }));
vi.mock('../services/directionPlansService', async (importOriginal) => ({
  ...(await importOriginal()),
  readDirectionPlans: () => new Promise((resolve) => { r.reads.push(resolve); }),
  acceptPlansNotice: (args) => new Promise((resolve) => { r.accepts.push({ args, resolve }); }),
}));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import useHubPlans, { PLANS_REFOCUS_QUIET_MS, forgetHubPlansForTests } from './useHubPlans';
import { plansViewOf } from '../services/directionPlansService';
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
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'setInterval'] });
  vi.setSystemTime(Date.UTC(2026, 11, 22, 15, 0));
  forgetHubPlansForTests();
  Object.assign(r, { identity: who('uid-A'), reads: [], accepts: [] });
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
    act(() => { seen.accept(1); });
    hidden = true;
    await act(async () => { r.accepts[0].resolve({ ok: true, notice: { version: 1 } }); await Promise.resolve(); await Promise.resolve(); });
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
    expect(seen.read).toEqual({ key: 'uid-A:1', status: 'off', view: null, error: null });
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
    ['accepting', () => act(() => { seen.accept(1); })],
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
    act(() => { seen.accept(1); });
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
    act(() => { seen.accept(1); seen.accept(1); });
    expect(r.accepts.map((a) => a.args)).toEqual([{ version: 1 }]);
    expect(seen.accepting.busy).toBe(true);
    expect(seen.read.view.notice.accepted).toBe(false);
    await settle(0, { ok: true, notice: { version: 1 } });
    expect([seen.read.view.notice.accepted, seen.accepting, r.reads.length]).toEqual([true, { key: null, busy: false, error: null }, 2]);
    // The read behind it fails: the note stays accepted.
    await land(1, PLANS_REQUESTS.cut);
    expect([seen.read.status, seen.read.view.notice.accepted]).toEqual(['ready', true]);
  });

  it('a read asked for before the acceptance, answering after it, does not bring the note back', async () => {
    await due();
    act(() => { seen.refresh(); });
    act(() => { seen.accept(1); });
    await settle(0, { ok: true, notice: { version: 1 } });
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    expect(seen.read.view.notice.accepted).toBe(true);
  });

  it('a refusal says why, accepts nothing and reads again (a new note may be the reason); a cut connection only says so', async () => {
    await due();
    act(() => { seen.accept(1); });
    await settle(0, { ok: false, message: 'The note changed.' });
    expect([seen.accepting.busy, seen.accepting.error, seen.read.view.notice.accepted, r.reads.length]).toEqual([false, { network: false, message: 'The note changed.' }, false, 2]);
    act(() => { seen.accept(1); });
    expect(seen.accepting.error).toBeNull();
    await settle(1, { ok: false, network: true });
    expect([seen.accepting.error, seen.read.view.notice.accepted, r.reads.length]).toEqual([{ network: true, message: null }, false, 2]);
  });

  it('a hub opened again while it is out follows the same request: never a second one, and the yes is drawn there', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(1); });
    roots[0].unmount();
    mountProbe();
    expect([seen.accepting.busy, seen.read.view.notice.accepted]).toEqual([true, false]);
    act(() => { seen.accept(1); });
    expect(r.accepts).toHaveLength(1);
    await settle(0, { ok: true, notice: { version: 1 } });
    expect([seen.read.view.notice.accepted, seen.accepting.busy]).toEqual([true, false]);
    // The reads: the first hub's, the second's as it opened, and the second's after the yes. The hub that had gone asks for nothing.
    expect(r.reads).toHaveLength(3);
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    expect(seen.read.view.notice.accepted).toBe(true);
  });

  it('answered with no hub open: the next one starts with it accepted, and nothing was asked meanwhile', async () => {
    mountProbe();
    await land(0, ok(PLANS_ANSWERS.noticeDue));
    act(() => { seen.accept(1); });
    roots[0].unmount();
    await settle(0, { ok: true, notice: { version: 1 } });
    expect(r.reads).toHaveLength(1);
    mountProbe();
    expect([seen.read.view.notice.accepted, seen.accepting.busy]).toEqual([true, false]);
  });

  it('a yes to one version never accepts another that came meanwhile', async () => {
    await due();
    act(() => { seen.accept(1); });
    act(() => { seen.refresh(); });
    await land(1, ok({ ...PLANS_ANSWERS.noticeDue, notice: { ...PLANS_ANSWERS.noticeDue.notice, version: 2 } }));
    await settle(0, { ok: true, notice: { version: 1 } });
    expect(seen.read.view.notice).toMatchObject({ version: 2, accepted: false });
  });

  it('an acceptance answered after the owner changed touches nothing of the next one', async () => {
    await due();
    act(() => { seen.accept(1); });
    r.identity = who('uid-B');
    roots[0].rerender();
    expect(seen.accepting).toEqual({ key: null, busy: false, error: null });
    await land(1, ok(PLANS_ANSWERS.noticeDue));
    // The next owner is accepting their own as the first one's answer lands: theirs stays in flight, and nothing is read for the first.
    act(() => { seen.accept(1); });
    expect(r.accepts).toHaveLength(2);
    await settle(0, { ok: true, notice: { version: 1 } });
    expect([seen.read.view.notice.accepted, seen.accepting.busy, r.reads.length]).toEqual([false, true, 2]);
  });
});
