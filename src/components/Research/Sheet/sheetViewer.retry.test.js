// src/components/Research/Sheet/sheetViewer.retry.test.js
//
// VW-6 (build prompt of 5 Dec 2026, founder Q-4; it replaces R-82): A FAILED CHECK IS RETRIED. sheetViewer.js keeps three
// answers — a yes, a no and a failed ask (no 200: a refusal, a server or network failure, an unreadable body; or nothing
// asked, the token not the uid's). A yes and a no are kept for the uid's page life. After a failed ask, the next modal that
// opens asks again (retrySheetViewerVerdict, from the modal's mount): at most one ask in flight, never a loop, never a timer.
// Every reader reads a failure as a no until a yes lands; signing out drops all three. The modal's side (the open that
// retries shows no card; the next one reads the answer) is in AssetResearchModal.viewerVerdict.jsdom.test.jsx. A namespace
// import: on the source before VW-6 each row is red for what it checks.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const FLAG = vi.hoisted(() => ({ sheet: 'allowlist', levels: 'off' }));
vi.mock('../../../config/researchModalFlags.js', () => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_LEVELS_MODE() { return FLAG.levels; },
  CHART_LEVELS_MODES: Object.freeze(['off', 'allowlist', 'on']),
}));
const net = vi.hoisted(() => ({ calls: [], answer: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (u, o) => { net.calls.push([u, o]); return net.answer(); },
}));
vi.mock('../../../firebase/config');
const { auth } = await import('../../../firebase/config');
const SV = await import('./sheetViewer.js');

const ok = (body) => () => ({ ok: true, status: 200, json: async () => body });
const failing = (status) => () => ({ ok: false, status, json: async () => ({ error: 'unavailable' }) });
const retry = () => (typeof SV.retrySheetViewerVerdict === 'function' ? SV.retrySheetViewerVerdict() : Promise.resolve('no retry'));
const UID = 'player-1';

beforeEach(() => {
  FLAG.sheet = 'allowlist';
  FLAG.levels = 'off';
  net.calls.length = 0;
  net.answer = ok({ allowlisted: true });
  SV.resetSheetViewerVerdict();
  auth.currentUser = { uid: UID };
});
afterEach(() => { vi.useRealTimers(); });

describe('VW-6: after a failed ask, the next modal asks again', () => {
  it('a failure, then a modal: one more ask — its yes kept and read; a modal after it asks nothing', async () => {
    net.answer = failing(500);
    expect(await SV.startSheetViewerVerdict(UID)).toBe(false);
    expect(SV.sheetViewerVerdict()).toBe(false);
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBe(true);
    expect(net.calls).toHaveLength(2);
    expect(SV.sheetViewerVerdict()).toBe(true);
    expect(await retry()).toBeUndefined();
    expect(net.calls).toHaveLength(2);
  });
  it.each([
    ['a 401', failing(401)],
    ['a 429', failing(429)],
    ['a 500', failing(500)],
    ['a 503', failing(503)],
    ['no response', () => null],
    ['a network failure', () => { throw new TypeError('Failed to fetch'); }],
    ['a 200 whose body is not JSON', () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('no body'); } })],
  ])('%s is a failed ask: read as a no, and asked again by the next modal', async (_, answer) => {
    net.answer = answer;
    expect(await SV.startSheetViewerVerdict(UID)).toBe(false);
    expect(SV.sheetViewerVerdict()).toBe(false);
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBe(true);
    expect(net.calls).toHaveLength(2);
  });
  it('nothing asked because the token was another player\'s: a failed ask — the next modal asks, once the token is the uid\'s', async () => {
    auth.currentUser = { uid: 'player-2' };
    expect(await SV.startSheetViewerVerdict(UID)).toBe(false);
    expect(await retry()).toBe(false); // still another player's token: nothing asked, still failed
    expect(net.calls).toEqual([]);
    auth.currentUser = { uid: UID };
    expect(await retry()).toBe(true);
    expect(net.calls).toHaveLength(1);
  });
  it.each([
    ['a 200 saying allowlisted: false', { allowlisted: false }],
    ["a 200 saying allowlisted: 'true' (a string)", { allowlisted: 'true' }],
    ['a 200 with an empty body', null],
  ])('%s is a no: kept — a modal after it asks nothing', async (_, body) => {
    net.answer = ok(body);
    expect(await SV.startSheetViewerVerdict(UID)).toBe(false);
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBeUndefined();
    expect(net.calls).toHaveLength(1);
    expect(SV.sheetViewerVerdict()).toBe(false);
  });
  it('a yes is kept: a modal after it asks nothing', async () => {
    expect(await SV.startSheetViewerVerdict(UID)).toBe(true);
    expect(await retry()).toBeUndefined();
    expect(net.calls).toHaveLength(1);
  });
  it('a failed retry is kept as a failure: the next modal asks again, and nothing asks in between — no loop, no timer', async () => {
    vi.useFakeTimers();
    net.answer = failing(500);
    expect(await SV.startSheetViewerVerdict(UID)).toBe(false);
    expect(await retry()).toBe(false);
    expect(net.calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(vi.getTimerCount()).toBe(0);
    expect(net.calls).toHaveLength(2);
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBe(true);
    expect(net.calls).toHaveLength(3);
  });
});

describe('VW-6: at most one ask in flight; a failure reads as a no until a yes lands', () => {
  it('two modals during a failed retry: one ask; the root\'s call for the same uid shares it', async () => {
    net.answer = failing(500);
    await SV.startSheetViewerVerdict(UID);
    let land;
    const held = new Promise((r) => { land = r; });
    net.answer = () => held.then(() => ({ ok: true, status: 200, json: async () => ({ allowlisted: true }) }));
    const first = retry();
    const second = retry();
    const root = SV.startSheetViewerVerdict(UID);
    await Promise.resolve();
    expect(SV.sheetViewerVerdict()).toBe(false); // while it is out: the failure still reads as a no
    land();
    expect(await first).toBe(true);
    expect(await second).toBeUndefined();
    expect(await root).toBe(true);
    expect(net.calls).toHaveLength(2);
    expect(SV.sheetViewerVerdict()).toBe(true);
  });
  it('the root asking while the first ask is out shares it, as before (one ask)', async () => {
    let land;
    const held = new Promise((r) => { land = r; });
    net.answer = () => held.then(() => failing(500)());
    const a = SV.startSheetViewerVerdict(UID);
    expect(await retry()).toBeUndefined(); // nothing failed yet: the first ask is still out
    land();
    expect(await a).toBe(false);
    expect(net.calls).toHaveLength(1);
  });
});

describe('VW-6: signing out drops all three answers; a late answer for an old uid is dropped', () => {
  it.each([
    ['a yes', ok({ allowlisted: true }), true],
    ['a no', ok({ allowlisted: false }), false],
    ['a failure', failing(500), false],
  ])('%s, then a sign-out: no modal asks; signing back in asks afresh', async (_, answer, want) => {
    net.answer = answer;
    expect(await SV.startSheetViewerVerdict(UID)).toBe(want);
    await SV.startSheetViewerVerdict(null);
    expect(SV.sheetViewerVerdict()).toBe(false);
    expect(await retry()).toBeUndefined();
    expect(net.calls).toHaveLength(1);
    net.answer = ok({ allowlisted: true });
    expect(await SV.startSheetViewerVerdict(UID)).toBe(true);
    expect(net.calls).toHaveLength(2);
  });
  it('a retry out when the player signs out: its yes is dropped', async () => {
    net.answer = failing(500);
    await SV.startSheetViewerVerdict(UID);
    let land;
    const held = new Promise((r) => { land = r; });
    net.answer = () => held.then(() => ({ ok: true, status: 200, json: async () => ({ allowlisted: true }) }));
    const out = retry();
    await SV.startSheetViewerVerdict(null);
    land();
    await out;
    expect(SV.sheetViewerVerdict()).toBe(false);
    expect(await retry()).toBeUndefined();
  });
  it('a retry out at a sign-out, the same player back in before it answers: its yes never lands over the new ask', async () => {
    net.answer = failing(500);
    await SV.startSheetViewerVerdict(UID);
    const gate = () => { let land; const p = new Promise((r) => { land = r; }); return { p, land }; };
    const [g1, g2] = [gate(), gate()];
    net.answer = () => g1.p.then(() => ({ ok: true, status: 200, json: async () => ({ allowlisted: true }) }));
    const old = retry();
    await Promise.resolve(); await Promise.resolve(); // the retry goes out
    expect(net.calls).toHaveLength(2);
    await SV.startSheetViewerVerdict(null);
    net.answer = () => g2.p.then(() => ({ ok: true, status: 200, json: async () => ({ allowlisted: false }) }));
    const fresh = SV.startSheetViewerVerdict(UID);
    await Promise.resolve(); await Promise.resolve(); // the new ask goes out
    expect(net.calls).toHaveLength(3);
    g1.land();
    await old;
    expect(SV.sheetViewerVerdict()).toBe(false); // the old yes is dropped: the new ask is still out
    g2.land();
    expect(await fresh).toBe(false);
    expect(SV.sheetViewerVerdict()).toBe(false);
    expect(await retry()).toBeUndefined(); // a no is kept: nothing more asked
    expect(net.calls).toHaveLength(3);
  });
});

describe('VW-6: only while a flag reads \'allowlist\' (VW-2)', () => {
  it.each([['off', 'off'], ['on', 'on'], ['on', 'off'], ['off', 'on']])("sheet '%s', levels '%s' at the modal's open: the retry asks nothing", async (sheet, levels) => {
    net.answer = failing(500);
    await SV.startSheetViewerVerdict(UID);
    FLAG.sheet = sheet; FLAG.levels = levels;
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBeUndefined();
    expect(net.calls).toHaveLength(1);
  });
  it("the levels' flag alone at 'allowlist': the retry asks", async () => {
    net.answer = failing(500);
    await SV.startSheetViewerVerdict(UID);
    FLAG.sheet = 'off'; FLAG.levels = 'allowlist';
    net.answer = ok({ allowlisted: true });
    expect(await retry()).toBe(true);
  });
});
